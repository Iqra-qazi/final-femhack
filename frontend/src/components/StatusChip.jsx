const statusClasses = {
  Requested: "border-saffron/35 bg-saffron/10 text-saffron",
  Accepted: "border-lilac/35 bg-lilac/10 text-lilac",
  "On the way": "border-lilac/35 bg-lilac/10 text-lilac",
  "In Progress": "border-saffron/35 bg-saffron/10 text-saffron",
  Completed: "border-firoza/35 bg-firoza/10 text-firoza",
  Cancelled: "border-terracotta/35 bg-terracotta/10 text-terracotta"
};

export default function StatusChip({ status, label }) {
  const style = statusClasses[status] || "border-cream/20 bg-cream/5 text-cream/75";

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${style}`}>
      {label || status}
    </span>
  );
}
