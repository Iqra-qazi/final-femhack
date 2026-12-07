import { useSocket } from "../lib/socket.js";
import { translations } from "../lib/i18n.js";

export default function ConnectionStatus({ language = "en" }) {
  const { connected, connecting } = useSocket();
  const copy = translations[language].realtime;
  const label = connected ? copy.connected : connecting ? copy.reconnecting : copy.disconnected;
  const color = connected ? "bg-firoza" : "bg-terracotta";

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-lilac/15 px-3 py-2 text-xs font-semibold text-cream/75" role="status" aria-live="polite">
      <span className={`h-2 w-2 rounded-full ${color}`} aria-hidden="true" />
      {label}
    </span>
  );
}
