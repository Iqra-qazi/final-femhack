import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import api from "../lib/api.js";
import { ACTIVE_BOOKING_STATUSES } from "../lib/bookingUtils.js";
import { useAuth } from "../context/AuthContext.jsx";
import BookingCard from "../components/BookingCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import { useSocket } from "../lib/socket.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

function getStatusTotal(status) {
  const params = new URLSearchParams({ status, page: "1", limit: "1" });
  return api.get(`/api/bookings/mine?${params.toString()}`);
}

export default function CustomerDashboard() {
  const { language, copy } = useOutletContext();
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { connected } = useSocket();
  useDisconnectedPolling(() => setReloadKey((key) => key + 1), connected);

  useEffect(() => {
    function handleBookingStatus() {
      setReloadKey((key) => key + 1);
    }
    window.addEventListener("sahulat:booking:status", handleBookingStatus);
    return () => window.removeEventListener("sahulat:booking:status", handleBookingStatus);
  }, []);

  useEffect(() => {
    let active = true;
    setFailed(false);

    const latestParams = new URLSearchParams({ page: "1", limit: "3" });
    Promise.all([
      api.get(`/api/bookings/mine?${latestParams.toString()}`),
      ...ACTIVE_BOOKING_STATUSES.map(getStatusTotal),
      getStatusTotal("Completed")
    ])
      .then(([latest, ...counts]) => {
        if (!active) return;
        const activeTotal = counts
          .slice(0, ACTIVE_BOOKING_STATUSES.length)
          .reduce((sum, result) => sum + Number(result.data?.total || 0), 0);
        const completedTotal = Number(
          counts[ACTIVE_BOOKING_STATUSES.length]?.data?.total || 0
        );

        setDashboard({
          bookings: Array.isArray(latest.data?.items) ? latest.data.items : [],
          total: Number(latest.data?.total || 0),
          active: activeTotal,
          completed: completedTotal
        });
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const stats = [
    { label: copy.dashboard.active, value: dashboard?.active, note: copy.dashboard.activeDescription, tone: "text-saffron" },
    { label: copy.dashboard.completed, value: dashboard?.completed, note: copy.dashboard.completedDescription, tone: "text-firoza" },
    { label: copy.dashboard.total, value: dashboard?.total, note: copy.dashboard.totalDescription, tone: "text-lilac" }
  ];

  return (
    <div className="space-y-9">
      <section className="relative overflow-hidden rounded-[2rem] border border-lilac/20 bg-gradient-to-br from-inkSoft via-inkSoft to-ink p-6 shadow-2xl shadow-black/20 sm:p-9 lg:p-11">
        <div className="pointer-events-none absolute -end-10 -top-20 h-56 w-56 rounded-full bg-lilac/10 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.dashboard.eyebrow}</p>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-cream sm:text-5xl">
              {copy.dashboard.greeting}{user?.name ? `, ${user.name}` : ""}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-cream/70 sm:text-base">
              {copy.dashboard.subtitle}
            </p>
          </div>
          <Link
            to="/customer/new"
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink shadow-lg shadow-saffron/10 transition hover:-translate-y-0.5 hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
          >
            {copy.dashboard.bookService}
          </Link>
        </div>
      </section>

      {failed ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm text-cream" role="alert">
          <p>{copy.dashboard.loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 font-bold text-saffron underline decoration-saffron/50 underline-offset-4"
          >
            {copy.common.retry}
          </button>
        </section>
      ) : null}

      <section aria-label={copy.dashboard.active} className="grid gap-4 sm:grid-cols-3">
        {dashboard
          ? stats.map((stat) => (
              <article key={stat.label} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5 sm:p-6">
                <p className="text-sm font-semibold text-cream/70">{stat.label}</p>
                <p className={`mt-4 font-display text-4xl font-extrabold ${stat.tone}`}>{stat.value}</p>
                <p className="mt-2 text-xs text-cream/55">{stat.note}</p>
              </article>
            ))
          : failed
            ? stats.map((stat) => (
                <article key={stat.label} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5 sm:p-6">
                  <p className="text-sm font-semibold text-cream/70">{stat.label}</p>
                  <p className="mt-4 font-display text-4xl font-extrabold text-cream/40">—</p>
                  <p className="mt-2 text-xs text-cream/55">{stat.note}</p>
                </article>
              ))
            : Array.from({ length: 3 }, (_, index) => (
              <article key={index} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5 sm:p-6" aria-busy={!failed}>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-4 h-10 w-16" />
                <Skeleton className="mt-3 h-3 w-36" />
              </article>
            ))}
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-cream">{copy.dashboard.latestTitle}</h2>
            <p className="mt-1 text-sm text-cream/60">{copy.dashboard.latestDescription}</p>
          </div>
          {dashboard?.total > 0 ? (
            <Link to="/customer/bookings" className="text-sm font-bold text-saffron hover:text-cream">
              {copy.dashboard.viewAll}
            </Link>
          ) : null}
        </div>

        {failed ? null : !dashboard ? (
          <div className="space-y-3" aria-busy={!failed}>
            {[0, 1, 2].map((row) => (
              <div key={row} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="mt-3 h-4 w-52" />
              </div>
            ))}
          </div>
        ) : dashboard.bookings.length > 0 ? (
          <div className="space-y-3">
            {dashboard.bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                language={language}
                copy={copy}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={copy.dashboard.emptyTitle}
            description={copy.dashboard.emptyDescription}
            action={(
              <Link
                to="/customer/new"
                className="inline-flex rounded-full bg-saffron px-5 py-3 text-sm font-bold text-ink hover:bg-cream"
              >
                {copy.dashboard.bookService}
              </Link>
            )}
          />
        )}
      </section>
    </div>
  );
}
