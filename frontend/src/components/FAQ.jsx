import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function FAQ({ copy }) {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <section id="faq" className="bg-ink px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 max-w-2xl sm:mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.eyebrow}</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.04em] text-cream sm:text-4xl lg:text-5xl">
            {copy.heading}
          </h2>
          <p className="mt-4 text-sm leading-7 text-cream/60 sm:text-base">{copy.description}</p>
        </div>

        <div className="divide-y divide-lilac/15 border-y border-lilac/15">
          {copy.questions.map((item, index) => {
            const isOpen = openIndex === index;
            const questionId = `faq-question-${index}`;
            const answerId = `faq-answer-${index}`;

            return (
              <div key={item.question}>
                <h3>
                  <button
                    id={questionId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-5 py-5 text-start text-base font-semibold text-cream transition-colors hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-saffron sm:py-6 sm:text-lg"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-saffron transition-transform duration-300 motion-reduce:transition-none ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={answerId}
                  role="region"
                  aria-labelledby={questionId}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="max-w-3xl pb-5 text-sm leading-7 text-cream/60 sm:pb-6 sm:text-base">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
