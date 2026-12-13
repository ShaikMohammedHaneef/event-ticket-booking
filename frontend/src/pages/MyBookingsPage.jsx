import { useEffect, useState } from "react";
import api from "../services/api";

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function handleCancel(bookingId) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?",
    );

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      const token = localStorage.getItem("access_token");

      const response = await api.post(
        `/api/bookings/${bookingId}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setBookings((currentBookings) =>
        currentBookings.map((booking) =>
          booking.id === bookingId ? response.data : booking,
        ),
      );
    } catch (error) {
      setError(
        error.response?.data?.detail || "Cancellation could not be completed",
      );
    }
  }

  useEffect(() => {
    async function fetchBookings() {
      try {
        const token = localStorage.getItem("access_token");

        const response = await api.get("/api/bookings/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setBookings(response.data);
      } catch (error) {
        setError(error.response?.data?.detail || "Failed to load bookings");
      } finally {
        setLoading(false);
      }
    }

    fetchBookings();
  }, []);

  if (loading) {
    return <p role="status">Loading bookings...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (bookings.length === 0) {
    return <p>You have no bookings yet.</p>;
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold text-gray-900">My Bookings</h1>
        <p className="mt-2 text-gray-500">
          Manage your event tickets and bookings.
        </p>

        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
            >
              {/* Card Header */}
              <div className="flex h-32 items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600">
                <span className="text-5xl font-bold text-white">
                  {booking.event.name.charAt(0).toUpperCase()}
                </span>
              </div>

              {/* Card Content */}
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                    {booking.event.category}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      booking.status === "CONFIRMED"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-bold text-gray-900">
                  {booking.event.name}
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {booking.event.venue}
                </p>

                <div className="mt-5 space-y-3 border-t border-gray-100 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Event Date</span>
                    <span className="font-medium text-gray-800">
                      {new Date(booking.event.starts_at).toLocaleString(
                        "en-IN",
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">Booking Date</span>
                    <span className="font-medium text-gray-800">
                      {new Date(booking.booked_at).toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">Tickets</span>
                    <span className="font-medium text-gray-800">
                      {booking.tickets}{" "}
                      {booking.tickets === 1 ? "ticket" : "tickets"}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Amount</span>
                    <span className="font-bold text-gray-900">
                      ₹{Number(booking.total_price).toFixed(2)}
                    </span>
                  </div>
                </div>

                {booking.status === "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => handleCancel(booking.id)}
                    className="mt-5 w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                  >
                    Cancel Booking
                  </button>
                )}

                {booking.status === "CANCELLED" && (
                  <div className="mt-5 rounded-lg bg-gray-100 px-4 py-2.5 text-center text-sm font-medium text-gray-500">
                    Booking Cancelled
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MyBookingsPage;
