import { ArrowRight, BadgeCheck, BellRing, FileText } from "lucide-react";
import { Link } from "react-router-dom";

const stepIcons = [FileText, BadgeCheck, BellRing];

export default function ProviderCTA({ copy }) {
  return (
    <section className="bg-ink px-5 py-16 sm:px-8 sm:py-20">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-saffron to-terracotta p-6 text-ink shadow-2xl shadow-terracotta/10 sm:p-10 lg:p-12">
        <div className="pointer-events-none absolute -end-24 -top-32 h-80 w-80 rounded-full border-[40px] border-cream/10" aria-hidden="true" />
        <div className="relative">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink">{copy.eyebrow}</p>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl lg:text-5xl">
                {copy.headline}
              </h2>
            </div>
            <Link
              to="/become-provider"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 self-start rounded-full bg-ink px-6 text-sm font-bold text-cream transition-all hover:-translate-y-0.5 hover:bg-inkSoft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream lg:self-auto"
            >
              {copy.button}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <ol className="mt-9 grid grid-cols-1 gap-4 border-t border-ink/15 pt-6 sm:grid-cols-3 sm:gap-6">
            {copy.steps.map((step, index) => {
              const StepIcon = stepIcons[index];

              return (
                <li key={step} className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-ink/15 bg-cream/20">
                    <StepIcon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold">{step}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
