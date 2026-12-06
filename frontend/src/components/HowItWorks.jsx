import { useEffect, useRef, useState } from "react";
import { BadgeCheck, CircleCheck, ClipboardList, MapPin, Wrench } from "lucide-react";

const stepIcons = [ClipboardList, BadgeCheck, MapPin, Wrench, CircleCheck];

export default function HowItWorks({ copy }) {
  const sectionRef = useRef(null);
  const [lineDrawn, setLineDrawn] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      setLineDrawn(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLineDrawn(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative overflow-hidden bg-ink px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="pointer-events-none absolute -start-40 top-1/4 h-96 w-96 rounded-full bg-terracotta/5 blur-[100px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl sm:mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-firoza">{copy.eyebrow}</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.04em] text-cream sm:text-4xl lg:text-5xl">
            {copy.heading}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-cream/60 sm:text-base">
            {copy.description}
          </p>
        </div>

        <div className="relative mx-auto max-w-3xl">
          <div className="absolute start-[22px] top-6 bottom-6 w-0.5 overflow-hidden rounded-full bg-cream/10" aria-hidden="true">
            <span
              className={`absolute inset-0 origin-top bg-gradient-to-b from-saffron via-terracotta to-firoza transition-transform duration-[1500ms] ease-out motion-reduce:transition-none ${
                lineDrawn ? "scale-y-100" : "scale-y-0"
              }`}
            />
          </div>
          <ol className="relative space-y-3">
            {copy.steps.map((step, index) => {
              const StepIcon = stepIcons[index];

              return (
                <li key={step.title} className="relative flex items-start gap-4 sm:gap-5">
                  <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-lilac/20 bg-inkSoft text-saffron shadow-lg shadow-ink">
                    <StepIcon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 rounded-2xl border border-lilac/10 bg-inkSoft/55 px-4 py-4 sm:px-5">
                    <h3 className="text-base font-bold text-cream">{step.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-cream/55">{step.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
