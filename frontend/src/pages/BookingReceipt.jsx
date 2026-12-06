import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import api from "../lib/api.js";
import { formatDateTime, formatPrice } from "../lib/bookingUtils.js";

export default function BookingReceipt() {
  const { id } = useParams();
  const { language, copy } = useOutletContext();
  const text = copy.receipt;
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setFailed(false);
    api.get(`/api/bookings/${id}/receipt`)
      .then(({ data }) => {
        if (active) setReceipt(data?.receipt || null);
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

  if (loading) {
    return <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-96 w-full rounded-3xl" /></div>;
  }
  if (notFound) {
    return (
      <EmptyState
        title={text.notFoundTitle}
        description={text.notFoundDescription}
        action={<Link to={`/customer/bookings/${id}`} className="font-bold text-saffron underline">{text.back}</Link>}
      />
    );
  }
  if (failed || !receipt) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
        <p>{text.loadError}</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
      </section>
    );
  }

  const rows = [
    [text.customer, receipt.customer?.name],
    [text.provider, receipt.provider?.name],
    [text.service, receipt.service?.name],
    [text.amount, formatPrice(receipt.amount, language)],
    [text.paymentStatus, receipt.paymentStatus],
    [text.paidAt, formatDateTime(receipt.paidAt, language)],
    [text.paymentId, receipt.paymentId]
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 print:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-4 print-hide">
        <Link to={`/customer/bookings/${id}`} className="font-bold text-saffron hover:text-cream">← {text.back}</Link>
        <button type="button" onClick={() => window.print()} className="rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink hover:bg-cream">
          {text.print}
        </button>
      </div>
      <article className="print-card rounded-3xl border border-lilac/20 bg-inkSoft p-6 shadow-2xl shadow-black/20 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream">{text.title}</h1>
        <p className="mt-2 break-all text-lg font-bold text-firoza">{receipt.trackingNumber}</p>
        <dl className="mt-8 divide-y divide-lilac/15">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
              <dt className="text-sm text-cream/60">{label}</dt>
              <dd className="break-all text-sm font-semibold text-cream">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  );
}
