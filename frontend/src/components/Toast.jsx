export default function Toast({ message, dismissLabel, onDismiss }) {
  if (!message) return null;

  return (
    <div className="fixed inset-x-4 top-20 z-[70] mx-auto flex max-w-lg items-start justify-between gap-4 rounded-2xl border border-firoza/40 bg-inkSoft p-4 text-sm text-cream shadow-2xl shadow-black/30" role="status" aria-live="polite">
      <p className="min-w-0 flex-1">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={dismissLabel}
        className="shrink-0 rounded-full px-2 font-bold text-firoza hover:bg-firoza/10"
      >
        ×
      </button>
    </div>
  );
}
