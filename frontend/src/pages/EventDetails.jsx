function EventDetails({ event, onClose }) {
  if (!event) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Event details"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-2xl font-bold text-gray-900">{event.name}</h2>

        <div className="mt-4 space-y-3 text-gray-600">
          <p>
            <span>Venue: </span>
            <span>{event.venue}</span>
          </p>

          <p>
            <span>Category: </span>
            <span>{event.category}</span>
          </p>

          <p>
            <span>Date: </span>
            <span>{new Date(event.starts_at).toLocaleString("en-IN")}</span>
          </p>

          <p>
            <span>Ticket Price: </span>
            <span>₹{Number(event.ticket_price).toFixed(2)}</span>
          </p>

          <p>
            <span>Available Seats: </span>
            <span>{event.available_seats}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}

export default EventDetails;
