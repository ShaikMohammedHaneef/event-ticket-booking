
import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import EventCard from "../components/EventCard";
import EventDetails from "./EventDetails";
import BookingDialog from "../components/BookingDialog";
import { getEvents, searchEvents } from "../services/eventService";

function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [bookingEvent, setBookingEvent] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterError, setFilterError] = useState("");

  const emptyFilters = {
    venue: "",
    category: "",
    start_date: "",
    end_date: "",
    min_price: "",
    max_price: "",
  };

  const [filters, setFilters] = useState(emptyFilters);

  function buildSearchParams(currentFilters = filters) {
    const params = {};
    const name = searchTerm.trim();

    if (name) params.name = name;
    if (currentFilters.venue.trim()) {
      params.venue = currentFilters.venue.trim();
    }
    if (currentFilters.category) {
      params.category = currentFilters.category;
    }

    if (currentFilters.start_date) {
      params.start_date = new Date(
        `${currentFilters.start_date}T00:00:00`
      ).toISOString();
    }

    if (currentFilters.end_date) {
      const nextDay = new Date(
        `${currentFilters.end_date}T00:00:00`
      );

      nextDay.setDate(nextDay.getDate() + 1);
      params.end_date = nextDay.toISOString();
    }

    if (currentFilters.min_price !== "") {
      params.min_price = currentFilters.min_price;
    }

    if (currentFilters.max_price !== "") {
      params.max_price = currentFilters.max_price;
    }

    return params;
  }

  function validateFilters() {
    if (
      filters.start_date &&
      filters.end_date &&
      filters.start_date > filters.end_date
    ) {
      return "End date cannot be earlier than start date.";
    }

    if (
      filters.min_price !== "" &&
      Number(filters.min_price) < 0
    ) {
      return "Minimum price cannot be negative.";
    }

    if (
      filters.max_price !== "" &&
      Number(filters.max_price) < 0
    ) {
      return "Maximum price cannot be negative.";
    }

    if (
      filters.min_price !== "" &&
      filters.max_price !== "" &&
      Number(filters.min_price) > Number(filters.max_price)
    ) {
      return "Minimum price cannot exceed maximum price.";
    }

    return "";
  }

  async function fetchEvents(currentFilters = filters) {
    setLoading(true);

    try {
      const params = buildSearchParams(currentFilters);

      const hasFilters = Object.keys(params).length > 0;

      const data = hasFilters
        ? await searchEvents(params)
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

    const validationError = validateFilters();

    if (validationError) {
      setFilterError(validationError);
      setShowFilters(true);
      return;
    }

    setFilterError("");
    await fetchEvents();
  }

  async function handleApplyFilters() {
    const validationError = validateFilters();

    if (validationError) {
      setFilterError(validationError);
      return;
    }

    setFilterError("");
    await fetchEvents();
    setShowFilters(false);
  }

  async function handleClearFilters() {
    setFilters(emptyFilters);
    setFilterError("");
    await fetchEvents(emptyFilters);
  }

  function updateFilter(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value,
    }));

    setFilterError("");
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

          <div className="relative flex flex-col gap-3 sm:flex-row">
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
                aria-label="Search"
                className="rounded-r-lg bg-blue-600 px-4 text-white transition hover:bg-blue-700"
              >
                <Search size={18} />
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowFilters((current) => !current)}
              aria-label="Toggle filters"
              aria-expanded={showFilters}
              className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2 transition ${
                showFilters
                  ? "border-blue-600 bg-blue-50 text-blue-600"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <SlidersHorizontal size={18} />
              <span>Filters</span>
            </button>

            {showFilters && (
              <div className="absolute right-0 top-full z-50 mt-3 w-full min-w-[320px] max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-xl sm:min-w-[520px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Filter Events
                  </h3>

                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    aria-label="Close filters"
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Venue
                    </label>

                    <input
                      type="text"
                      value={filters.venue}
                      onChange={(e) => updateFilter("venue", e.target.value)}
                      placeholder="Enter venue"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Category
                    </label>

                    <select
                      value={filters.category}
                      onChange={(e) => updateFilter("category", e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                    >
                      <option value="">All categories</option>
                      <option value="Music">Music</option>
                      <option value="Sports">Sports</option>
                      <option value="Technology">Technology</option>
                      <option value="Arts">Arts</option>
                      <option value="Business">Business</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Start Date
                    </label>

                    <input
                      type="date"
                      value={filters.start_date}
                      onChange={(e) => updateFilter("start_date", e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      End Date
                    </label>

                    <input
                      type="date"
                      min={filters.start_date || undefined}
                      value={filters.end_date}
                      onChange={(e) => updateFilter("end_date", e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Minimum Price (₹)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={filters.min_price}
                      onChange={(e) => updateFilter("min_price", e.target.value)}
                      placeholder="0"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Maximum Price (₹)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={filters.max_price}
                      onChange={(e) => updateFilter("max_price", e.target.value)}
                      placeholder="Any"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {filterError && (
                  <p className="mt-4 text-sm text-red-600" role="alert">
                    {filterError}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    disabled={loading}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <p role="status" className="py-16 text-center text-gray-500">
            Loading events...
          </p>
        ) : events.length === 0 ? (
          <p className="py-16 text-center text-gray-500">
            No upcoming events
          </p>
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
