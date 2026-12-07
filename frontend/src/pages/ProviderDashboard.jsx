import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import VerificationBanner from "../components/VerificationBanner.jsx";
import api from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDateTime, formatPrice } from "../lib/bookingUtils.js";
import { translations } from "../lib/i18n.js";
import { useSocket } from "../lib/socket.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

const IN_PROGRESS_STATUSES = ["Accepted", "On the way", "In Progress"];

function statusTotal(status) {
  const params = new URLSearchParams({ status, page: "1", limit: "1" });
  return api.get(`/api/bookings/mine?${params.toString()}`);
}

function schedule(value, language) {
  return formatDateTime(value, language);
}

export default function ProviderDashboard() {
  const { language, copy } = useOutletContext();
  const { user } = useAuth();
  const statusCopy = translations[language].customer.statuses;
  const [dashboard, setDashboard] = useState(null);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const seenJobs = useRef(new Set());
  const { connected } = useSocket();
  const reloadDashboard = useCallback(() => setReloadKey((key) => key + 1), []);
  useDisconnectedPolling(reloadDashboard, connected);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      api.get("/api/providers/me").catch((requestError) => {
        if (requestError.response?.status === 404) return null;
        throw requestError;
      }),
      api.get("/api/bookings/mine?page=1&limit=10"),
      statusTotal("Requested"),
      ...IN_PROGRESS_STATUSES.map(statusTotal),
      statusTotal("Completed")
    ])
      .then(([profileResponse, jobsResponse, requestedResult, ...statusResults]) => {
        if (!active) return;
        const jobs = jobsResponse.data?.items;
        if (!Array.isArray(jobs)) {
          throw new Error("Provider bookings response did not include an items array.");
        }
        const profile = profileResponse?.data?.profile ?? null;
        if (profileResponse && !profile) {
          throw new Error("Provider profile response did not include a profile.");
        }
        seenJobs.current = new Set(jobs.map((booking) => booking._id).filter(Boolean));
        const inProgressCount = statusResults
          .slice(0, IN_PROGRESS_STATUSES.length)
          .reduce((sum, result) => sum + Number(result.data?.total || 0), 0);
        const completedCount = Number(
          statusResults[IN_PROGRESS_STATUSES.length]?.data?.total || 0
        );
        setDashboard({
          profile,
          jobs,
          counts: {
            newJobs: Number(requestedResult.data?.total || 0),
            inProgress: inProgressCount,
            completed: completedCount
          }
        });
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError?.response?.data?.message || requestError.message || copy.dashboard.loadError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [copy.dashboard.loadError, reloadKey]);

  useEffect(() => {
    function handleNewBooking(event) {
      const payload = event.detail;
      if (!payload?.bookingId || seenJobs.current.has(payload.bookingId)) return;
      seenJobs.current.add(payload.bookingId);
      const preview = {
        _id: payload.bookingId,
        trackingNumber: payload.trackingNumber,
        status: "Requested",
        service: { name: payload.serviceName },
        area: payload.area,
        scheduledAt: payload.scheduledAt,
        live: true
      };
      setLiveAlerts((current) => [preview, ...current.filter((item) => item._id !== preview._id)].slice(0, 5));
      setDashboard((current) => current ? ({
        ...current,
        jobs: [preview, ...current.jobs.filter((item) => item._id !== preview._id)].slice(0, 10),
        counts: { ...current.counts, newJobs: current.counts.newJobs + 1 }
      }) : current);

      api.get(`/api/bookings/${payload.bookingId}`)
        .then(({ data }) => {
          const booking = data?.booking;
          if (!booking) throw new Error(copy.dashboard.loadError);
          setDashboard((current) => current ? ({
            ...current,
            jobs: current.jobs.map((item) => item._id === booking._id ? booking : item)
          }) : current);
        })
        .catch((requestError) => {
          setError(requestError?.response?.data?.message || requestError.message || copy.dashboard.loadError);
        });
    }

    window.addEventListener("sahulat:booking:new", handleNewBooking);
    return () => window.removeEventListener("sahulat:booking:new", handleNewBooking);
  }, [copy.dashboard.loadError]);

  useEffect(() => {
    function handleBookingStatus(event) {
      const update = event.detail;
      if (!update?.bookingId || !update.status) return;
      setDashboard((current) => {
        if (!current) return current;
        const jobs = current.jobs.map((booking) => booking._id === update.bookingId
          ? {
            ...booking,
            status: update.status,
            statusHistory: [
              ...(Array.isArray(booking.statusHistory) ? booking.statusHistory : []),
              {
                status: update.status,
                changedByRole: update.status === "Cancelled" ? "Customer" : "Provider",
                changedAt: update.changedAt,
                note: ""
              }
            ]
          }
          : booking);
        return { ...current, jobs };
      });
    }

    window.addEventListener("sahulat:booking:status", handleBookingStatus);
    return () => window.removeEventListener("sahulat:booking:status", handleBookingStatus);
  }, []);

  const cards = [
    { key: "newJobs", label: copy.dashboard.newJobs, color: "text-saffron" },
    { key: "inProgress", label: copy.dashboard.inProgress, color: "text-lilac" },
    { key: "completed", label: copy.dashboard.completed, color: "text-firoza" }
  ];

  return (
    <div className="space-y-7">
      <header className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.dashboard.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{copy.dashboard.title}</h1>
        <p className="mt-3 text-sm text-cream/70">{copy.dashboard.description}{user?.name ? ` · ${user.name}` : ""}</p>
      </header>

      {error ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">
            {copy.common.retry}
          </button>
        </section>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
        </div>
      ) : dashboard ? (
        <VerificationBanner profile={dashboard?.profile} copy={copy} />
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3" aria-label={copy.dashboard.title}>
        {cards.map((card) => (
          <article key={card.key} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5">
            <p className="text-sm font-semibold text-cream/65">{card.label}</p>
            {loading ? <Skeleton className="mt-4 h-9 w-20" /> : (
              <p className={`mt-4 font-display text-3xl font-extrabold ${card.color}`}>
                {dashboard?.counts?.[card.key] ?? "—"}
              </p>
            )}
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-lilac/20 bg-inkSoft p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-cream">{copy.dashboard.liveTitle}</h2>
          <span className={`h-2.5 w-2.5 rounded-full ${connected ? "bg-firoza" : "bg-terracotta"} shadow-[0_0_0_6px_rgba(31,181,168,0.12)]`} aria-label={connected ? translations[language].realtime.live : translations[language].realtime.reconnecting} />
        </div>
        {liveAlerts.length ? (
          <ul className="mt-4 space-y-3">
            {liveAlerts.map((booking) => (
              <li key={booking._id} className="animate-fade-up rounded-2xl border border-firoza/30 bg-firoza/5 p-4 motion-reduce:animate-none">
                <Link to={`/provider/jobs/${booking._id}`} className="flex flex-wrap items-center justify-between gap-3">
                  <span>
                    <strong className="block text-sm text-cream">{booking.trackingNumber}</strong>
                    <span className="mt-1 block text-xs text-cream/65">{booking.service?.name} · {booking.area}</span>
                  </span>
                  <StatusChip status="Requested" label={statusCopy.Requested} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm leading-6 text-cream/60">{copy.dashboard.liveEmpty}</p>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-cream">{copy.dashboard.jobsTitle}</h2>
          <Link to="/provider/jobs" className="text-sm font-bold text-saffron underline underline-offset-4">{copy.dashboard.viewJobs}</Link>
        </div>
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((item) => <Skeleton key={item} className="h-24 rounded-2xl" />)}
          </div>
        ) : dashboard?.jobs?.length ? (
          <div className="space-y-3">
            {dashboard.jobs.slice(0, 5).map((booking) => (
              <Link key={booking._id} to={`/provider/jobs/${booking._id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lilac/15 bg-inkSoft p-5 hover:border-lilac/40">
                <span>
                  <strong className="block text-sm text-saffron">{booking.trackingNumber}</strong>
                  <span className="mt-1 block text-sm text-cream">{booking.service?.name || copy.common.service}</span>
                  <span className="mt-1 block text-xs text-cream/55">{schedule(booking.scheduledAt, language)} · {booking.area}</span>
                </span>
                <span className="flex items-center gap-3">
                  <StatusChip status={booking.status} label={statusCopy[booking.status] || booking.status} />
                  <span className="text-sm font-bold text-cream">{formatPrice(booking.price, language)}</span>
                </span>
              </Link>
            ))}
          </div>
        ) : error ? null : (
          <EmptyState title={copy.dashboard.emptyTitle} description={copy.dashboard.emptyDescription} />
        )}
      </section>
    </div>
  );
}
