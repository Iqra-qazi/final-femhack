import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";

const demoMetrics = [
  { key: "bookings", value: 1284, suffix: "+" },
  { key: "providers", value: 320, suffix: "+" },
  { key: "cities", value: 12, suffix: "" },
  { key: "rating", value: 4.8, suffix: "/5" }
];

function AnimatedCounter({ value, suffix, locale }) {
  const counterRef = useRef(null);
  const [count, setCount] = useState(0);
  const isDecimal = !Number.isInteger(value);

  useEffect(() => {
    const counter = counterRef.current;
    if (!counter) return undefined;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frameId;
    let observer;

    function finishImmediately() {
      if (frameId) window.cancelAnimationFrame(frameId);
      setCount(value);
    }

    function countUp() {
      const startTime = performance.now();
      const duration = 1400;

      function update(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        setCount(value * easedProgress);

        if (progress < 1) {
          frameId = window.requestAnimationFrame(update);
        }
      }

      frameId = window.requestAnimationFrame(update);
    }

    if (motionPreference.matches || !("IntersectionObserver" in window)) {
      finishImmediately();
      return undefined;
    }

    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          countUp();
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.5 }
    );
    const handleMotionChange = (event) => {
      if (event.matches) finishImmediately();
    };

    motionPreference.addEventListener("change", handleMotionChange);
    observer.observe(counter);

    return () => {
      observer.disconnect();
      motionPreference.removeEventListener("change", handleMotionChange);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [value]);

  const formattedCount = new Intl.NumberFormat(locale, {
    maximumFractionDigits: isDecimal ? 1 : 0,
    minimumFractionDigits: isDecimal ? 1 : 0
  }).format(count);

  return (
    <span ref={counterRef} className="font-display text-4xl font-bold tracking-tight text-cream sm:text-5xl">
      {formattedCount}
      {suffix}
    </span>
  );
}

export default function Stats({ copy, language }) {
  const locale = language === "ur" ? "ur-PK" : "en-PK";

  return (
    <section id="stats" className="bg-ink px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col gap-5 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-lilac">{copy.eyebrow}</p>
            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.04em] text-cream sm:text-4xl lg:text-5xl">
              {copy.heading}
            </h2>
          </div>
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-lilac/25 bg-inkSoft px-4 py-2 text-xs font-semibold text-lilac">
            <span className="h-1.5 w-1.5 rounded-full bg-lilac" aria-hidden="true" />
            {copy.demoNotice}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {demoMetrics.map(({ key, value, suffix }, index) => (
            <Reveal key={key} delay={index * 100}>
              <article className="flex min-h-40 flex-col justify-between rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:min-h-48 sm:p-7">
                <span className="text-sm font-medium text-cream/55">{copy.labels[key]}</span>
                <AnimatedCounter value={value} suffix={suffix} locale={locale} />
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
