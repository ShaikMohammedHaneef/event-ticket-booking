import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

const MY_BOOKINGS_URL = '/api/bookings/me'
const CANCEL_URL = (bookingId) => `/api/bookings/${bookingId}/cancel`
const TOKEN = 'test-token'
const BOOKING_ID = 'booking-123'

const booking = {
  id: BOOKING_ID,
  user_id: 'user-123',
  event_id: 'event-123',
  tickets: 2,
  unit_price: '25.00',
  total_price: '50.00',
  status: 'CONFIRMED',
  booked_at: '2030-07-01T10:30:00Z',
  cancelled_at: null,
  event: {
    id: 'event-123',
    event_code: 'MUSIC-001',
    name: 'Jazz Night',
    venue: 'City Hall',
    category: 'Music',
    starts_at: '2030-07-15T18:00:00Z',
    ticket_price: '25.00',
  },
}

function renderMyBookings(bookings = [booking]) {
  localStorage.setItem('access_token', TOKEN)
  window.history.replaceState({}, '', '/bookings')

  axios.get.mockImplementation((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve({
        data: {
          id: 'user-123',
          full_name: 'Alex Example',
          email: 'alex@example.com',
          role: 'USER',
        },
      })
    }

    if (url === MY_BOOKINGS_URL) {
      return Promise.resolve({ data: bookings })
    }

    return Promise.reject(new Error(`Unexpected GET request: ${url}`))
  })

  render(<App />)
}

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('My Bookings UI', () => {
  it('FE-24 displays the logged-in user’s bookings', async () => {
    renderMyBookings()

    expect(
      await screen.findByRole('heading', { name: /my bookings/i }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument()
    expect(axios.get).toHaveBeenCalledWith(MY_BOOKINGS_URL, {
      headers: { Authorization: `Bearer ${TOKEN}` },
    })
  })

  it('FE-25 displays an empty state when the user has no bookings', async () => {
    renderMyBookings([])

    expect(
      await screen.findByText(/you have no bookings|no bookings yet/i),
    ).toBeInTheDocument()
  })

  it('FE-26 displays the booking and event details', async () => {
    renderMyBookings()

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument()
    expect(screen.getByText('City Hall')).toBeInTheDocument()
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument()
    expect(screen.getByText(/₹50\.00/)).toBeInTheDocument()
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument()
    expect(screen.getAllByText(/2030/)).toHaveLength(2)
  })

  it('FE-27 asks for confirmation before cancelling a booking', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderMyBookings()

    await user.click(
      await screen.findByRole('button', { name: /cancel booking/i }),
    )

    expect(confirmSpy).toHaveBeenCalledWith(
      expect.stringMatching(/cancel/i),
    )
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('FE-28 confirms cancellation and updates the booking status', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    axios.post.mockResolvedValue({
      status: 200,
      data: { ...booking, status: 'CANCELLED' },
    })
    renderMyBookings()

    await user.click(
      await screen.findByRole('button', { name: /cancel booking/i }),
    )

    expect(axios.post).toHaveBeenCalledWith(
      CANCEL_URL(BOOKING_ID),
      {},
      { headers: { Authorization: `Bearer ${TOKEN}` } },
    )
    expect(await screen.findByText('CANCELLED')).toBeInTheDocument()
  })

  it('FE-29 displays an error when cancellation fails', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    axios.post.mockRejectedValue({
      response: { data: { detail: 'Cancellation is not allowed' } },
    })
    renderMyBookings()

    await user.click(
      await screen.findByRole('button', { name: /cancel booking/i }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /cancellation is not allowed/i,
    )
  })
})