import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import api from "../lib/api.js";
import { formatDateTime, formatPrice } from "../lib/bookingUtils.js";
import { translations } from "../lib/i18n.js";
import { useSocket } from "../lib/socket.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

const NEXT_STATUS = Object.freeze({
  Requested: "Accepted",
  Accepted: "On the way",
  "On the way": "In Progress",
  "In Progress": "Completed"
});

export default function ProviderJobDetail() {
  const { id } = useParams();
  const { language, copy } = useOutletContext();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { connected } = useSocket();
  useDisconnectedPolling(() => setReloadKey((key) => key + 1), connected);
  const statusCopy = translations[language].customer.statuses;
  const roleCopy = translations[language].customer.roles;

  useEffect(() => {
    function handleBookingStatus(event) {
      const update = event.detail;
      if (update?.bookingId !== id || typeof update.status !== "string" || !update.changedAt) return;
      setBooking((current) => current ? ({
        ...current,
        status: update.status,
        statusHistory: [
          ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
          {
            status: update.status,
            changedByRole: update.status === "Cancelled" ? "Customer" : "Provider",
            changedAt: update.changedAt,
            note: ""
          }
        ]
      }) : current);
    }

    window.addEventListener("sahulat:booking:status", handleBookingStatus);
    return () => window.removeEventListener("sahulat:booking:status", handleBookingStatus);
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setNotFound(false);
    api.get(`/api/bookings/${id}`)
      .then(({ data }) => {
        if (!data?.booking) throw new Error(copy.detail.loadError);
        if (active) setBooking(data.booking);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.response?.status === 404) setNotFound(true);
        else setError(requestError?.response?.data?.message || requestError.message || copy.detail.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey, copy.detail.loadError]);

  const nextStatus = useMemo(() => booking ? NEXT_STATUS[booking.status] || null : null, [booking]);

  async function updateStatus() {
    if (!booking || !nextStatus || busy) return;
    setBusy(true);
    setActionError("");
    try {
      const { data } = await api.patch(`/api/bookings/${booking._id}/status`, { status: nextStatus });
      if (!data?.booking) throw new Error(copy.detail.updateError);
      setBooking((current) => ({
        ...current,
        ...data.booking,
        customer: current.customer,
        service: current.service,
        provider: current.provider
      }));
      setConfirmOpen(false);
    } catch (requestError) {
      setActionError(requestError?.response?.data?.message || requestError.message || copy.detail.updateError);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" aria-busy="true">
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-52 rounded-3xl" />
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title={copy.detail.notFound}
        description=""
        action={<Link to="/provider/jobs" className="font-bold text-saffron underline underline-offset-4">{copy.detail.back}</Link>}
      />
    );
  }

  if (error || !booking) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-terracotta/40 bg-terracotta/10 p-6 text-sm" role="alert">
        <p>{error || copy.detail.loadError}</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-4 font-bold text-saffron underline">{copy.common.retry}</button>
      </section>
    );
  }

  const history = Array.isArray(booking.statusHistory) ? booking.statusHistory : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/provider/jobs" className="inline-flex text-sm font-bold text-saffron hover:text-cream">← {copy.detail.back}</Link>
      {actionError ? <p role="alert" className="rounded-xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-cream">{actionError}</p> : null}
      <section className="rounded-3xl border border-lilac/20 bg-gradient-to-br from-inkSoft to-ink p-6 shadow-2xl shadow-black/20 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.detail.eyebrow}</p>
            <h1 className="mt-3 break-all font-display text-3xl font-extrabold text-cream sm:text-4xl">{booking.trackingNumber}</h1>
          </div>
          <StatusChip status={booking.status} label={statusCopy[booking.status] || booking.status} />
        </div>
        <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <div><dt className="text-xs font-bold text-cream/55">{copy.detail.customer}</dt><dd className="mt-1 text-sm font-semibold text-cream">{booking.customer?.name || "—"}</dd></div>
          <div><dt className="text-xs font-bold text-cream/55">{copy.detail.service}</dt><dd className="mt-1 text-sm font-semibold text-cream">{booking.service?.name || "—"}</dd></div>
          <div><dt className="text-xs font-bold text-cream/55">{copy.detail.area}</dt><dd className="mt-1 text-sm text-cream">{booking.area || "—"}</dd></div>
          <div><dt className="text-xs font-bold text-cream/55">{copy.detail.schedule}</dt><dd className="mt-1 text-sm text-cream">{formatDateTime(booking.scheduledAt, language)}</dd></div>
          <div><dt className="text-xs font-bold text-cream/55">{copy.detail.address}</dt><dd className="mt-1 break-words text-sm text-cream">{booking.address || "—"}</dd></div>
          <div><dt className="text-xs font-bold text-cream/55">{copy.detail.price}</dt><dd className="mt-1 text-sm font-bold text-saffron">{formatPrice(booking.price, language)}</dd></div>
          {booking.notes ? <div className="sm:col-span-2"><dt className="text-xs font-bold text-cream/55">{copy.detail.notes}</dt><dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-cream/80">{booking.notes}</dd></div> : null}
        </dl>
        {nextStatus ? (
          <button type="button" onClick={() => setConfirmOpen(true)} className="mt-7 rounded-full bg-saffron px-5 py-3 text-sm font-bold text-ink hover:bg-cream">
            {copy.detail.nextAction[nextStatus]}
          </button>
        ) : null}
      </section>

      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:p-7">
        <h2 className="font-display text-xl font-bold text-cream">{copy.detail.history}</h2>
        {history.length ? (
          <ol className="mt-6 space-y-0">
            {history.map((entry, index) => (
              <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className={`mt-1 h-3 w-3 rounded-full ${entry.status === "Completed" ? "bg-firoza" : entry.status === "Cancelled" ? "bg-terracotta" : "bg-saffron"}`} />
                  {index < history.length - 1 ? <span className="my-1 min-h-8 w-px flex-1 bg-lilac/20" /> : null}
                </div>
                <div className="min-w-0 flex-1 pb-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusChip status={entry.status} label={statusCopy[entry.status] || entry.status} />
                    <time className="text-xs text-cream/55" dateTime={entry.changedAt}>{formatDateTime(entry.changedAt, language)}</time>
                  </div>
                  <p className="mt-2 text-xs text-cream/55">{copy.detail.changedBy}: {roleCopy[entry.changedByRole] || entry.changedByRole}</p>
                  {entry.note ? <p className="mt-2 text-sm leading-6 text-cream/75">{entry.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="mt-4 text-sm text-cream/60">—</p>}
      </section>

      <ConfirmModal
        open={confirmOpen}
        title={copy.detail.confirmTitle}
        description={copy.detail.confirmDescription}
        confirmLabel={copy.detail.confirm}
        cancelLabel={copy.detail.cancel}
        confirmingLabel={copy.detail.updating}
        busy={busy}
        onConfirm={updateStatus}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
