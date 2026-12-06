import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useOutletContext } from "react-router-dom";
import Skeleton from "../components/Skeleton.jsx";
import api from "../lib/api.js";
import { formatPrice } from "../lib/bookingUtils.js";

const chartColor = "#B8A9FF";
const axisStyle = { fill: "#FFF6E5", fontSize: 11 };

function AnalyticsChart({ title, data, dataKey, label }) {
  return (
    <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold text-cream">{title}</h2>
      {!data?.length ? (
        <p className="mt-8 text-sm text-cream/55">—</p>
      ) : (
        <div className="mt-5 h-72 w-full" role="img" aria-label={title}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, bottom: 24, left: 0 }}>
              <CartesianGrid stroke="#B8A9FF22" vertical={false} />
              <XAxis dataKey={dataKey} tick={axisStyle} interval={0} angle={-18} textAnchor="end" height={56} />
              <YAxis allowDecimals={false} tick={axisStyle} />
              <Tooltip
                contentStyle={{ backgroundColor: "#1E1B3F", border: "1px solid #B8A9FF55", borderRadius: 12, color: "#FFF6E5" }}
                labelStyle={{ color: "#FFF6E5" }}
                formatter={(value) => [value, label]}
              />
              <Bar dataKey="count" fill={chartColor} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const { language, copy } = useOutletContext();
  const text = copy.dashboard;
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    api.get("/api/admin/overview")
      .then(({ data }) => {
        if (active) setOverview(data?.overview || null);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const totals = overview?.totals;
  const statusChartData = overview?.byStatus?.map((item) => ({
    ...item,
    status: copy.statuses[item.status] || item.status
  }));
  const stats = [
    { label: text.bookings, value: totals?.bookings, color: "text-saffron" },
    { label: text.customers, value: totals?.customers, color: "text-lilac" },
    { label: text.providers, value: totals?.verifiedProviders, color: "text-firoza" },
    { label: text.revenue, value: totals ? formatPrice(totals.simulatedRevenue, language) : null, color: "text-terracotta" }
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{text.title}</h1>
        <p className="mt-3 text-sm text-cream/60">{text.description}</p>
      </header>
      {error ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{text.loadError}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : null}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5">
            <p className="text-sm font-semibold text-cream/65">{stat.label}</p>
            {stat.value == null ? (
              <Skeleton className="mt-4 h-10 w-32" />
            ) : (
              <p className={`mt-4 font-display text-3xl font-extrabold ${stat.color}`}>{stat.value}</p>
            )}
          </article>
        ))}
      </section>
      {totals ? (
        <section className="grid gap-5 xl:grid-cols-3">
          <AnalyticsChart title={text.byStatus} data={statusChartData} dataKey="status" label={text.count} />
          <AnalyticsChart title={text.byCategory} data={overview.byCategory} dataKey="category" label={text.count} />
          <AnalyticsChart title={text.byArea} data={overview.byArea} dataKey="area" label={text.count} />
        </section>
      ) : null}
    </div>
  );
}
