import { Link } from "react-router-dom";
import StatusChip from "./StatusChip.jsx";
import { formatDateTime, formatPrice } from "../lib/bookingUtils.js";

export default function BookingCard({ booking, language, copy }) {
  const serviceName = booking.service?.name || copy.common.unknownService;
  const statusLabel = copy.statuses[booking.status] || booking.status;

  return (
    <Link
      to={`/customer/bookings/${booking._id}`}
      className="group flex flex-col gap-4 rounded-2xl border border-lilac/15 bg-inkSoft/80 p-5 transition hover:-translate-y-0.5 hover:border-lilac/40 hover:bg-inkSoft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-lg font-bold text-cream group-hover:text-saffron">
            {booking.trackingNumber}
          </h3>
          <StatusChip status={booking.status} label={statusLabel} />
        </div>
        <p className="mt-1 truncate text-sm text-cream/75">{serviceName}</p>
        <p className="mt-2 text-xs text-cream/55">
          {formatDateTime(booking.scheduledAt, language)}
        </p>
      </div>
      <p className="shrink-0 text-sm font-bold text-saffron">
        {formatPrice(booking.price, language)}
      </p>
    </Link>
  );
}
