import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import useAuthLanguage from "../hooks/useAuthLanguage.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";
import api from "../lib/api.js";
import { useSocket } from "../lib/socket.js";
import { formatPrice } from "../lib/bookingUtils.js";
import ConnectionStatus from "./ConnectionStatus.jsx";
import NotificationBell from "./NotificationBell.jsx";
import { translations } from "../lib/i18n.js";

function navClassName({ isActive }) {
  return `rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron ${
    isActive
      ? "bg-saffron text-ink"
      : "text-cream/75 hover:bg-inkSoft hover:text-cream"
  }`;
}

export default function CustomerLayout() {
  const { logout, user } = useAuth();
  const { language, setLanguage, direction } = useAuthLanguage();
  const copy = translations[language].customer;
  const languageCopy = translations[language].language;
  const navigate = useNavigate();
  const { socket, connected } = useSocket();
  const [balance, setBalance] = useState(user?.walletBalance ?? null);
  const [balanceUnavailable, setBalanceUnavailable] = useState(false);
  const refreshBalance = useCallback(async () => {
    try {
      const { data } = await api.get("/api/wallet");
      setBalance(data.balance);
      setBalanceUnavailable(false);
    } catch {
      setBalanceUnavailable(true);
    }
  }, []);

  useEffect(() => {
    refreshBalance().catch(() => {});
  }, [refreshBalance]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleWalletUpdate = (update) => {
      if (Number.isSafeInteger(update?.balance)) setBalance(update.balance);
    };
    socket.on("wallet:update", handleWalletUpdate);
    return () => socket.off("wallet:update", handleWalletUpdate);
  }, [socket]);

  useDisconnectedPolling(refreshBalance, connected);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div lang={language} dir={direction} className="min-h-screen bg-ink text-cream">
      <header className="sticky top-0 z-40 border-b border-lilac/15 bg-ink/90 shadow-lg shadow-black/10 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
          <Link
            to="/customer"
            className="inline-flex shrink-0 items-center gap-1.5 font-display text-2xl font-bold tracking-tight text-cream"
            aria-label={translations[language].brand}
          >
            {translations[language].brand}
            <span className="mb-0.5 h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
          </Link>

          <nav
            aria-label={copy.navigationLabel}
            className="order-3 flex w-full flex-wrap items-center gap-1 lg:order-2 lg:ms-auto lg:w-auto lg:gap-2"
          >
            <NavLink end to="/customer" className={navClassName}>{copy.nav.dashboard}</NavLink>
            <NavLink to="/customer/new" className={navClassName}>{copy.nav.newBooking}</NavLink>
            <NavLink to="/customer/bookings" className={navClassName}>{copy.nav.bookings}</NavLink>
            <NavLink to="/customer/wallet" className={navClassName}>{copy.nav.wallet}</NavLink>
          </nav>

          <div className="order-2 ms-auto flex shrink-0 items-center gap-2 lg:order-3 lg:ms-0">
            {balance != null ? <span className="hidden text-xs font-bold text-firoza sm:inline">{formatPrice(balance, language)}</span> : balanceUnavailable ? <span className="hidden text-xs text-terracotta sm:inline">{translations[language].realtime.balanceUnavailable}</span> : null}
            <ConnectionStatus language={language} />
            <NotificationBell language={language} />
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "ur" : "en")}
              className="rounded-full border border-lilac/25 px-3 py-2 text-xs font-bold text-cream transition hover:border-saffron hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
              aria-label={copy.switchLanguage}
            >
              <span className={language === "en" ? "text-saffron" : ""}>{languageCopy.english}</span>
              <span aria-hidden="true" className="mx-1 text-cream/50">/</span>
              <span className={language === "ur" ? "text-saffron" : ""}>{languageCopy.urdu}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-terracotta/40 px-4 py-2 text-sm font-semibold text-cream transition hover:bg-terracotta/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
            >
              {copy.nav.logout}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Outlet context={{ language, copy }} />
      </main>
    </div>
  );
}
