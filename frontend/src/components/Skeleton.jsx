export default function Skeleton({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-cream/10 motion-reduce:animate-none ${className}`}
    />
  );
}
