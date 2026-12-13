import { useState } from "react";
import api from "../services/api";

function BookingDialog({ event, onClose }) {
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  if (!event) {
    return null;
  }

  const totalPrice = Number(event.ticket_price) * quantity;

  async function handleBooking() {
    if (!Number.isInteger(quantity) || quantity < 1) {
      setError("Quantity must be at least 1");
      return;
    }

    if (quantity > event.available_seats) {
      setError("Not enough seats available");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const token = localStorage.getItem("access_token");

      await api.post(
        `/api/events/${event.id}/book`,
        { tickets: quantity },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setSuccess("Booking confirmed!");
    } catch (error) {
      setError(
        error.response?.data?.detail || "Booking could not be completed",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Book tickets for ${event.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Book Tickets</h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="text-gray-500 hover:text-gray-900"
          >
            ✕
          </button>
        </div>

        <h3 className="mt-5 text-lg font-semibold text-gray-800">
          {event.name}
        </h3>

        <p className="mt-2 text-sm text-gray-500">
          Ticket price: ₹{Number(event.ticket_price).toFixed(2)}
        </p>

        <div className="mt-6">
          <label
            htmlFor="ticket-quantity"
            className="block text-sm font-medium text-gray-700"
          >
            Ticket Quantity
          </label>

          <input
            id="ticket-quantity"
            type="number"
            min="1"
            max={event.available_seats}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div className="mt-6 flex items-center justify-between border-t pt-4">
          <span className="font-medium text-gray-600">
            Total: ₹{totalPrice.toFixed(2)}
          </span>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="mt-4 text-sm text-green-600">
            {success}
          </p>
        )}

        <button
          type="button"
          onClick={handleBooking}
          disabled={loading || Boolean(success)}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Booking..."
            : success
              ? "Booking Confirmed"
              : "Confirm Booking"}
        </button>
      </div>
    </div>
  );
}

export default BookingDialog;
