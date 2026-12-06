import { useEffect, useId } from "react";

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirmingLabel,
  busy = false,
  onConfirm,
  onCancel
}) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape" && !busy) onCancel();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/80 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-3xl border border-terracotta/35 bg-inkSoft p-6 shadow-2xl shadow-black/40 sm:p-8"
      >
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-terracotta/15 text-xl text-terracotta" aria-hidden="true">
          !
        </div>
        <h2 id={titleId} className="mt-5 font-display text-2xl font-bold text-cream">{title}</h2>
        <p id={descriptionId} className="mt-3 text-sm leading-7 text-cream/70">{description}</p>
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-full border border-lilac/25 px-5 py-3 text-sm font-semibold text-cream hover:border-lilac/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-full bg-terracotta px-5 py-3 text-sm font-bold text-cream hover:bg-terracotta/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? confirmingLabel : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
