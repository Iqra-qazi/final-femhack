export default function Loader({ label = "Working..." }) {
  return (
    <span className="loader" role="status" aria-live="polite">
      <span className="loader__spinner" aria-hidden="true" />
      {label}
    </span>
  );
}
