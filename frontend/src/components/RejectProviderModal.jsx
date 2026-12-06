import { useId, useState } from "react";

export default function RejectProviderModal({
  open,
  copy,
  errorMessage = "",
  busy = false,
  onCancel,
  onSubmit
}) {
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 5) {
      setError(copy.reasonRequired);
      return;
    }
    setError("");
    const submitted = await onSubmit(trimmedReason);
    if (submitted) setReason("");
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/80 p-4 backdrop-blur-sm" role="presentation">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-3xl border border-terracotta/35 bg-inkSoft p-6 shadow-2xl shadow-black/40 sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${reasonId}-title`}
      >
        <h2 id={`${reasonId}-title`} className="font-display text-2xl font-bold text-cream">{copy.rejectingTitle}</h2>
        <label htmlFor={reasonId} className="mt-6 block text-sm font-semibold text-cream">{copy.reasonLabel}</label>
        <textarea
          id={reasonId}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={4}
          minLength={5}
          maxLength={1000}
          required
          disabled={busy}
          className="mt-2 w-full rounded-2xl border border-lilac/25 bg-ink px-4 py-3 text-sm text-cream outline-none focus:border-saffron"
        />
        {error ? <p className="mt-2 text-sm text-terracotta" role="alert">{error}</p> : null}
        {errorMessage ? <p className="mt-2 text-sm text-terracotta" role="alert">{errorMessage}</p> : null}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" disabled={busy} onClick={onCancel} className="rounded-full border border-lilac/25 px-5 py-3 text-sm font-semibold text-cream disabled:opacity-50">
            {copy.cancel}
          </button>
          <button type="submit" disabled={busy} className="rounded-full bg-terracotta px-5 py-3 text-sm font-bold text-cream disabled:opacity-50">
            {busy ? "…" : copy.submitReject}
          </button>
        </div>
      </form>
    </div>
  );
}
