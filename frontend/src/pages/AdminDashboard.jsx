import { useCallback, useEffect, useState } from "react";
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
import { useSocket } from "../lib/socket.js";
import useAdminRealtimeRefresh from "../hooks/useAdminRealtimeRefresh.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";
import { translations } from "../lib/i18n.js";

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
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { connected } = useSocket();
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  useAdminRealtimeRefresh(reload);
  useDisconnectedPolling(reload, connected);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get("/api/admin/stats")
      .then(({ data }) => {
        if (active && data?.stats) setAnalytics(data.stats);
        else if (active) setError(text.loadError);
      })
      .catch(() => {
        if (active) setError(text.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, text.loadError]);

  const statusChartData = analytics?.bookingsByStatus?.map((item) => ({
    ...item,
    status: copy.statuses[item.status] || item.status
  }));
  const statCards = [
    { label: text.bookings, value: analytics?.total, color: "text-saffron" },
    { label: text.completed, value: analytics?.completed, color: "text-firoza" },
    { label: text.cancelled, value: analytics?.cancelled, color: "text-terracotta" },
    { label: text.revenue, value: analytics ? formatPrice(analytics.simulatedRevenue, language) : null, color: "text-lilac" }
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{text.title}</h1>
        <p className="mt-3 flex items-center gap-2 text-sm text-cream/60">
          {text.description}
          <span className={`inline-flex items-center gap-2 rounded-full border border-lilac/15 px-3 py-1 text-xs font-semibold ${connected ? "text-firoza" : "text-terracotta"}`}>
            <span className={`h-2 w-2 rounded-full ${connected ? "bg-firoza" : "bg-terracotta"}`} />
            {translations[language].realtime.live}
          </span>
        </p>
      </header>
      {error ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : null}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <article key={stat.label} className="rounded-2xl border border-lilac/15 bg-inkSoft p-5">
            <p className="text-sm font-semibold text-cream/65">{stat.label}</p>
            {loading || stat.value == null ? (
              <Skeleton className="mt-4 h-10 w-32" />
            ) : (
              <p className={`mt-4 font-display text-3xl font-extrabold ${stat.color}`}>{stat.value}</p>
            )}
          </article>
        ))}
      </section>
      {analytics ? (
        <section className="grid gap-5 xl:grid-cols-3">
          <AnalyticsChart title={text.byStatus} data={statusChartData} dataKey="status" label={text.count} />
          <AnalyticsChart title={text.byCategory} data={analytics.bookingsByCategory} dataKey="category" label={text.count} />
          <AnalyticsChart title={text.byArea} data={analytics.bookingsByArea} dataKey="area" label={text.count} />
        </section>
      ) : null}
    </div>
  );
}
