import { ArrowRight, GraduationCap, HeartPulse, House, ReceiptText } from "lucide-react";
import Reveal from "./Reveal.jsx";

const categories = [
  {
    key: "home",
    Icon: House,
    iconColor: "text-saffron",
    iconBackground: "bg-saffron/10",
    hoverGlow: "hover:border-saffron/45 hover:shadow-[0_0_36px_rgba(249,168,38,0.1)]"
  },
  {
    key: "health",
    Icon: HeartPulse,
    iconColor: "text-terracotta",
    iconBackground: "bg-terracotta/10",
    hoverGlow: "hover:border-terracotta/45 hover:shadow-[0_0_36px_rgba(228,87,46,0.12)]"
  },
  {
    key: "bills",
    Icon: ReceiptText,
    iconColor: "text-firoza",
    iconBackground: "bg-firoza/10",
    hoverGlow: "hover:border-firoza/45 hover:shadow-[0_0_36px_rgba(31,181,168,0.12)]"
  },
  {
    key: "tutoring",
    Icon: GraduationCap,
    iconColor: "text-lilac",
    iconBackground: "bg-lilac/10",
    hoverGlow: "hover:border-lilac/50 hover:shadow-[0_0_36px_rgba(184,169,255,0.12)]"
  }
];

export default function Services({ copy }) {
  return (
    <section id="services" className="relative overflow-hidden bg-ink px-5 py-20 sm:px-8 sm:py-28">
      <div className="pointer-events-none absolute -end-40 top-0 h-96 w-96 rounded-full bg-lilac/5 blur-[100px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl sm:mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.eyebrow}</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.04em] text-cream sm:text-4xl lg:text-5xl">
            {copy.heading}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-cream/60 sm:text-base">
            {copy.description}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(({ key, Icon, iconColor, iconBackground, hoverGlow }, index) => {
            const category = copy.categories[key];

            return (
              <Reveal key={key} delay={index * 110} className="h-full">
                <article
                  className={`group flex h-full min-h-[250px] flex-col rounded-3xl border border-lilac/12 bg-inkSoft p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl sm:p-7 ${hoverGlow}`}
                >
                  <div className={`mb-7 grid h-14 w-14 place-items-center rounded-2xl ${iconBackground}`}>
                    <Icon className={`h-6 w-6 ${iconColor}`} strokeWidth={1.8} aria-hidden="true" />
                  </div>
                  <div className="flex flex-1 items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-cream">{category.title}</h3>
                      <p className="mt-2 whitespace-nowrap text-sm leading-6 text-cream/55">{category.description}</p>
                    </div>
                    <ArrowRight
                      className="mt-1 h-5 w-5 shrink-0 -translate-x-1 text-cream/50 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
