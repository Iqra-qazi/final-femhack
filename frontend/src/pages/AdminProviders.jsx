import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import RejectProviderModal from "../components/RejectProviderModal.jsx";
import Skeleton from "../components/Skeleton.jsx";
import api from "../lib/api.js";

const statusClass = {
  pending: "border-saffron/35 bg-saffron/10 text-saffron",
  verified: "border-firoza/35 bg-firoza/10 text-firoza",
  rejected: "border-terracotta/35 bg-terracotta/10 text-terracotta"
};

export default function AdminProviders() {
  const { copy } = useOutletContext();
  const text = copy.providers;
  const [status, setStatus] = useState("pending");
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    api.get(`/api/admin/providers${params.size ? `?${params}` : ""}`)
      .then(({ data }) => {
        if (active) setProviders(Array.isArray(data?.providers) ? data.providers : []);
      })
      .catch(() => {
        if (active) setError(text.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, reloadKey, text.loadError]);

  async function verifyProvider() {
    if (!verifyTarget || busy) return;
    setBusy(true);
    setActionError("");
    try {
      await api.patch(`/api/admin/providers/${verifyTarget._id}/verify`, {});
      setVerifyTarget(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || text.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function rejectProvider(reason) {
    if (!rejectTarget || busy) return;
    setBusy(true);
    setActionError("");
    try {
      await api.patch(`/api/admin/providers/${rejectTarget._id}/reject`, { reason });
      setRejectTarget(null);
      setReloadKey((key) => key + 1);
      return true;
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || text.actionError);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.eyebrow}</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{text.title}</h1>
          <p className="mt-3 text-sm text-cream/60">{text.description}</p>
        </div>
        <label className="text-sm font-semibold text-cream">
          {text.filter}
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 block min-h-11 rounded-xl border border-lilac/25 bg-inkSoft px-4 text-cream">
            <option value="">{text.all}</option>
            <option value="pending">{text.pending}</option>
            <option value="verified">{text.verified}</option>
            <option value="rejected">{text.rejected}</option>
          </select>
        </label>
      </header>

      {actionError ? <p className="rounded-xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm" role="alert">{actionError}</p> : null}
      {error ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      ) : providers.length === 0 ? (
        <EmptyState title={text.empty} description="" />
      ) : (
        <div className="space-y-3">
          {providers.map((provider) => (
            <article key={provider._id} className="flex flex-wrap items-start justify-between gap-5 rounded-2xl border border-lilac/15 bg-inkSoft p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-lg font-bold text-cream">{provider.user?.name || "—"}</h2>
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusClass[provider.verificationStatus] || "border-lilac/20 text-cream"}`}>
                    {text[provider.verificationStatus] || provider.verificationStatus}
                  </span>
                </div>
                <p className="mt-2 text-sm text-cream/70">{provider.category} · {provider.area}</p>
                <p className="mt-1 text-xs text-cream/50">{provider.user?.email || ""}</p>
                {provider.rejectionReason ? <p className="mt-3 text-sm text-terracotta">{text.reason}: {provider.rejectionReason}</p> : null}
              </div>
              {provider.verificationStatus === "pending" ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setVerifyTarget(provider)} className="rounded-full bg-firoza px-4 py-2 text-sm font-bold text-ink hover:bg-cream">{text.verify}</button>
                  <button type="button" onClick={() => setRejectTarget(provider)} className="rounded-full border border-terracotta/45 px-4 py-2 text-sm font-bold text-terracotta hover:bg-terracotta/10">{text.reject}</button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(verifyTarget)}
        title={text.confirmVerifyTitle}
        description={text.confirmVerifyDescription}
        confirmLabel={text.confirmVerify}
        cancelLabel={text.cancel}
        confirmingLabel={copy.common.loading}
        busy={busy}
        onConfirm={verifyProvider}
        onCancel={() => setVerifyTarget(null)}
      />
      <RejectProviderModal
        open={Boolean(rejectTarget)}
        copy={text}
        errorMessage={actionError}
        busy={busy}
        onCancel={() => setRejectTarget(null)}
        onSubmit={rejectProvider}
      />
    </div>
  );
}
