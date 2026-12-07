import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import api from "../lib/api.js";
import { BOOKING_STATUSES, formatPrice } from "../lib/bookingUtils.js";
import { useSocket } from "../lib/socket.js";
import useAdminRealtimeRefresh from "../hooks/useAdminRealtimeRefresh.js";
import useDisconnectedPolling from "../hooks/useDisconnectedPolling.js";

export default function AdminBookings() {
  const { language, copy } = useOutletContext();
  const text = copy.bookings;
  const [rows, setRows] = useState([]);
  const [overview, setOverview] = useState(null);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { connected } = useSocket();
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  useAdminRealtimeRefresh(reload);
  useDisconnectedPolling(reload, connected);

  useEffect(() => {
    api.get("/api/admin/overview")
      .then(({ data }) => setOverview(data?.overview || null))
      .catch(() => setOverview(null));
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (status) params.set("status", status);
    if (category) params.set("category", category);
    if (area) params.set("area", area);
    if (search) params.set("search", search);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    api.get(`/api/admin/bookings?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setRows(Array.isArray(data?.items) ? data.items : []);
        setPages(Number(data?.pages || 0));
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, status, category, area, search, from, to, reloadKey]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  function changeFilter(setter) {
    return (event) => {
      setter(event.target.value);
      setPage(1);
    };
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{text.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{text.title}</h1>
        <p className="mt-3 text-sm text-cream/60">{text.description}</p>
      </header>

      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:p-6">
        <form onSubmit={applySearch} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <label className="text-sm font-semibold text-cream">
            {text.search}
            <input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder={text.searchPlaceholder} className="mt-2 min-h-11 w-full rounded-xl border border-lilac/25 bg-ink px-3 text-sm text-cream outline-none focus:border-saffron" />
          </label>
          <label className="text-sm font-semibold text-cream">
            {text.status}
            <select value={status} onChange={changeFilter(setStatus)} className="mt-2 min-h-11 w-full rounded-xl border border-lilac/25 bg-ink px-3 text-cream">
              <option value="">{text.allStatuses}</option>
              {BOOKING_STATUSES.map((value) => <option key={value} value={value}>{copy.statuses[value] || value}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-cream">
            {text.category}
            <select value={category} onChange={changeFilter(setCategory)} className="mt-2 min-h-11 w-full rounded-xl border border-lilac/25 bg-ink px-3 text-cream">
              <option value="">{text.allCategories}</option>
              {(overview?.byCategory || []).map((item) => <option key={item.category} value={item.category}>{item.category}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-cream">
            {text.area}
            <select value={area} onChange={changeFilter(setArea)} className="mt-2 min-h-11 w-full rounded-xl border border-lilac/25 bg-ink px-3 text-cream">
              <option value="">{text.allAreas}</option>
              {(overview?.byArea || []).map((item) => <option key={item.area} value={item.area}>{item.area}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-cream">
            {text.from}
            <input type="date" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className="mt-2 min-h-11 w-full rounded-xl border border-lilac/25 bg-ink px-3 text-cream" />
          </label>
          <label className="text-sm font-semibold text-cream">
            {text.to}
            <input type="date" value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); setPage(1); }} className="mt-2 min-h-11 w-full rounded-xl border border-lilac/25 bg-ink px-3 text-cream" />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-saffron px-5 text-sm font-bold text-ink sm:col-span-2 xl:col-span-6 xl:justify-self-start">{text.apply}</button>
        </form>
      </section>

      {error ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{text.loadError}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : loading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>
      ) : rows.length === 0 ? (
        <EmptyState title={text.empty} description="" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-lilac/15 bg-inkSoft">
            <table className="w-full min-w-[760px] text-start text-sm">
              <thead className="border-b border-lilac/15 text-xs uppercase text-cream/55">
                <tr>
                  <th className="px-5 py-4">{text.search}</th>
                  <th className="px-5 py-4">{text.category}</th>
                  <th className="px-5 py-4">{text.area}</th>
                  <th className="px-5 py-4">{text.status}</th>
                  <th className="px-5 py-4">{copy.detail?.price || "Price"}</th>
                  <th className="px-5 py-4">{text.viewDetails}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lilac/10">
                {rows.map((booking) => (
                  <tr key={booking._id} className="text-cream/85">
                    <td className="px-5 py-4 font-bold">{booking.trackingNumber}</td>
                    <td className="px-5 py-4">{booking.service?.category || "—"}</td>
                    <td className="px-5 py-4">{booking.area}</td>
                    <td className="px-5 py-4"><StatusChip status={booking.status} label={copy.statuses[booking.status] || booking.status} /></td>
                    <td className="px-5 py-4">{formatPrice(booking.price, language)}</td>
                    <td className="px-5 py-4"><Link to={`/admin/bookings/${booking._id}`} className="font-bold text-saffron underline underline-offset-4">{text.viewDetails}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Booking pages" className="flex items-center justify-between gap-4">
            <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-full border border-lilac/25 px-4 py-2 text-sm disabled:opacity-40">{text.previous}</button>
            <span className="text-sm text-cream/60">{copy.common.page} {page} {copy.common.of} {pages || 1}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)} className="rounded-full border border-lilac/25 px-4 py-2 text-sm disabled:opacity-40">{text.next}</button>
          </nav>
        </>
      )}
    </div>
  );
}
