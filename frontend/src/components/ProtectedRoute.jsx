import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { translations } from "../lib/i18n.js";

function getCopy() {
  return translations[document.documentElement.lang === "ur" ? "ur" : "en"].auth;
}

function NotAllowed() {
  const copy = getCopy().notAllowed;
  return (
    <main className="grid min-h-screen place-items-center bg-ink px-5 py-12 text-cream">
      <section className="w-full max-w-lg rounded-3xl border border-lilac/20 bg-inkSoft p-8 text-center shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.eyebrow}</p>
        <h1 className="mt-4 font-display text-3xl font-bold">{copy.title}</h1>
        <p className="mt-4 text-sm leading-7 text-cream/75">{copy.description}</p>
        <Link
          to="/"
          className="mt-7 inline-flex rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
        >
          {copy.backHome}
        </Link>
      </section>
    </main>
  );
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, role, loading, sessionError } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="p-8 text-cream">{getCopy().loading}</p>;
  }
  if (sessionError) {
    const copy = getCopy();
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-5 py-12 text-cream">
        <section className="w-full max-w-lg rounded-3xl border border-terracotta/40 bg-inkSoft p-8 text-center">
          <p role="alert" className="text-sm leading-7">{copy.errors.network}</p>
          <Link
            to="/login"
            className="mt-6 inline-flex rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink"
          >
            {copy.login.submit}
          </Link>
        </section>
      </main>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return <NotAllowed />;
  }

  return children;
}

export function RoleRedirect() {
  const { user, role, loading, sessionError } = useAuth();

  if (loading) {
    return <p className="p-8 text-cream">{getCopy().loading}</p>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (sessionError) {
    return <Navigate to="/login" replace />;
  }

  const destinations = {
    Customer: "/customer",
    Provider: "/provider",
    Admin: "/admin"
  };
  const destination = destinations[role];
  if (!destination) {
    return <NotAllowed />;
  }
  return <Navigate to={destination} replace />;
}
