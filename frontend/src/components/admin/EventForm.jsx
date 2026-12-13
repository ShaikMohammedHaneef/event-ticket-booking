import { useState } from "react";

function EventForm({ event, onSubmit, onClose }) {
  const [formData, setFormData] = useState({
    event_code: event?.event_code || "",
    name: event?.name || "",
    venue: event?.venue || "",
    category: event?.category || "",
    starts_at: event?.starts_at
      ? new Date(event.starts_at).toISOString().slice(0, 16)
      : "",
    ticket_price: event?.ticket_price || "",
    total_seats: event?.total_seats || "",
  });

  const [errors, setErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function validate() {
    const newErrors = {};

    if (!formData.event_code.trim()) {
      newErrors.event_code = "Event code is required";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Event name is required";
    }

    if (!formData.venue.trim()) {
      newErrors.venue = "Venue is required";
    }

    if (!formData.category.trim()) {
      newErrors.category = "Category is required";
    }

    if (!formData.starts_at) {
      newErrors.starts_at = "Start date is required";
    }

    if (formData.ticket_price === "" || Number(formData.ticket_price) < 0) {
      newErrors.ticket_price = "Enter a valid ticket price";
    }

    if (
      !event &&
      (!Number.isInteger(Number(formData.total_seats)) ||
        Number(formData.total_seats) < 1)
    ) {
      newErrors.total_seats = "Enter at least one seat";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!validate()) return;

    const payload = {
      event_code: formData.event_code.trim(),
      name: formData.name.trim(),
      venue: formData.venue.trim(),
      category: formData.category.trim(),
      starts_at: new Date(formData.starts_at).toISOString(),
      ticket_price: Number(formData.ticket_price),
      ...(!event && {
        total_seats: Number(formData.total_seats),
      }),
    };

    onSubmit(payload);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={event ? "Edit Event" : "Create Event"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6"
      >
        <h2 className="text-2xl font-bold text-gray-900">
          {event ? "Edit Event" : "Create Event"}
        </h2>

        {[
          ["event_code", "Event Code"],
          ["name", "Event Name"],
          ["venue", "Venue"],
          ["category", "Category"],
          ["starts_at", "Start Date"],
          ["ticket_price", "Ticket Price"],
          ...(!event ? [["total_seats", "Total Seats"]] : []),
        ].map(([name, label]) => (
          <div key={name}>
            <label htmlFor={name} className="mb-1 block text-sm font-medium">
              {label}
            </label>

            <input
              id={name}
              name={name}
              type={
                name === "starts_at"
                  ? "datetime-local"
                  : name === "ticket_price" || name === "total_seats"
                    ? "number"
                    : "text"
              }
              min={
                name === "ticket_price" || name === "total_seats"
                  ? "0"
                  : undefined
              }
              value={formData[name]}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            />

            {errors[name] && (
              <p role="alert" className="mt-1 text-sm text-red-600">
                {errors[name]}
              </p>
            )}
          </div>
        ))}

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 bg-white px-5 py-2 font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white transition hover:bg-blue-700"
          >
            {event ? "Save Changes" : "Create Event"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EventForm;
