import { Fragment } from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function BookingTracker({ copy }) {
  const [activeStep, setActiveStep] = useState(0);
  const statuses = Array.isArray(copy?.statuses) ? copy.statuses : [];
  const statusCount = statuses.length;

  useEffect(() => {
    if (statusCount < 2) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setActiveStep((currentStep) => (currentStep + 1) % statusCount);
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [statusCount]);

  return (
    <section
      className="relative mx-auto w-full max-w-[410px] animate-float motion-reduce:animate-none"
      aria-label={copy.accessibleLabel}
    >
      <div className="absolute -inset-5 rounded-[3rem] bg-gradient-to-br from-lilac/15 via-transparent to-terracotta/10 blur-2xl" aria-hidden="true" />
      <div className="relative rounded-[2.25rem] border border-lilac/25 bg-inkSoft/90 p-5 shadow-[0_35px_100px_rgba(0,0,0,0.38)] backdrop-blur-xl sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-saffron/15 text-saffron">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="m3.5 10 8.5-7 8.5 7v9.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V10Z" strokeLinejoin="round" />
                <path d="M9 20.5v-6h6v6" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-bold text-cream">{copy.title}</p>
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-firoza">
                <span className="h-1.5 w-1.5 rounded-full bg-firoza" aria-hidden="true" />
                {copy.live}
              </span>
            </div>
          </div>
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-cream/20" />
            <span className="h-1.5 w-1.5 rounded-full bg-cream/20" />
            <span className="h-1.5 w-1.5 rounded-full bg-cream/20" />
          </span>
        </div>

        <div className="rounded-2xl border border-lilac/10 bg-ink/45 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cream/60">{copy.trackingNumber}</p>
          <p className="mt-1 font-display text-lg font-bold tracking-wide text-cream">{copy.number}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-lilac/10 pt-4">
            <span className="text-sm font-semibold text-cream/85">{copy.service}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-firoza/15 px-2.5 py-1 text-[10px] font-bold text-firoza">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                <path d="m3 8 3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {copy.verifiedProvider}
            </span>
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-3 text-xs font-semibold text-cream/55">{copy.status}</p>
          <ol className="space-y-1">
            {statuses.map((status, index) => {
              const isActive = index === activeStep;
              const isComplete = index < activeStep;
              const isFinal = index === statusCount - 1;

              return (
                <li
                  key={status}
                  className="relative flex min-h-12 items-center gap-3"
                  aria-current={isActive ? "step" : undefined}
                >
                  {index < statusCount - 1 && (
                    <span
                      className={`absolute start-[13px] top-8 h-5 w-px ${
                        isComplete ? "bg-firoza/70" : "bg-cream/10"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
                      isComplete || (isActive && isFinal)
                        ? "border-firoza bg-firoza text-ink"
                        : isActive
                          ? "animate-pulse-ring border-saffron bg-saffron text-ink motion-reduce:animate-none"
                          : "border-cream/15 bg-inkSoft text-cream/65"
                    }`}
                    aria-hidden="true"
                  >
                    {isComplete || (isActive && isFinal) ? (
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <path d="m3 8 3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span
                    className={`text-sm transition-colors ${
                      isActive
                        ? "font-bold text-saffron"
                        : isComplete
                          ? "font-medium text-firoza"
                          : "font-medium text-cream/65"
                    }`}
                  >
                    {status}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default function Hero({ copy }) {
  const headline = Array.isArray(copy?.headline) ? copy.headline : [];

  return (
    <section className="relative isolate overflow-hidden bg-ink">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -start-40 -top-32 h-[28rem] w-[28rem] animate-gradient-shift rounded-full bg-gradient-to-br from-lilac/20 via-lilac/5 to-transparent bg-[length:200%_200%] blur-[90px] motion-reduce:animate-none" />
        <div className="absolute -end-40 top-1/4 h-[26rem] w-[26rem] animate-gradient-shift rounded-full bg-gradient-to-bl from-terracotta/20 via-terracotta/5 to-transparent bg-[length:200%_200%] blur-[100px] motion-reduce:animate-none" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100vh-76px)] max-w-7xl grid-cols-1 items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-lilac/20 bg-inkSoft/65 px-4 py-2 text-xs font-semibold tracking-wide text-cream/75 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-saffron shadow-[0_0_16px_rgba(249,168,38,0.7)]" aria-hidden="true" />
            {copy.eyebrow}
          </p>

          <h1 className="mt-7 max-w-[13ch] text-5xl font-extrabold leading-[1.08] tracking-[-0.055em] text-cream sm:text-6xl xl:text-7xl">
            {headline.map((word, index) => (
              <Fragment key={`${word}-${index}`}>
                <span
                  className="inline-block animate-fade-up opacity-0 motion-reduce:animate-none motion-reduce:opacity-100"
                  style={{ animationDelay: `${index * 130}ms` }}
                >
                  {word}
                </span>
                {index < headline.length - 1 ? " " : null}
              </Fragment>
            ))}
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-cream/65 sm:text-lg sm:leading-8">
            {copy.description}
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/login"
              className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-saffron px-7 text-sm font-bold text-ink shadow-lg shadow-saffron/15 transition-all hover:-translate-y-0.5 hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
            >
              {copy.bookService}
              <svg viewBox="0 0 20 20" className="h-4 w-4 rtl:rotate-180" fill="none" aria-hidden="true">
                <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <Link
              to="/become-provider"
              className="inline-flex min-h-14 items-center justify-center rounded-full border border-lilac/35 bg-ink/30 px-7 text-sm font-semibold text-cream transition-all hover:border-saffron/65 hover:bg-inkSoft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
            >
              {copy.becomeProvider}
            </Link>
          </div>
        </div>

        <div className="relative flex items-center justify-center py-4 lg:py-0">
          <div className="absolute h-72 w-72 rounded-full bg-lilac/10 blur-[80px]" aria-hidden="true" />
          <BookingTracker copy={copy.tracker} />
        </div>
      </div>
    </section>
  );
}
