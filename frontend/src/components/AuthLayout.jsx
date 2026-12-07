import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function LanguageToggle({ language, onLanguageChange, copy }) {
  return (
    <button
      type="button"
      onClick={() => onLanguageChange(language === "en" ? "ur" : "en")}
      className="rounded-full border border-lilac/30 px-3 py-2 text-xs font-semibold text-cream transition-colors hover:border-saffron hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
      aria-label={copy.switchLanguage}
    >
      <span className={language === "en" ? "text-saffron" : ""}>EN</span>
      <span aria-hidden="true" className="mx-1.5 text-cream/60">/</span>
      <span className={language === "ur" ? "text-saffron" : ""}>اردو</span>
    </button>
  );
}

function BrandMark({ brand }) {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 font-display text-2xl font-bold tracking-tight text-cream"
      aria-label={brand}
    >
      {brand}
      <span className="mb-0.5 h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
    </Link>
  );
}

export default function AuthLayout({ children, language, onLanguageChange, direction, copy }) {
  const [taglineIndex, setTaglineIndex] = useState(0);
  const taglines = Array.isArray(copy?.taglines) ? copy.taglines : [];
  const taglineCount = taglines?.length ?? 0;
  const tagline = taglineCount > 0 ? taglines[taglineIndex % taglineCount] ?? "" : "";

  useEffect(() => {
    if (taglineCount < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setTaglineIndex((index) => (index + 1) % taglineCount);
    }, 3600);

    return () => window.clearInterval(intervalId);
  }, [taglineCount]);

  return (
    <main lang={language} dir={direction} className="min-h-screen bg-ink text-cream">
      <div className="mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 lg:grid-cols-2">
        <aside className="relative hidden min-h-screen overflow-hidden bg-gradient-to-br from-inkSoft via-ink to-inkSoft bg-[length:200%_200%] p-10 text-cream animate-gradient-shift lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="pointer-events-none absolute -left-20 top-1/4 h-72 w-72 rounded-full bg-lilac/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 bottom-1/4 h-64 w-64 rounded-full bg-terracotta/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute right-[18%] top-[18%] h-24 w-24 animate-float rounded-[2rem] border border-lilac/20 bg-lilac/5" aria-hidden="true" />
          <div className="pointer-events-none absolute bottom-[18%] left-[15%] h-16 w-16 animate-float rounded-full border border-saffron/25 bg-saffron/5 [animation-delay:1.2s]" aria-hidden="true" />

          <div className="relative z-10">
            <BrandMark brand={copy.brand} />
          </div>

          <div className="relative z-10 max-w-xl">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.22em] text-saffron">
              {copy.panelEyebrow}
            </p>
            <h1 className="font-display text-5xl font-extrabold leading-[1.08] tracking-[-0.05em] xl:text-6xl">
              {copy.panelTitle}
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-cream/75">
              {copy.panelDescription}
            </p>
            <p className="mt-8 min-h-8 font-display text-lg font-bold text-lilac" aria-hidden="true">
              {tagline}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {[copy.chips.verified, copy.chips.live, copy.chips.safe].map((chip, index) => (
                <span
                  key={chip}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold ${
                    index === 0
                      ? "border-firoza/35 bg-firoza/10 text-cream"
                      : index === 1
                        ? "border-saffron/35 bg-saffron/10 text-cream"
                        : "border-lilac/35 bg-lilac/10 text-cream"
                  }`}
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs text-cream/65">{copy.footerNote}</p>
        </aside>

        <section className="flex min-h-screen flex-col px-4 py-5 sm:px-8 lg:px-12 xl:px-16">
          <header className="flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <BrandMark brand={copy.brand} />
            </div>
            <LanguageToggle
              language={language}
              onLanguageChange={onLanguageChange}
              copy={copy}
            />
          </header>
          <div className="grid flex-1 place-items-center py-8 lg:py-12">
            <div className="w-full max-w-md animate-fade-up motion-reduce:animate-none">
              {children}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
