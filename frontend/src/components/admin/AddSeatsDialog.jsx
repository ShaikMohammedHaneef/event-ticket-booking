import { useState } from "react";

function AddSeatsDialog({ event, onSubmit, onClose }) {
  const [seats, setSeats] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    const quantity = Number(seats);

    if (!Number.isInteger(quantity) || quantity < 1) {
      setError("Enter at least one seat");
      return;
    }

    onSubmit(quantity);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Add seats to ${event.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6"
      >
        <h2 className="text-2xl font-bold text-gray-900">Add Seats</h2>

        <p>{event.name}</p>

        <label htmlFor="seats-to-add">Seats to Add</label>

        <input
          id="seats-to-add"
          type="number"
          min="1"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2"
        />

        {error && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 bg-white px-5 py-2 font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white transition hover:bg-emerald-700"
          >
            Add Seats
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddSeatsDialog;
