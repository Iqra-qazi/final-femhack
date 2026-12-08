import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import api from "../lib/api.js";
import { BOOKING_STATUSES } from "../lib/bookingUtils.js";
import BookingCard from "../components/BookingCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";

export default function MyBookings() {
  const { language, copy } = useOutletContext();
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    function handleBookingStatus(event) {
      const update = event.detail;
      if (!update?.bookingId || typeof update.status !== "string") return;
      setBookings((current) => current
        .map((booking) => booking._id === update.bookingId
          ? { ...booking, status: update.status }
          : booking)
        .filter((booking) => !status || booking.status === status));
    }

    function handleBookingCreated() {
      setReloadKey((key) => key + 1);
    }

    window.addEventListener("sahulat:booking:status", handleBookingStatus);
    window.addEventListener("sahulat:booking:created", handleBookingCreated);
    return () => {
      window.removeEventListener("sahulat:booking:status", handleBookingStatus);
      window.removeEventListener("sahulat:booking:created", handleBookingCreated);
    };
  }, [status]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);

    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (status) params.set("status", status);
    if (search) params.set("search", search);

    api.get(`/api/bookings/mine?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setBookings(Array.isArray(data?.items) ? data.items : []);
        setTotal(Number(data?.total || 0));
        setPages(Math.max(1, Number(data?.pages || 1)));
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, status, search, reloadKey]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.bookings.eyebrow}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-cream sm:text-4xl">{copy.bookings.title}</h1>
            <p className="mt-2 text-sm leading-7 text-cream/70">{copy.bookings.description}</p>
          </div>
          <Link
            to="/customer/new"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-saffron px-5 py-3 text-sm font-bold text-ink hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
          >
            {copy.dashboard.bookService}
          </Link>
        </div>
      </header>

      <section className="grid gap-4 rounded-2xl border border-lilac/15 bg-inkSoft p-4 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:items-end sm:p-5">
        <form onSubmit={applySearch}>
          <label htmlFor="booking-search" className="text-xs font-bold uppercase tracking-wide text-cream/65">
            {copy.bookings.searchLabel}
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="booking-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              maxLength={100}
              placeholder={copy.bookings.searchPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream outline-none placeholder:text-cream/45 focus:border-saffron focus:ring-2 focus:ring-saffron/25"
            />
            <button type="submit" className="rounded-xl bg-lilac/15 px-4 text-sm font-bold text-lilac hover:bg-lilac/25">
              {copy.bookings.searchButton}
            </button>
          </div>
        </form>

        <div>
          <label htmlFor="booking-status-filter" className="text-xs font-bold uppercase tracking-wide text-cream/65">
            {copy.bookings.statusLabel}
          </label>
          <select
            id="booking-status-filter"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="mt-2 w-full rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream outline-none focus:border-saffron focus:ring-2 focus:ring-saffron/25"
          >
            <option value="">{copy.bookings.allStatuses}</option>
            {BOOKING_STATUSES.map((bookingStatus) => (
              <option key={bookingStatus} value={bookingStatus}>
                {copy.statuses[bookingStatus]}
              </option>
            ))}
          </select>
        </div>

        {(status || search) ? (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-11 rounded-full border border-lilac/25 px-4 py-2 text-sm font-semibold text-cream hover:border-saffron hover:text-saffron"
          >
            {copy.bookings.clearFilters}
          </button>
        ) : null}
      </section>

      {failed ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm text-cream" role="alert">
          <p>{copy.bookings.loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 font-bold text-saffron underline decoration-saffron/50 underline-offset-4"
          >
            {copy.common.retry}
          </button>
        </section>
      ) : null}

      {failed ? null : loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-3 h-4 w-56" />
              <Skeleton className="mt-3 h-3 w-32" />
            </div>
          ))}
        </div>
      ) : bookings.length > 0 ? (
        <>
          <p className="text-sm text-cream/60">{copy.bookings.results.replace("{count}", String(total))}</p>
          <div className="space-y-3">
            {bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                language={language}
                copy={copy}
              />
            ))}
          </div>
          {pages > 1 ? (
            <nav className="flex items-center justify-between gap-4 border-t border-lilac/15 pt-5" aria-label={copy.bookings.title}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-full border border-lilac/25 px-4 py-2 text-sm font-semibold text-cream hover:border-saffron disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copy.bookings.previous}
              </button>
              <p className="text-xs text-cream/65">
                {copy.common.page} {page} {copy.common.of} {pages}
              </p>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((current) => Math.min(pages, current + 1))}
                className="rounded-full border border-lilac/25 px-4 py-2 text-sm font-semibold text-cream hover:border-saffron disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copy.bookings.next}
              </button>
            </nav>
          ) : null}
        </>
      ) : (
        <EmptyState
          title={copy.bookings.emptyTitle}
          description={search || status ? copy.bookings.emptyDescription : copy.dashboard.emptyDescription}
          action={search || status ? (
            <button type="button" onClick={clearFilters} className="font-bold text-saffron underline underline-offset-4">
              {copy.bookings.clearFilters}
            </button>
          ) : (
            <Link to="/customer/new" className="font-bold text-saffron underline underline-offset-4">
              {copy.dashboard.bookService}
            </Link>
          )}
        />
      )}
    </div>
  );
}
