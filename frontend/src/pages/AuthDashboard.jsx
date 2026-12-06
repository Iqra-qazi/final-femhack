import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useAuthLanguage from "../hooks/useAuthLanguage.js";
import api from "../lib/api.js";
import { translations } from "../lib/i18n.js";

function getErrorMessage(error, fallback) {
  const responseMessage = error?.response?.data?.message;
  if (typeof responseMessage === "string" && responseMessage.trim()) {
    return responseMessage;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function formatSchedule(value, language) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "—";
  }
  return date.toLocaleString(language === "ur" ? "ur-PK" : "en-PK", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

export default function AuthDashboard() {
  const { user, role, logout } = useAuth();
  const { language, setLanguage, direction, copy } = useAuthLanguage();
  const navigate = useNavigate();
  const providerCopy = copy.providerDashboard;
  const [dashboard, setDashboard] = useState({ profile: null, bookings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [profileResponse, bookingResponse] = await Promise.all([
          api.get("/api/providers/me").catch((requestError) => {
            if (requestError.response?.status === 404) {
              return null;
            }
            throw requestError;
          }),
          api.get("/api/bookings/mine?page=1&limit=10")
        ]);
        const profile = profileResponse?.data?.profile ?? null;
        if (profileResponse && !profile) {
          throw new Error("Provider profile response did not include a profile.");
        }

        const bookings = bookingResponse?.data?.items;
        if (!Array.isArray(bookings)) {
          throw new Error("Provider bookings response did not include an items array.");
        }

        if (active) {
          setDashboard({ profile, bookings });
        }
      } catch (requestError) {
        if (active) {
          setError(getErrorMessage(requestError, providerCopy.loadError));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [providerCopy.loadError, reloadKey]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const bookingStatuses = translations[language]?.customer?.statuses || {};
  const verificationStatuses = providerCopy.verificationStatuses || {};

  return (
    <AuthLayout
      language={language}
      onLanguageChange={setLanguage}
      direction={direction}
      copy={copy}
    >
      <div className="space-y-6">
        <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 shadow-2xl shadow-black/20 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-firoza">
            {copy.dashboard.roleLabel}: {role || "Provider"}
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-cream">
            {providerCopy.title}
          </h1>
          <p className="mt-3 text-sm text-cream/75">
            {copy.dashboard.welcome}, {user?.name || user?.email || "Provider"}
          </p>
          <p className="mt-2 text-sm leading-6 text-cream/65">{providerCopy.subtitle}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 min-h-12 rounded-full bg-saffron px-6 text-sm font-bold text-ink transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
          >
            {copy.dashboard.logout}
          </button>
        </section>

        {error ? (
          <section
            className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm text-cream"
            role="alert"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-3 font-bold text-saffron underline decoration-saffron/50 underline-offset-4"
            >
              {providerCopy.retry}
            </button>
          </section>
        ) : null}

        {loading ? (
          <section className="space-y-3" aria-busy="true" aria-label={providerCopy.loading}>
            <p className="text-sm text-cream/70">{providerCopy.loading}</p>
            <Skeleton className="h-32" />
            <Skeleton className="h-24" />
          </section>
        ) : error ? null : (
          <>
            {dashboard.profile ? (
              <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-cream">
                    {providerCopy.profileTitle}
                  </h2>
                  <StatusChip
                    status={dashboard.profile.verificationStatus}
                    label={verificationStatuses[dashboard.profile.verificationStatus] || dashboard.profile.verificationStatus}
                  />
                </div>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold text-cream/55">{providerCopy.category}</dt>
                    <dd className="mt-1 text-sm font-semibold text-cream">
                      {dashboard.profile.category || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-cream/55">{providerCopy.area}</dt>
                    <dd className="mt-1 text-sm font-semibold text-cream">
                      {dashboard.profile.area || "—"}
                    </dd>
                  </div>
                </dl>
                {dashboard.profile.rejectionReason ? (
                  <p className="mt-4 rounded-xl border border-terracotta/25 bg-terracotta/10 p-4 text-sm leading-6 text-cream/80">
                    <span className="font-bold">{providerCopy.rejectionReason}: </span>
                    {dashboard.profile.rejectionReason}
                  </p>
                ) : null}
              </section>
            ) : (
              <EmptyState
                title={providerCopy.noProfileTitle}
                description={providerCopy.noProfileDescription}
                action={(
                  <Link
                    to="/become-provider"
                    className="inline-flex rounded-full bg-saffron px-5 py-3 text-sm font-bold text-ink hover:bg-cream"
                  >
                    {providerCopy.becomeProvider}
                  </Link>
                )}
              />
            )}

            <section>
              <h2 className="mb-4 font-display text-2xl font-bold text-cream">
                {providerCopy.jobsTitle}
              </h2>
              {dashboard.bookings.length === 0 ? (
                <EmptyState
                  title={providerCopy.noBookingsTitle}
                  description={providerCopy.noBookingsDescription}
                />
              ) : (
                <div className="space-y-3">
                  {dashboard.bookings.map((booking, index) => (
                    <article
                      key={booking._id || booking.trackingNumber || index}
                      className="rounded-2xl border border-lilac/15 bg-inkSoft p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold tracking-wide text-saffron">
                            {booking.trackingNumber || "—"}
                          </p>
                          <h3 className="mt-2 font-display text-lg font-bold text-cream">
                            {booking.service?.name || providerCopy.unknownService}
                          </h3>
                        </div>
                        <StatusChip
                          status={booking.status}
                          label={bookingStatuses[booking.status] || booking.status || "—"}
                        />
                      </div>
                      <p className="mt-4 text-sm text-cream/65">
                        {providerCopy.schedule}: {formatSchedule(booking.scheduledAt, language)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
