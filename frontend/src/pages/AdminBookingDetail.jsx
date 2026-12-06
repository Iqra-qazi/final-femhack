import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import api from "../lib/api.js";
import { formatDateTime, formatPrice } from "../lib/bookingUtils.js";

export default function AdminBookingDetail() {
  const { id } = useParams();
  const { language, copy } = useOutletContext();
  const text = copy.detail;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setFailed(false);
    api.get(`/api/admin/bookings/${id}`)
      .then(({ data }) => {
        if (active) setBooking(data?.booking || null);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404) setNotFound(true);
        else setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-72 w-full rounded-3xl" /></div>;
  if (notFound) return <EmptyState title={text.loadError} description="" action={<Link to="/admin/bookings" className="font-bold text-saffron underline">{text.back}</Link>} />;
  if (failed || !booking) {
    return (
      <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
        <p>{text.loadError}</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
      </section>
    );
  }

  const details = [
    [text.customer, booking.customer?.name || "—"],
    [text.provider, booking.provider?.name || "—"],
    [text.service, booking.service?.name || "—"],
    [text.area, booking.area],
    [text.address, booking.address],
    [text.schedule, formatDateTime(booking.scheduledAt, language)],
    [text.price, formatPrice(booking.price, language)],
    [text.paymentStatus, booking.paymentStatus]
  ];
  const history = Array.isArray(booking.statusHistory) ? booking.statusHistory : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/admin/bookings" className="font-bold text-saffron underline underline-offset-4">← {text.back}</Link>
      <section className="rounded-3xl border border-lilac/20 bg-inkSoft p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.title}</p>
            <h1 className="mt-3 break-all font-display text-3xl font-extrabold text-cream">{booking.trackingNumber}</h1>
          </div>
          <StatusChip status={booking.status} label={copy.statuses[booking.status] || booking.status} />
        </div>
        <dl className="mt-7 grid gap-5 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-bold uppercase tracking-wide text-cream/50">{label}</dt>
              <dd className="mt-1 break-words text-sm font-semibold text-cream">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-cream">{text.history}</h2>
        {history.length ? (
          <ol className="mt-6 space-y-4">
            {history.map((entry, index) => (
              <li key={`${entry.status}-${entry.changedAt}-${index}`} className="border-s-2 border-lilac/25 ps-4">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusChip status={entry.status} label={copy.statuses[entry.status] || entry.status} />
                  <time className="text-xs text-cream/55" dateTime={entry.changedAt}>{formatDateTime(entry.changedAt, language)}</time>
                </div>
                <p className="mt-2 text-xs text-cream/55">{text.changedBy}: {entry.changedByRole || "—"}</p>
                {entry.note ? <p className="mt-2 text-sm text-cream/75">{text.note}: {entry.note}</p> : null}
              </li>
            ))}
          </ol>
        ) : <p className="mt-4 text-sm text-cream/55">{copy.common.noResults}</p>}
      </section>
    </div>
  );
}
