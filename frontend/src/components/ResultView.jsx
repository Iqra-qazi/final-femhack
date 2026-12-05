export default function ResultView({ result }) {
  if (!result) return null;

  return (
    <section className="result-card" aria-labelledby="result-title">
      <div className="section-heading">
        <span className="section-heading__eyebrow">Output</span>
        <h2 id="result-title">Your result</h2>
      </div>
      {/* Add task-specific formatted output here when needed. */}
      <div className="result-card__content">{result}</div>
    </section>
  );
}
