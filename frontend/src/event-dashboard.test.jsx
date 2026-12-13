import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const EVENTS_URL = "/api/events";
const SEARCH_URL = "/api/events/search";
const DASHBOARD_PATH = "/dashboard";

function makeEvent(overrides = {}) {
  return {
    id: "event-123",
    event_code: "MUSIC-001",
    name: "Jazz Night",
    venue: "City Hall",
    category: "Music",
    starts_at: "2030-07-15T18:00:00Z",
    ticket_price: "25.00",
    total_seats: 100,
    available_seats: 40,
    is_deleted: false,
    ...overrides,
  };
}

function renderDashboard() {
  window.history.replaceState({}, "", DASHBOARD_PATH);
  return render(<App />);
}

function expectPublicRequest(url) {
  const request = axios.get.mock.calls.find(([calledUrl]) => calledUrl === url);

  expect(request).toBeDefined();
  expect(request[1]?.headers?.Authorization).toBeUndefined();
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
});

describe("event dashboard", () => {
  it("FE-09 displays upcoming events on the dashboard", async () => {
    axios.get.mockResolvedValue({ data: [makeEvent()] });

    renderDashboard();

    expect(await screen.findByText("Jazz Night")).toBeInTheDocument();
    expect(screen.getByText("City Hall")).toBeInTheDocument();
    expectPublicRequest(EVENTS_URL);
  });

  it("FE-10 displays a loading indicator while events are being fetched", async () => {
    let resolveRequest;
    axios.get.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    renderDashboard();

    expect(await screen.findByRole("status")).toHaveTextContent(/loading/i);

    resolveRequest({ data: [] });
    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  it("FE-11 displays an empty state when no events are available", async () => {
    axios.get.mockResolvedValue({ data: [] });

    renderDashboard();

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  it("FE-12 searches for events and displays matching results", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: [makeEvent()] });

    renderDashboard();

    await user.type(
      screen.getByRole("searchbox", { name: /search events/i }),
      "Jazz",
    );
    await user.click(screen.getByRole("button", { name: /^search$/i }));

    expect(await screen.findByText("Jazz Night")).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith(SEARCH_URL, {
      params: { name: "Jazz" },
    });
    expectPublicRequest(SEARCH_URL);
  });

  it("FE-13 filters events and displays the matching results", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: [makeEvent()] });

    renderDashboard();

    // Open the advanced filters panel
    await user.click(screen.getByRole("button", { name: /toggle filters/i }));

    // Select the category
    await user.selectOptions(
      screen.getByRole('combobox'),
      "Music",
    );

    // Apply the selected filter
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByText("Jazz Night")).toBeInTheDocument();

    expect(axios.get).toHaveBeenCalledWith(SEARCH_URL, {
      params: { category: "Music" },
    });

    expectPublicRequest(SEARCH_URL);
  });

  it("FE-14 opens event details with the correct information", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: [makeEvent()] });

    renderDashboard();

    await user.click(
      await screen.findByRole("button", {
        name: /view details.*jazz night/i,
      }),
    );

    const details = screen.getByRole("dialog");
    expect(within(details).getByText("Jazz Night")).toBeInTheDocument();
    expect(within(details).getByText("City Hall")).toBeInTheDocument();
    expect(within(details).getByText("Music")).toBeInTheDocument();
    expect(within(details).getByText(/25\.00/)).toBeInTheDocument();
  });

  it("FE-15 disables booking for a sold-out event", async () => {
    axios.get.mockResolvedValue({
      data: [makeEvent({ available_seats: 0 })],
    });

    renderDashboard();

    const bookingButton = await screen.findByRole("button", {
      name: /book tickets/i,
    });

    expect(bookingButton).toBeDisabled();
  });

  it("FE-16 disables booking for an event that has already started", async () => {
    axios.get.mockResolvedValue({
      data: [
        makeEvent({
          id: "past-event",
          name: "Event In Progress",
          starts_at: "2020-01-01T18:00:00Z",
          available_seats: 10,
        }),
      ],
    });

    renderDashboard();

    const bookingButton = await screen.findByRole("button", {
      name: /book tickets/i,
    });

    expect(bookingButton).toBeDisabled();
  });
});
