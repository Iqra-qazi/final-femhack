import { Sparkles } from "lucide-react";

export default function ServicesMarquee({ copy }) {
  function renderServices(isDuplicate = false) {
    return (
      <div
        className="flex shrink-0 items-center gap-8 px-4"
        aria-hidden={isDuplicate ? "true" : undefined}
      >
        {copy.items.map((service, index) => (
          <span key={`${service}-${index}`} className="inline-flex items-center gap-8">
            <span className="whitespace-nowrap text-sm font-semibold text-cream/75 sm:text-base">
              {service}
            </span>
            <Sparkles className="h-4 w-4 shrink-0 text-saffron/80" aria-hidden="true" />
          </span>
        ))}
      </div>
    );
  }

  return (
    <section
      className="border-y border-lilac/10 bg-inkSoft/35 py-5"
      aria-label={copy.label}
    >
      <div className="group overflow-hidden">
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {renderServices()}
          {renderServices(true)}
        </div>
      </div>
    </section>
  );
}
