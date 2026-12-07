import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useOutletContext } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import api from "../lib/api.js";
import { formatDateTime, formatPrice } from "../lib/bookingUtils.js";
import StatusChip from "../components/StatusChip.jsx";
import { useSocket } from "../lib/socket.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-lilac/25 bg-ink px-4 py-3 text-sm text-cream outline-none transition focus:border-saffron focus:ring-2 focus:ring-saffron/20";

export default function CustomerWallet() {
  const { language, copy } = useOutletContext();
  const text = copy.wallet;
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [topupError, setTopupError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { socket, connected } = useSocket();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({ defaultValues: { amount: "" } });

  const refreshWallet = useCallback(async () => {
    setLoadError("");
    try {
      const { data } = await api.get("/api/wallet");
      setWallet(data);
    } catch {
      setLoadError(text.loadError);
    }
    setLoading(false);
  }, [text.loadError]);

  useEffect(() => {
    setLoading(true);
    refreshWallet();
  }, [reloadKey, refreshWallet]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleWalletUpdate = (update) => {
      if (Number.isSafeInteger(update?.balance)) {
        setWallet((current) => ({ ...current, balance: update.balance }));
      }
    };
    socket.on("wallet:update", handleWalletUpdate);
    return () => socket.off("wallet:update", handleWalletUpdate);
  }, [socket]);

  useEffect(() => {
    const handlePaymentSuccess = () => refreshWallet();
    window.addEventListener("sahulat:payment:succeeded", handlePaymentSuccess);
    return () => window.removeEventListener("sahulat:payment:succeeded", handlePaymentSuccess);
  }, [refreshWallet]);

  useDisconnectedPolling(refreshWallet, connected);

  async function onTopup(values) {
    setTopupError("");
    setSuccess("");
    try {
      const { data } = await api.post("/api/wallet/topup", { amount: values.amount });
      setWallet((current) => ({ ...current, balance: data.balance }));
      setSuccess(data.message || text.topupSuccess);
      reset();
    } catch (error) {
      setTopupError(error.response?.data?.message || text.topupError);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{text.title}</h1>
        <p className="mt-3 text-sm leading-7 text-cream/65">{text.description}</p>
      </header>

      {loading ? (
        <Skeleton className="h-36 w-full rounded-3xl" />
      ) : loadError ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : (
        <section className="rounded-3xl border border-lilac/20 bg-gradient-to-br from-inkSoft to-ink p-6 sm:p-8">
          <p className="text-sm font-semibold text-cream/65">{text.balance}</p>
          <p className="mt-3 font-display text-4xl font-extrabold text-saffron">{formatPrice(wallet?.balance, language)}</p>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <form onSubmit={handleSubmit(onTopup)} className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 sm:p-7">
          <h2 className="font-display text-xl font-bold text-cream">{text.topupTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-cream/60">{text.topupHint}</p>
          <label htmlFor="wallet-topup-amount" className="mt-5 block text-sm font-semibold text-cream">{text.amount}</label>
          <input
            id="wallet-topup-amount"
            type="number"
            min="1"
            max="50000"
            step="1"
            inputMode="numeric"
            className={inputClass}
            aria-invalid={Boolean(errors.amount)}
            {...register("amount", {
              required: text.amount,
              valueAsNumber: true,
              min: { value: 1, message: text.amountInvalid },
              max: { value: 50000, message: text.amountInvalid },
              validate: (value) => Number.isInteger(value) || text.amountInvalid
            })}
          />
          {errors.amount ? <p className="mt-2 text-xs text-terracotta" role="alert">{errors.amount.message}</p> : null}
          {success ? <p className="mt-3 text-sm text-firoza" role="status">{success}</p> : null}
          {topupError ? <p className="mt-3 text-sm text-terracotta" role="alert">{topupError}</p> : null}
          <button type="submit" disabled={isSubmitting} className="mt-5 min-h-12 rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink hover:bg-cream disabled:opacity-50">
            {isSubmitting ? text.toppingUp : text.topupButton}
          </button>
        </form>

        <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 sm:p-7">
          <h2 className="font-display text-xl font-bold text-cream">{text.history}</h2>
          {loading ? (
            <div className="mt-5 space-y-3" aria-busy="true">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : !wallet?.recentPayments?.length ? (
            <EmptyState className="mt-5 px-4 py-7" title={text.noPayments} description="" />
          ) : (
            <ul className="mt-5 space-y-3">
              {wallet.recentPayments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-lilac/10 bg-ink p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-cream">{payment.service || copy.common.unknownService}</p>
                    <p className="mt-1 text-xs text-cream/55">{payment.trackingNumber || "—"} · {formatDateTime(payment.paidAt || payment.createdAt, language)}</p>
                  </div>
                  <div className="text-end">
                    <p className="font-bold text-saffron">{formatPrice(payment.amount, language)}</p>
                    <StatusChip status={payment.status} label={text.paymentStatuses[payment.status] || payment.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </div>
  );
}
