export default function EmptyState({ title, description, action, className = "" }) {
  return (
    <section className={`rounded-3xl border border-dashed border-lilac/25 bg-inkSoft/70 px-6 py-10 text-center ${className}`}>
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-saffron/25 bg-saffron/10 text-xl text-saffron" aria-hidden="true">
        ✦
      </div>
      <h2 className="mt-4 font-display text-xl font-bold text-cream">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-cream/70">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}
