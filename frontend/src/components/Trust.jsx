import { BadgeCheck, BellRing, WalletCards } from "lucide-react";
import Reveal from "./Reveal.jsx";

const features = [
  {
    key: "verified",
    Icon: BadgeCheck,
    color: "text-firoza",
    background: "bg-firoza/10"
  },
  {
    key: "updates",
    Icon: BellRing,
    color: "text-terracotta",
    background: "bg-terracotta/10"
  },
  {
    key: "wallet",
    Icon: WalletCards,
    color: "text-saffron",
    background: "bg-saffron/15"
  }
];

export default function Trust({ copy }) {
  return (
    <section id="trust" className="bg-cream px-5 py-20 text-ink sm:px-8 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl sm:mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink">{copy.eyebrow}</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.04em] sm:text-4xl lg:text-5xl">
            {copy.heading}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-ink/65 sm:text-base">
            {copy.description}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {features.map(({ key, Icon, color, background }, index) => {
            const feature = copy.features[key];

            return (
              <Reveal key={key} delay={index * 110} className="h-full">
                <article className="h-full rounded-3xl border border-ink/10 bg-white/60 p-6 shadow-sm sm:p-8">
                  <span className={`mb-7 grid h-14 w-14 place-items-center rounded-2xl ${background}`}>
                    <Icon className={`h-6 w-6 ${color}`} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="text-xl font-bold">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-ink/65">{feature.description}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
