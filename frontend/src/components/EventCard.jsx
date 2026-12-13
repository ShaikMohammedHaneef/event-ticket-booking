import { CalendarDays, MapPin, Ticket, Users } from "lucide-react";

function EventCard({ event, onViewDetails }) {
  const eventStarted = new Date(event.starts_at) <= new Date();
  const soldOut = event.available_seats === 0;
  const bookingDisabled = eventStarted || soldOut;

  const eventDate = new Date(event.starts_at).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-40 items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700">
        <Ticket size={48} className="text-white opacity-80" />
      </div>

      <div className="p-5">
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          {event.category}
        </span>

        <h2 className="mt-3 text-xl font-bold text-gray-900">{event.name}</h2>

        <div className="mt-4 space-y-3 text-sm text-gray-600">
          <p className="flex items-center gap-2">
            <MapPin size={16} />
            {event.venue}
          </p>

          <p className="flex items-center gap-2">
            <CalendarDays size={16} />
            {eventDate}
          </p>

          <p className="flex items-center gap-2">
            <Users size={16} />
            {event.available_seats} seats available
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
          <div>
            <p className="text-xs text-gray-500">Ticket price</p>
            <p className="text-xl font-bold text-gray-900">
              ₹{Number(event.ticket_price).toFixed(2)}
            </p>
          </div>

          <span className="text-xs font-semibold text-gray-500">
            {soldOut
              ? "Sold out"
              : eventStarted
                ? "Event started"
                : "Available"}
          </span>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => onViewDetails(event)}
            aria-label={`View Details ${event.name}`}
            className="flex-1 rounded-lg border border-blue-600 px-3 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
          >
            View Details
          </button>

          <button
            type="button"
            disabled={bookingDisabled}
            className="flex-1 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            Book Tickets
          </button>
        </div>
      </div>
    </article>
  );
}

export default EventCard;
