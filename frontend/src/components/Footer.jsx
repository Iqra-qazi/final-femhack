import { Link } from "react-router-dom";

export default function Footer({ language, onLanguageChange, copy }) {
  const footerCopy = copy.footer;
  const links = [
    { label: footerCopy.links.home, href: "#top" },
    { label: footerCopy.links.services, href: "#services" },
    { label: footerCopy.links.howItWorks, href: "#how-it-works" },
    { label: footerCopy.links.providers, to: "/become-provider" },
    { label: footerCopy.links.faq, href: "#faq" }
  ];

  return (
    <footer className="border-t border-lilac/15 bg-ink px-5 pb-6 pt-10 text-cream sm:px-8 sm:pt-12">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-8 pb-9 lg:flex-row lg:items-center lg:justify-between">
          <Link
            to="/"
            className="inline-flex w-fit items-center gap-1.5 font-display text-2xl font-bold tracking-tight"
            aria-label={copy.brand}
          >
            {copy.brand}
            <span className="mb-0.5 h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
          </Link>

          <nav aria-label={copy.navigationLabel}>
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {links.map((link) => (
                <li key={link.label}>
                  {link.to ? (
                    <Link to={link.to} className="text-sm text-cream/60 transition-colors hover:text-cream">
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className="text-sm text-cream/60 transition-colors hover:text-cream">
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            onClick={() => onLanguageChange(language === "en" ? "ur" : "en")}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-lilac/25 px-3 py-2 text-xs font-semibold transition-colors hover:border-saffron/70 hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
            aria-label={copy.switchLanguage}
          >
            <span className={language === "en" ? "text-saffron" : ""}>{copy.language.english}</span>
            <span aria-hidden="true" className="text-cream/60">/</span>
            <span className={language === "ur" ? "text-saffron" : ""}>{copy.language.urdu}</span>
          </button>
        </div>

        <div className="border-t border-lilac/10 pt-5 text-center text-xs text-cream/60">
          {footerCopy.madeFor}
        </div>
      </div>
    </footer>
  );
}
