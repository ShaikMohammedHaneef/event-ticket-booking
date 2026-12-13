import { cleanup, render, screen, waitFor } from "@testing-library/react";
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

const REGISTER_URL = "/api/auth/register";
const LOGIN_URL = "/api/auth/login";
const ME_URL = "/api/auth/me";
const TOKEN_KEY = "access_token";

function renderAtPath(path) {
  window.history.replaceState({}, "", path);
  return render(<App />);
}

async function fillRegistrationForm(user, overrides = {}) {
  const details = {
    fullName: "Alex Example",
    email: "alex@example.com",
    password: "StrongPass123!",
    ...overrides,
  };

  await user.type(screen.getByLabelText(/full name/i), details.fullName);
  await user.type(screen.getByLabelText(/email/i), details.email);
  await user.type(screen.getByLabelText(/password/i), details.password);
}

async function fillLoginForm(user, overrides = {}) {
  const credentials = {
    email: "alex@example.com",
    password: "StrongPass123!",
    ...overrides,
  };

  await user.type(screen.getByLabelText(/email/i), credentials.email);
  await user.type(screen.getByLabelText(/password/i), credentials.password);
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
});

describe("registration UI", () => {
  it("FE-01 displays the registration form", () => {
    renderAtPath("/register");

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /register|sign up|create account/i }),
    ).toBeInTheDocument();
  });

  it("FE-02 submits valid registration details successfully", async () => {
    const user = userEvent.setup();
    axios.post.mockResolvedValue({
      status: 201,
      data: {
        id: "user-123",
        full_name: "Alex Example",
        email: "alex@example.com",
        role: "USER",
      },
    });
    renderAtPath("/register");

    await fillRegistrationForm(user);
    await user.click(
      screen.getByRole("button", { name: /register|sign up|create account/i }),
    );

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(REGISTER_URL, {
        full_name: "Alex Example",
        email: "alex@example.com",
        password: "StrongPass123!",
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      /registration successful|account created/i,
    );
  });

  it("FE-03 displays validation errors for invalid registration details", async () => {
    const user = userEvent.setup();
    renderAtPath("/register");

    await fillRegistrationForm(user, {
      email: "not-an-email",
      password: "weak",
    });
    await user.click(
      screen.getByRole("button", { name: /register|sign up|create account/i }),
    );

    expect(await screen.findAllByRole("alert")).not.toHaveLength(0);
    expect(axios.post).not.toHaveBeenCalled();
  });
});

describe("login and authentication state UI", () => {
  it("FE-04 displays the login form", () => {
    renderAtPath("/login");

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /log in|login|sign in/i }),
    ).toBeInTheDocument();
  });

  it.each([
    ["USER", "/dashboard", /find your next great event/i],
    ["ADMIN", "/admin/dashboard", /admin dashboard/i],
  ])(
    "FE-05 logs in a %s user and redirects to their dashboard",
    async (role, dashboardPath, dashboardHeading) => {
      const user = userEvent.setup();
      axios.post.mockResolvedValue({
        status: 200,
        data: { access_token: "test-token", token_type: "bearer" },
      });
      axios.get.mockImplementation((url) => {
        if (url === ME_URL) {
          return Promise.resolve({
            status: 200,
            data: {
              id: "user-123",
              full_name: "Alex Example",
              email: "alex@example.com",
              role: role,
            },
          });
        }

        if (url === "/api/events") {
          return Promise.resolve({
            status: 200,
            data: [],
          });
        }
      });
      renderAtPath("/login");

      await fillLoginForm(user);
      await user.click(
        screen.getByRole("button", { name: /log in|login|sign in/i }),
      );

      expect(
        await screen.findByRole("heading", { name: dashboardHeading }),
      ).toBeInTheDocument();
      expect(window.location.pathname).toBe(dashboardPath);
      expect(axios.post).toHaveBeenCalledWith(LOGIN_URL, {
        email: "alex@example.com",
        password: "StrongPass123!",
      });
      expect(localStorage.getItem(TOKEN_KEY)).toBe("test-token");
      expect(axios.get).toHaveBeenCalledWith(ME_URL, {
        headers: { Authorization: "Bearer test-token" },
      });
    },
  );

  it("FE-06 displays an error when credentials are invalid", async () => {
    const user = userEvent.setup();
    axios.post.mockRejectedValue({
      response: { data: { detail: "Invalid email or password" } },
    });
    renderAtPath("/login");

    await fillLoginForm(user);
    await user.click(
      screen.getByRole("button", { name: /log in|login|sign in/i }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /invalid email or password/i,
    );
  });

  it("FE-07 restores authentication when the application is reloaded", async () => {
    localStorage.setItem(TOKEN_KEY, "saved-token");
    axios.get.mockImplementation((url) => {
      if (url === ME_URL) {
        return Promise.resolve({
          status: 200,
          data: {
            id: "user-123",
            full_name: "Alex Example",
            email: "alex@example.com",
            role: "USER",
          },
        });
      }

      if (url === "/api/events") {
        return Promise.resolve({
          status: 200,
          data: [],
        });
      }
    });
    const { unmount } = renderAtPath("/dashboard");

    await screen.findByRole("heading", { name: /find your next great event/i });
    unmount();
    renderAtPath("/dashboard");

    expect(
      await screen.findByRole("heading", { name: /find your next great event/i }),
    ).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith(ME_URL, {
      headers: { Authorization: "Bearer saved-token" },
    });
  });

  it("FE-08 logs out, removes the token, and redirects to login", async () => {
    const user = userEvent.setup();
    localStorage.setItem(TOKEN_KEY, "saved-token");
    axios.get.mockImplementation((url) => {
      if (url === ME_URL) {
        return Promise.resolve({
          status: 200,
          data: {
            id: "user-123",
            full_name: "Alex Example",
            email: "alex@example.com",
            role: "USER",
          },
        });
      }

      if (url === "/api/events") {
        return Promise.resolve({
          status: 200,
          data: [],
        });
      }
    });
    renderAtPath("/dashboard");

    await user.click(
      await screen.findByRole("button", { name: /log out|logout/i }),
    );

    expect(await screen.findByLabelText(/email/i)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
