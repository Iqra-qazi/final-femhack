import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import api from "../lib/api.js";
import { BOOKING_STATUSES, formatDateTime, formatPrice } from "../lib/bookingUtils.js";
import { translations } from "../lib/i18n.js";
import { useSocket } from "../lib/socket.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

export default function ProviderJobs() {
  const { language, copy } = useOutletContext();
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { socket, connected } = useSocket();
  const statusCopy = translations[language].customer.statuses;
  useDisconnectedPolling(() => setReloadKey((key) => key + 1), connected);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    api.get(`/api/bookings/mine?${params.toString()}`)
      .then(({ data }) => {
        if (!Array.isArray(data?.items)) {
          throw new Error("Provider jobs response did not include an items array.");
        }
        if (active) setJobs(data.items);
      })
      .catch((requestError) => {
        if (active) setError(requestError?.response?.data?.message || requestError.message || copy.jobs.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, search, reloadKey, copy.jobs.loadError]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleNewBooking = (preview) => {
      if (!preview?.bookingId) return;
      api.get(`/api/bookings/${preview.bookingId}`)
        .then(({ data }) => {
          const booking = data?.booking;
          if (!booking) return;
          if (status && booking.status !== status) return;
          if (search && !booking.trackingNumber?.toLowerCase().includes(search.toLowerCase())) return;
          setJobs((current) => [booking, ...current.filter((item) => item._id !== booking._id)].slice(0, 50));
        })
        .catch((requestError) => setError(requestError?.response?.data?.message || requestError.message || copy.jobs.loadError));
    };
    const handleBookingStatus = (update) => {
      if (!update?.bookingId || typeof update.status !== "string") return;
      setJobs((current) => current
        .map((job) => job._id === update.bookingId ? { ...job, status: update.status } : job)
        .filter((job) => !status || job.status === status));
    };
    socket.on("booking:new", handleNewBooking);
    socket.on("booking:status", handleBookingStatus);
    return () => {
      socket.off("booking:new", handleNewBooking);
      socket.off("booking:status", handleBookingStatus);
    };
  }, [socket, status, search, copy.jobs.loadError]);

  function applySearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.jobs.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{copy.jobs.title}</h1>
        <p className="mt-3 text-sm text-cream/65">{copy.jobs.description}</p>
      </header>

      <section className="grid gap-4 rounded-2xl border border-lilac/15 bg-inkSoft p-4 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:items-end sm:p-5">
        <form onSubmit={applySearch}>
          <label htmlFor="provider-job-search" className="text-xs font-bold uppercase tracking-wide text-cream/65">{copy.jobs.search}</label>
          <div className="mt-2 flex gap-2">
            <input id="provider-job-search" type="search" maxLength={100} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={copy.jobs.searchPlaceholder} className="min-w-0 flex-1 rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream outline-none focus:border-saffron" />
            <button type="submit" className="rounded-xl bg-lilac/15 px-4 text-sm font-bold text-lilac">{copy.jobs.apply}</button>
          </div>
        </form>
        <div>
          <label htmlFor="provider-job-status" className="text-xs font-bold uppercase tracking-wide text-cream/65">{copy.jobs.status}</label>
          <select id="provider-job-status" value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 w-full rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream">
            <option value="">{copy.jobs.allStatuses}</option>
            {BOOKING_STATUSES.map((value) => <option key={value} value={value}>{statusCopy[value] || value}</option>)}
          </select>
        </div>
        {(status || search) ? (
          <button type="button" onClick={() => { setStatus(""); setSearch(""); setSearchInput(""); }} className="min-h-11 rounded-full border border-lilac/25 px-4 py-2 text-sm font-semibold text-cream">
            {copy.jobs.clearFilters}
          </button>
        ) : null}
      </section>

      {error ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : null}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24 rounded-2xl" />)}
        </div>
      ) : error ? null : jobs.length ? (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Link key={job._id} to={`/provider/jobs/${job._id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-lilac/15 bg-inkSoft p-5 transition hover:border-lilac/40">
              <span className="min-w-0">
                <strong className="block break-all text-sm text-saffron">{job.trackingNumber}</strong>
                <span className="mt-1 block text-sm font-semibold text-cream">{job.service?.name || copy.common.service}</span>
                <span className="mt-1 block text-xs text-cream/55">{job.area} · {formatDateTime(job.scheduledAt, language)}</span>
              </span>
              <span className="flex items-center gap-3">
                <StatusChip status={job.status} label={statusCopy[job.status] || job.status} />
                <strong className="text-sm text-cream">{formatPrice(job.price, language)}</strong>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title={copy.jobs.emptyTitle} description={copy.jobs.emptyDescription} />
      )}
    </div>
  );
}
