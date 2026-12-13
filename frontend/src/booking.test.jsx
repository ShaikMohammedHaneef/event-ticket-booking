import { cleanup, render, screen, within } from '@testing-library/react'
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

const AUTH_ME_URL = '/api/auth/me'
const EVENTS_URL = '/api/events'
const EVENT_ID = 'event-123'
const TOKEN = 'test-token'
const TICKET_PRICE = '25.00'

const event = {
  id: EVENT_ID,
  event_code: 'MUSIC-001',
  name: 'Jazz Night',
  venue: 'City Hall',
  category: 'Music',
  starts_at: '2030-07-15T18:00:00Z',
  ticket_price: TICKET_PRICE,
  total_seats: 100,
  available_seats: 10,
  is_deleted: false,
}

function renderBookingPage() {
  localStorage.setItem('access_token', TOKEN)
  window.history.replaceState({}, '', '/')

  axios.get.mockImplementation((url) => {
    if (url === AUTH_ME_URL) {
      return Promise.resolve({
        data: {
          id: 'user-123',
          full_name: 'Alex Example',
          email: 'alex@example.com',
          role: 'USER',
        },
      })
    }

    if (url === EVENTS_URL) {
      return Promise.resolve({ data: [event] })
    }

    return Promise.reject(new Error(`Unexpected GET request: ${url}`))
  })

  render(<App />)
}

async function openBookingDialog(user) {
  await user.click(
    await screen.findByRole('button', { name: /book tickets/i }),
  )

  return screen.findByRole('dialog', {
    name: /book tickets for jazz night/i,
  })
}

async function setTicketQuantity(user, quantity) {
  const dialog = screen.getByRole('dialog', {
    name: /book tickets for jazz night/i,
  })
  const quantityInput = within(dialog).getByRole('spinbutton', {
    name: /ticket quantity/i,
  })

  await user.clear(quantityInput)
  await user.type(quantityInput, String(quantity))

  return { dialog, quantityInput }
}

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  cleanup()
})

describe('event booking UI', () => {
  it('FE-17 updates the selected ticket quantity', async () => {
    const user = userEvent.setup()
    renderBookingPage()
    await openBookingDialog(user)

    const { quantityInput } = await setTicketQuantity(user, 3)

    expect(quantityInput).toHaveValue(3)
  })

  it('FE-18 displays validation for an invalid ticket quantity', async () => {
    const user = userEvent.setup()
    renderBookingPage()
    const dialog = await openBookingDialog(user)

    await setTicketQuantity(user, 0)
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i }),
    )

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /quantity must be at least 1|enter a valid quantity/i,
    )
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('FE-19 recalculates the total using quantity and ticket price', async () => {
    const user = userEvent.setup()
    renderBookingPage()
    const dialog = await openBookingDialog(user)

    await setTicketQuantity(user, 3)

    expect(within(dialog).getByText(/total/i)).toHaveTextContent('₹75.00')
  })

  it('FE-20 submits the booking request with the selected quantity', async () => {
    const user = userEvent.setup()
    axios.post.mockResolvedValue({
      status: 201,
      data: { id: 'booking-123', tickets: 2, total_price: '50.00' },
    })
    renderBookingPage()
    const dialog = await openBookingDialog(user)

    await setTicketQuantity(user, 2)
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i }),
    )

    expect(axios.post).toHaveBeenCalledWith(
      `/api/events/${EVENT_ID}/book`,
      { tickets: 2 },
      { headers: { Authorization: `Bearer ${TOKEN}` } },
    )
  })

  it('FE-21 displays success feedback after booking succeeds', async () => {
    const user = userEvent.setup()
    axios.post.mockResolvedValue({
      status: 201,
      data: { id: 'booking-123', tickets: 2, total_price: '50.00' },
    })
    renderBookingPage()
    const dialog = await openBookingDialog(user)

    await setTicketQuantity(user, 2)
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      /booking confirmed|booking successful/i,
    )
  })

  it('FE-22 displays an error when the booking request fails', async () => {
    const user = userEvent.setup()
    axios.post.mockRejectedValue({
      response: { data: { detail: 'Booking could not be completed' } },
    })
    renderBookingPage()
    const dialog = await openBookingDialog(user)

    await setTicketQuantity(user, 2)
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i }),
    )

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /booking could not be completed/i,
    )
  })

  it('FE-23 shows an appropriate error when there are insufficient seats', async () => {
    const user = userEvent.setup()
    axios.post.mockRejectedValue({
      response: { status: 409, data: { detail: 'Not enough seats available' } },
    })
    renderBookingPage()
    const dialog = await openBookingDialog(user)

    await setTicketQuantity(user, 11)
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i }),
    )

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /not enough seats|insufficient.*seats|availability/i,
    )
  })
})
