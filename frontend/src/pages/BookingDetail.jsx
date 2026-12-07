import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useOutletContext, useParams } from "react-router-dom";
import api from "../lib/api.js";
import {
  BOOKING_PROGRESS_STATUSES,
  formatDateTime,
  formatPrice
} from "../lib/bookingUtils.js";
import ConfirmModal from "../components/ConfirmModal.jsx";
import PayButton from "../components/PayButton.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import { useSocket } from "../lib/socket.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

export default function BookingDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { language, copy } = useOutletContext();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { connected } = useSocket();

  useDisconnectedPolling(() => setReloadKey((key) => key + 1), connected);

  useEffect(() => {
    function handleBookingStatus(event) {
      const update = event.detail;
      if (update?.bookingId !== id || typeof update.status !== "string" || !update.changedAt) return;
      setBooking((current) => {
        if (!current) return current;
        const history = Array.isArray(current.statusHistory) ? current.statusHistory : [];
        if (current.status === update.status && history.some((entry) => entry.changedAt === update.changedAt)) {
          return current;
        }
        return {
          ...current,
          status: update.status,
          statusHistory: [
            ...history,
            {
              status: update.status,
              changedByRole: "Provider",
              changedAt: update.changedAt,
              note: ""
            }
          ]
        };
      });
    }

    window.addEventListener("sahulat:booking:status", handleBookingStatus);
    return () => window.removeEventListener("sahulat:booking:status", handleBookingStatus);
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    setNotFound(false);

    api.get(`/api/bookings/${id}`)
      .then(({ data }) => {
        if (active) setBooking(data?.booking || null);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404) {
          setNotFound(true);
        } else {
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const progressStatus = useMemo(() => {
    if (!booking || booking.status !== "Cancelled") return booking?.status;
    const previousStatus = [...(booking.statusHistory || [])]
      .reverse()
      .find((entry) => entry.status !== "Cancelled")?.status;
    return previousStatus || "Requested";
  }, [booking]);

  const progressIndex = BOOKING_PROGRESS_STATUSES.indexOf(progressStatus);
  const canCancel = booking && ["Requested", "Accepted"].includes(booking.status);
  const createdTrackingNumber = location.state?.createdTrackingNumber;

  async function confirmCancel() {
    if (!booking || cancelBusy) return;
    setCancelBusy(true);
    setCancelError("");

    try {
      const { data } = await api.patch(`/api/bookings/${booking._id}/cancel`, {});
      if (!data?.booking) throw new Error(copy.detail.cancelError);
      setBooking((current) => current ? ({
        ...current,
        ...data.booking,
        service: current.service,
        provider: current.provider
      }) : data.booking);
      setCancelOpen(false);
    } catch (error) {
      setCancelError(error.response?.data?.message || copy.detail.cancelError);
    } finally {
      setCancelBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-5" aria-busy="true">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-56 w-full rounded-3xl" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title={copy.detail.notFoundTitle}
        description={copy.detail.notFoundDescription}
        action={(
          <Link to="/customer/bookings" className="font-bold text-saffron underline underline-offset-4">
            {copy.detail.back}
          </Link>
        )}
      />
    );
  }

  if (failed || !booking) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-terracotta/40 bg-terracotta/10 p-6 text-sm text-cream" role="alert">
        <p>{copy.detail.loadError}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-4 font-bold text-saffron underline underline-offset-4"
        >
          {copy.common.retry}
        </button>
      </section>
    );
  }

  const history = Array.isArray(booking.statusHistory) ? booking.statusHistory : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/customer/bookings" className="inline-flex text-sm font-bold text-saffron hover:text-cream">
        <span aria-hidden="true" className="me-2">←</span>{copy.detail.back}
      </Link>

      {createdTrackingNumber === booking.trackingNumber ? (
        <div className="rounded-2xl border border-firoza/35 bg-firoza/10 p-4 text-sm text-cream" role="status">
          {copy.detail.created} <strong className="text-firoza">{createdTrackingNumber}</strong>
        </div>
      ) : null}
      {booking.status === "Cancelled" ? (
        <div className="rounded-2xl border border-terracotta/35 bg-terracotta/10 p-4 text-sm text-cream" role="status">
          {copy.detail.cancelled}
        </div>
      ) : null}
      {cancelError ? (
        <div className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-cream" role="alert">
          {cancelError}
        </div>
      ) : null}

      <section className="rounded-3xl border border-lilac/20 bg-gradient-to-br from-inkSoft to-ink p-6 shadow-2xl shadow-black/20 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.detail.eyebrow}</p>
            <h1 className="mt-3 break-all font-display text-3xl font-extrabold text-cream sm:text-4xl">
              {booking.trackingNumber}
            </h1>
          </div>
          <StatusChip status={booking.status} label={copy.statuses[booking.status] || booking.status} />
        </div>

        <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.service}</dt>
            <dd className="mt-1 text-sm font-semibold text-cream">{booking.service?.name || copy.common.unknownService}</dd>
            {booking.service?.category ? <dd className="mt-1 text-xs text-cream/60">{booking.service.category}</dd> : null}
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.provider}</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-cream">
              {booking.provider?.name || copy.common.unknownProvider}
              {booking.provider?.verified ? (
                <span className="rounded-full border border-firoza/35 bg-firoza/10 px-2 py-0.5 text-[10px] font-bold text-firoza">
                  {copy.detail.verified}
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.schedule}</dt>
            <dd className="mt-1 text-sm text-cream">{formatDateTime(booking.scheduledAt, language)}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.price}</dt>
            <dd className="mt-1 text-sm font-bold text-saffron">{formatPrice(booking.price, language)}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.area}</dt>
            <dd className="mt-1 text-sm text-cream">{booking.area}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.address}</dt>
            <dd className="mt-1 break-words text-sm text-cream">{booking.address}</dd>
          </div>
          {booking.notes ? (
            <div className="sm:col-span-2">
              <dt className="text-xs font-bold uppercase tracking-wide text-cream/55">{copy.detail.notes}</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-cream/80">{booking.notes}</dd>
            </div>
          ) : null}
        </dl>

        {canCancel ? (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="mt-7 rounded-full border border-terracotta/45 px-5 py-3 text-sm font-bold text-terracotta transition hover:bg-terracotta/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
          >
            {copy.detail.cancel}
          </button>
        ) : null}
        {booking.status !== "Cancelled" ? (
          <PayButton
            booking={booking}
            language={language}
            copy={copy.payment}
            onPaid={() => setBooking((current) => current ? { ...current, paymentStatus: "Paid" } : current)}
          />
        ) : null}
      </section>

      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:p-7">
        <h2 className="font-display text-xl font-bold text-cream">{copy.detail.progress}</h2>
        {booking.status === "Cancelled" ? (
          <div className="mt-4">
            <StatusChip status="Cancelled" label={copy.statuses.Cancelled} />
          </div>
        ) : null}
        <ol className="relative mt-7 flex" aria-label={copy.detail.progress}>
          {BOOKING_PROGRESS_STATUSES.map((status, index) => {
            const complete = index <= progressIndex;
            const current = booking.status !== "Cancelled" && index === progressIndex;
            return (
              <li key={status} className="flex min-w-0 flex-1 flex-col items-center text-center">
                <div className="flex w-full items-center">
                  {index > 0 ? (
                    <span className={`h-0.5 flex-1 ${index <= progressIndex ? "bg-firoza" : "bg-lilac/20"}`} />
                  ) : null}
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold ${
                      current
                        ? "animate-pulse-ring border-saffron bg-saffron text-ink motion-reduce:animate-none"
                        : complete
                          ? "border-firoza bg-firoza/15 text-firoza"
                          : "border-lilac/25 bg-ink text-cream/45"
                    }`}
                    aria-current={current ? "step" : undefined}
                  >
                    {complete ? "✓" : index + 1}
                  </span>
                  {index < BOOKING_PROGRESS_STATUSES.length - 1 ? (
                    <span className={`h-0.5 flex-1 ${index < progressIndex ? "bg-firoza" : "bg-lilac/20"}`} />
                  ) : null}
                </div>
                <span className={`mt-3 px-1 text-[10px] font-semibold leading-4 sm:text-xs ${complete ? "text-cream" : "text-cream/45"}`}>
                  {copy.statuses[status]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:p-7">
        <h2 className="font-display text-xl font-bold text-cream">{copy.detail.history}</h2>
        {history.length > 0 ? (
          <ol className="mt-6 space-y-0">
            {history.map((entry, index) => (
              <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className={`mt-1 h-3 w-3 rounded-full ${entry.status === "Completed" ? "bg-firoza" : entry.status === "Cancelled" ? "bg-terracotta" : "bg-saffron"}`} />
                  {index < history.length - 1 ? <span className="my-1 min-h-8 w-px flex-1 bg-lilac/20" /> : null}
                </div>
                <div className="min-w-0 flex-1 pb-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusChip status={entry.status} label={copy.statuses[entry.status] || entry.status} />
                    <time className="text-xs text-cream/55" dateTime={entry.changedAt}>
                      {formatDateTime(entry.changedAt, language)}
                    </time>
                  </div>
                  <p className="mt-2 text-xs text-cream/55">
                    {copy.detail.changedBy}: {copy.roles[entry.changedByRole] || entry.changedByRole}
                  </p>
                  {entry.note ? <p className="mt-2 text-sm leading-6 text-cream/75">{entry.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-cream/60">{copy.common.noResults}</p>
        )}
      </section>

      <ConfirmModal
        open={cancelOpen}
        title={copy.detail.cancelTitle}
        description={copy.detail.cancelDescription}
        confirmLabel={copy.detail.confirmCancel}
        cancelLabel={copy.detail.keepBooking}
        confirmingLabel={copy.detail.cancelling}
        busy={cancelBusy}
        onConfirm={confirmCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
