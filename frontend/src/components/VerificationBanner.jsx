import { Link } from "react-router-dom";
import StatusChip from "./StatusChip.jsx";

const bannerStyles = {
  pending: "border-lilac/35 bg-lilac/10",
  verified: "border-firoza/35 bg-firoza/10",
  rejected: "border-terracotta/35 bg-terracotta/10"
};

export default function VerificationBanner({ profile, copy }) {
  if (!profile) {
    return (
      <section className="rounded-2xl border border-lilac/25 bg-inkSoft p-5">
        <h2 className="font-display text-lg font-bold text-cream">{copy.verification.apply}</h2>
        <p className="mt-2 text-sm leading-6 text-cream/70">{copy.application.description}</p>
        <Link to="/become-provider" className="mt-4 inline-flex rounded-full bg-saffron px-4 py-2 text-sm font-bold text-ink">
          {copy.verification.apply}
        </Link>
      </section>
    );
  }

  const status = profile.verificationStatus;
  const label = copy.verification[status] || status;
  const hint = status === "verified"
    ? copy.verification.verifiedHint
    : status === "rejected"
      ? copy.verification.rejectedHint
      : copy.verification.pendingHint;

  return (
    <section className={`rounded-2xl border p-5 ${bannerStyles[status] || "border-lilac/25 bg-inkSoft"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-cream">{label}</h2>
        <StatusChip status={status} label={label} />
      </div>
      <p className="mt-2 text-sm leading-6 text-cream/75">{hint}</p>
      {status === "rejected" && profile.rejectionReason ? (
        <p className="mt-3 text-sm text-terracotta">
          <strong>{copy.verification.rejectionReason}: </strong>{profile.rejectionReason}
        </p>
      ) : null}
      {status === "rejected" ? (
        <Link to="/become-provider" className="mt-4 inline-flex rounded-full border border-terracotta/50 px-4 py-2 text-sm font-bold text-terracotta hover:bg-terracotta/10">
          {copy.verification.reapply}
        </Link>
      ) : null}
    </section>
  );
}
