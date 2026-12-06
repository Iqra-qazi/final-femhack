import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api.js";
import { formatPrice } from "../lib/bookingUtils.js";

export default function PayButton({ booking, language, copy, onPaid }) {
  const idempotencyKeyRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState("idle");
  const [payment, setPayment] = useState(null);

  async function submitPayment(startNewAttempt = false) {
    if (busy) return;
    if (startNewAttempt) idempotencyKeyRef.current = null;
    if (!idempotencyKeyRef.current) {
      if (typeof globalThis.crypto?.randomUUID !== "function") {
        setState("unavailable");
        return;
      }
      idempotencyKeyRef.current = globalThis.crypto.randomUUID();
    }

    setBusy(true);
    setState("idle");
    try {
      const { data } = await api.post(
        `/api/payments/booking/${booking._id}`,
        {},
        { headers: { "Idempotency-Key": idempotencyKeyRef.current } }
      );
      if (data?.payment?.status === "succeeded") {
        setPayment(data.payment);
        setState("success");
        idempotencyKeyRef.current = null;
        onPaid?.();
      } else if (data?.payment?.status === "failed") {
        setState("insufficient");
      } else {
        setState("retry");
      }
    } catch (error) {
      if (error.response?.status === 402) {
        setState("insufficient");
      } else if (error.response?.status === 409) {
        setState("alreadyPaid");
      } else {
        setState("retry");
      }
    } finally {
      setBusy(false);
    }
  }

  if (state === "success") {
    return (
      <div className="mt-7 rounded-2xl border border-firoza/35 bg-firoza/10 p-4" role="status">
        <p className="font-bold text-firoza">{copy.success}</p>
        {payment ? <p className="mt-1 text-sm text-cream">{formatPrice(payment.amount, language)}</p> : null}
        <Link to={`/customer/bookings/${booking._id}/receipt`} className="mt-3 inline-flex font-bold text-saffron underline underline-offset-4">
          {copy.receipt}
        </Link>
      </div>
    );
  }

  if (state === "alreadyPaid" || booking.paymentStatus === "Paid") {
    return (
      <div className="mt-7 rounded-2xl border border-firoza/35 bg-firoza/10 p-4" role="status">
        <p className="font-bold text-firoza">{copy.alreadyPaid}</p>
        <Link to={`/customer/bookings/${booking._id}/receipt`} className="mt-2 inline-flex font-bold text-saffron underline underline-offset-4">
          {copy.receipt}
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-7 space-y-3">
      {state === "insufficient" ? (
        <div className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4" role="alert">
          <p className="font-bold text-terracotta">{copy.insufficient}</p>
          <p className="mt-1 text-sm text-cream/80">{copy.insufficientDescription}</p>
          <Link to="/customer/wallet" className="mt-2 inline-flex font-bold text-saffron underline underline-offset-4">
            {copy.topup}
          </Link>
        </div>
      ) : null}
      {state === "retry" || state === "unavailable" ? (
        <p className="rounded-xl border border-terracotta/30 bg-terracotta/10 p-3 text-sm text-cream" role="alert">
          {state === "unavailable" ? copy.unavailable : copy.error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={busy || state === "unavailable"}
        onClick={() => submitPayment(state === "insufficient")}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy
          ? copy.paying
          : state === "retry"
            ? copy.retry
            : state === "insufficient"
              ? copy.newAttempt
              : copy.pay}
      </button>
    </div>
  );
}
