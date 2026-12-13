import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import EventCard from "../components/EventCard";
import EventDetails from "./EventDetails";
import BookingDialog from "../components/BookingDialog";
import { getEvents, searchEvents } from "../services/eventService";

function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [bookingEvent, setBookingEvent] = useState(null);

  async function fetchEvents() {
    setLoading(true);

    try {
      const data =
        searchTerm || category
          ? await searchEvents({
              ...(searchTerm && { name: searchTerm }),
              ...(category && { category }),
            })
          : await getEvents();

      setEvents(data);
    } catch (error) {
      console.error("Failed to fetch events:", error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchEvents();
  }, []);

  async function handleSearch(event) {
    event.preventDefault();
    await fetchEvents();
  }

  async function handleCategoryChange(event) {
    const selectedCategory = event.target.value;
    setCategory(selectedCategory);

    setLoading(true);

    try {
      const data =
        searchTerm || selectedCategory
          ? await searchEvents({
              ...(searchTerm && { name: searchTerm }),
              ...(selectedCategory && { category: selectedCategory }),
            })
          : await getEvents();

      setEvents(data);
    } catch (error) {
      console.error("Failed to filter events:", error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <section className="rounded-3xl bg-gradient-to-r from-blue-700 to-indigo-700 px-8 py-16 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-200">
          Discover experiences
        </p>

        <h1 className="mt-4 text-4xl font-bold md:text-5xl">
          Find your next great event.
        </h1>

        <p className="mt-4 max-w-xl text-blue-100">
          Discover events, book your tickets and create unforgettable memories.
        </p>
      </section>

      <section className="mt-12">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Explore events happening around you.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <form onSubmit={handleSearch} className="flex">
              <input
                type="search"
                aria-label="Search events"
                placeholder="Search events..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-l-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 sm:w-64"
              />

              <button
                type="submit"
                className="rounded-r-lg bg-blue-600 px-4 text-white hover:bg-blue-700"
              >
                <Search size={18} />
                <span className="sr-only">Search</span>
              </button>
            </form>

            <select
              aria-label="Category"
              value={category}
              onChange={handleCategoryChange}
              className="rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
            >
              <option value="">All Categories</option>
              <option value="Music">Music</option>
              <option value="Sports">Sports</option>
              <option value="Technology">Technology</option>
              <option value="Arts">Arts</option>
              <option value="Business">Business</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p role="status" className="py-16 text-center text-gray-500">
            Loading events...
          </p>
        ) : events.length === 0 ? (
          <p className="py-16 text-center text-gray-500">No upcoming events</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onViewDetails={setSelectedEvent}
                onBook={setBookingEvent}
              />
            ))}
          </div>
        )}
      </section>

      <EventDetails
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
      <BookingDialog
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
      />
    </div>
  );
}

export default HomePage;
