import { useState } from "react";
import { Link } from "react-router-dom";

export default function Navbar({ language, onLanguageChange, copy }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems = [
    { label: copy.nav.services, href: "#services" },
    { label: copy.nav.howItWorks, href: "#how-it-works" },
    { label: copy.nav.providers, to: "/become-provider" },
    { label: copy.nav.faq, href: "#faq" }
  ];

  function renderNavItems(className) {
    return navItems.map((item) => {
      const linkProps = {
        className,
        onClick: () => setMenuOpen(false)
      };

      return item.to ? (
        <Link key={item.label} {...linkProps} to={item.to}>
          {item.label}
        </Link>
      ) : (
        <a key={item.label} {...linkProps} href={item.href}>
          {item.label}
        </a>
      );
    });
  }

  function toggleLanguage() {
    onLanguageChange(language === "en" ? "ur" : "en");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-lilac/15 bg-ink/75 text-cream shadow-lg shadow-ink/10 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-1.5 font-display text-2xl font-bold tracking-tight text-cream"
          aria-label={copy.brand}
          onClick={() => setMenuOpen(false)}
        >
          {copy.brand}
          <span className="mb-0.5 h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label={copy.navigationLabel}>
          {renderNavItems("text-sm font-medium text-cream/70 transition-colors hover:text-cream")}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded-full border border-lilac/25 px-3 py-2 text-xs font-semibold text-cream transition-colors hover:border-saffron/70 hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
            aria-label={copy.switchLanguage}
          >
            <span className={language === "en" ? "text-saffron" : ""}>{copy.language.english}</span>
            <span aria-hidden="true" className="mx-1.5 text-cream/60">/</span>
            <span className={language === "ur" ? "text-saffron" : ""}>{copy.language.urdu}</span>
          </button>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="rounded-full px-3 py-2 text-sm font-semibold text-cream transition-colors hover:text-saffron"
            >
              {copy.nav.login}
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-saffron px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
            >
              {copy.nav.signUp}
            </Link>
          </div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-lilac/25 text-cream transition-colors hover:border-saffron/70 lg:hidden"
            aria-label={menuOpen ? copy.closeMenu : copy.openMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {menuOpen ? (
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        className={`border-t border-lilac/15 bg-ink/95 px-5 py-5 backdrop-blur-xl lg:hidden sm:px-8 ${
          menuOpen ? "block" : "hidden"
        }`}
        aria-label={copy.navigationLabel}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-stretch gap-1">
          {renderNavItems("rounded-xl px-3 py-3 text-sm font-medium text-cream/80 transition-colors hover:bg-inkSoft hover:text-cream")}
          <div className="mt-3 flex gap-3 border-t border-lilac/15 pt-4">
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="flex-1 rounded-full border border-lilac/30 px-4 py-2.5 text-center text-sm font-semibold text-cream"
            >
              {copy.nav.login}
            </Link>
            <Link
              to="/register"
              onClick={() => setMenuOpen(false)}
              className="flex-1 rounded-full bg-saffron px-4 py-2.5 text-center text-sm font-bold text-ink"
            >
              {copy.nav.signUp}
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
