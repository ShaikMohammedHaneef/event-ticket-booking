import { useEffect, useState } from "react";
import axios from "axios";
import EventForm from "../components/admin/EventForm";
import AddSeatsDialog from "../components/admin/AddSeatsDialog";

function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showEventForm, setShowEventForm] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [showSeatsDialog, setShowSeatsDialog] = useState(false);

  const [viewingEvent, setViewingEvent] = useState(null);

  useEffect(() => {
    async function fetchEvents() {
      try {
        const response = await axios.get("/api/events");
        setEvents(response.data);
      } catch (error) {
        setError(error.response?.data?.detail || "Failed to load events");
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
  }, []);

  if (loading) {
    return <p>Loading events...</p>;
  }

  function openCreateForm() {
    setSelectedEvent(null);
    setShowEventForm(true);
  }

  function openEditForm(event) {
    setSelectedEvent(event);
    setShowEventForm(true);
  }

  async function handleSaveEvent(payload) {
    try {
      setError("");

      const token = localStorage.getItem("access_token");
      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };

      if (selectedEvent) {
        const response = await axios.put(
          `/api/events/${selectedEvent.id}`,
          payload,
          config,
        );

        setEvents((current) =>
          current.map((event) =>
            event.id === selectedEvent.id ? response.data : event,
          ),
        );
      } else {
        const response = await axios.post("/api/events", payload, config);

        setEvents((current) => [...current, response.data]);
      }

      setShowEventForm(false);
      setSelectedEvent(null);
    } catch (error) {
      setError(error.response?.data?.detail || "Could not save event");
    }
  }

  async function handleDeleteEvent(event) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${event.name}?`,
    );

    if (!confirmed) return;

    try {
      setError("");

      const token = localStorage.getItem("access_token");

      await axios.delete(`/api/events/${event.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setEvents((current) => current.filter((item) => item.id !== event.id));
    } catch (error) {
      setError(error.response?.data?.detail || "Could not delete event");
    }
  }

  async function handleAddSeats(seats) {
    try {
      setError("");

      const token = localStorage.getItem("access_token");

      const response = await axios.post(
        `/api/events/${selectedEvent.id}/add-seats`,
        { seats },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setEvents((current) =>
        current.map((event) =>
          event.id === selectedEvent.id ? response.data : event,
        ),
      );

      setShowSeatsDialog(false);
      setSelectedEvent(null);
    } catch (error) {
      setError(error.response?.data?.detail || "Could not add seats");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          {error && <p role="alert">{error}</p>}

          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Add Event
          </button>
        </div>

        {events.length === 0 ? (
          <p className="mt-6">No events found</p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <article
                key={event.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                {/* Card Header */}
                <div className="flex h-36 items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600">
                  <span className="text-5xl font-bold text-white">
                    {event.name.charAt(0).toUpperCase()}
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                      {event.category}
                    </span>
                    <span className="text-xs text-gray-500">
                      {event.event_code}
                    </span>
                  </div>

                  <h2 className="mb-2 text-xl font-bold text-gray-900">
                    {event.name}
                  </h2>

                  <p className="mb-4 text-sm text-gray-500">{event.venue}</p>

                  <div className="space-y-2 border-t border-gray-100 pt-4 text-sm text-gray-600">
                    <p>
                      <span className="font-medium text-gray-800">Date:</span>{" "}
                      {new Date(event.starts_at).toLocaleString()}
                    </p>

                    <p>
                      <span className="font-medium text-gray-800">
                        Ticket Price:
                      </span>{" "}
                      ₹{Number(event.ticket_price).toFixed(2)}
                    </p>

                    <p>
                      <span className="font-medium text-gray-800">
                        Total Seats:
                      </span>{" "}
                      {event.total_seats}
                    </p>

                    <p>
                      <span className="font-medium text-gray-800">
                        Available Seats:
                      </span>{" "}
                      {event.available_seats} seats available
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingEvent(event)}
                      className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      View Details
                    </button>

                    <button
                      type="button"
                      aria-label={`Edit ${event.name}`}
                      onClick={() => openEditForm(event)}
                      className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-amber-600"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      aria-label={`Add Seats ${event.name}`}
                      onClick={() => {
                        setSelectedEvent(event);
                        setShowSeatsDialog(true);
                      }}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Add Seats
                    </button>

                    <button
                      type="button"
                      aria-label={`Delete ${event.name}`}
                      onClick={() => handleDeleteEvent(event)}
                      className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {showEventForm && (
        <EventForm
          event={selectedEvent}
          onSubmit={handleSaveEvent}
          onClose={() => setShowEventForm(false)}
        />
      )}
      {showSeatsDialog && selectedEvent && (
        <AddSeatsDialog
          event={selectedEvent}
          onSubmit={handleAddSeats}
          onClose={() => {
            setShowSeatsDialog(false);
            setSelectedEvent(null);
          }}
        />
      )}
      {viewingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Event Details
              </h2>

              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-gray-600">
              <p>
                <strong>Event:</strong> {viewingEvent.name}
              </p>
              <p>
                <strong>Code:</strong> {viewingEvent.event_code}
              </p>
              <p>
                <strong>Category:</strong> {viewingEvent.category}
              </p>
              <p>
                <strong>Venue:</strong> {viewingEvent.venue}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {new Date(viewingEvent.starts_at).toLocaleString()}
              </p>
              <p>
                <strong>Price:</strong> ₹
                {Number(viewingEvent.ticket_price).toFixed(2)}
              </p>
              <p>
                <strong>Total Seats:</strong> {viewingEvent.total_seats}
              </p>
              <p>
                <strong>Available Seats:</strong> {viewingEvent.available_seats}
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboardPage;
