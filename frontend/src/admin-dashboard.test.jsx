import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

const AUTH_ME_URL = '/api/auth/me'
const EVENTS_URL = '/api/events'
const TOKEN = 'test-token'
const EVENT_ID = 'event-123'

const event = {
  id: EVENT_ID,
  event_code: 'MUSIC-001',
  name: 'Jazz Night',
  venue: 'City Hall',
  category: 'Music',
  starts_at: '2030-07-15T18:00:00Z',
  ticket_price: '25.00',
  total_seats: 100,
  available_seats: 50,
  is_deleted: false,
}

function renderAdminDashboard({ role = 'ADMIN', events = [event] } = {}) {
  localStorage.setItem('access_token', TOKEN)
  window.history.replaceState({}, '', '/admin/dashboard')

  axios.get.mockImplementation((url) => {
    if (url === AUTH_ME_URL) {
      return Promise.resolve({
        data: {
          id: 'user-123',
          full_name: 'Alex Example',
          email: 'alex@example.com',
          role,
        },
      })
    }

    if (url === EVENTS_URL) {
      return Promise.resolve({ data: events })
    }

    return Promise.reject(new Error(`Unexpected GET request: ${url}`))
  })

  render(<App />)
}

async function openCreateEventForm(user) {
  await user.click(
    await screen.findByRole('button', { name: /add event|new event/i }),
  )
}

async function fillEventForm(user, overrides = {}, { includeSeats = true } = {}) {
  const values = {
    eventCode: 'MUSIC-001',
    eventName: 'Jazz Night',
    venue: 'City Hall',
    category: 'Music',
    startsAt: '2030-07-15T18:00',
    ticketPrice: '25.00',
    totalSeats: '100',
    ...overrides,
  }

  const fill = async (label, value) => {
    const input = screen.getByLabelText(label)
    await user.clear(input)
    await user.type(input, value)
  }

  await fill(/event code/i, values.eventCode)
  await fill(/event name/i, values.eventName)
  await fill(/venue/i, values.venue)
  await fill(/category/i, values.category)
  fireEvent.change(screen.getByLabelText(/start date|starts at/i), {
    target: { value: values.startsAt },
  })
  await fill(/ticket price/i, values.ticketPrice)

  if (includeSeats) {
    await fill(/total seats/i, values.totalSeats)
  }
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

describe('admin dashboard UI', () => {
  it('FE-30 allows an ADMIN to open the admin dashboard', async () => {
    renderAdminDashboard()

    expect(
      await screen.findByRole('heading', { name: /admin dashboard/i }),
    ).toBeInTheDocument()
  })

  it('FE-31 denies a USER access to the admin dashboard', async () => {
    renderAdminDashboard({ role: 'USER' })

    expect(
      await screen.findByText(/access denied|not authorized|forbidden/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /admin dashboard/i }),
    ).not.toBeInTheDocument()
  })

  it('FE-32 creates an event and displays it in the list', async () => {
    const user = userEvent.setup()
    axios.post.mockResolvedValue({
      status: 201,
      data: event,
    })
    renderAdminDashboard({ events: [] })

    await openCreateEventForm(user)
    await fillEventForm(user)
    await user.click(
      screen.getByRole('button', { name: /create event|save event/i }),
    )

    expect(axios.post).toHaveBeenCalledWith(
      EVENTS_URL,
      expect.objectContaining({
        event_code: 'MUSIC-001',
        name: 'Jazz Night',
      }),
      expect.anything(),
    )
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument()
  })

  it('FE-33 edits an event and displays its updated details', async () => {
    const user = userEvent.setup()
    axios.put.mockResolvedValue({
      status: 200,
      data: { ...event, name: 'Updated Jazz Night' },
    })
    renderAdminDashboard()

    await user.click(
      await screen.findByRole('button', { name: /edit.*jazz night/i }),
    )
    await fillEventForm(
      user,
      { eventName: 'Updated Jazz Night' },
      { includeSeats: false },
    )
    await user.click(
      screen.getByRole('button', { name: /save changes|update event/i }),
    )

    expect(axios.put).toHaveBeenCalledWith(
      `${EVENTS_URL}/${EVENT_ID}`,
      expect.objectContaining({ name: 'Updated Jazz Night' }),
      expect.anything(),
    )
    expect(await screen.findByText('Updated Jazz Night')).toBeInTheDocument()
  })

  it('FE-34 soft-deletes an event and removes it from the visible list', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    axios.delete.mockResolvedValue({
      status: 200,
      data: { message: 'Event deleted successfully' },
    })
    renderAdminDashboard()

    await user.click(
      await screen.findByRole('button', { name: /delete.*jazz night/i }),
    )

    expect(confirmSpy).toHaveBeenCalled()
    expect(axios.delete).toHaveBeenCalledWith(
      `${EVENTS_URL}/${EVENT_ID}`,
      expect.anything(),
    )
    expect(await screen.findByText(/no events|no events found/i))
      .toBeInTheDocument()
  })

  it('FE-35 adds seats and displays the updated availability', async () => {
    const user = userEvent.setup()
    axios.post.mockResolvedValue({
      status: 200,
      data: { ...event, total_seats: 150, available_seats: 100 },
    })
    renderAdminDashboard()

    await user.click(
      await screen.findByRole('button', { name: /add seats.*jazz night/i }),
    )

    const dialog = screen.getByRole('dialog')
    await user.type(
      within(dialog).getByRole('spinbutton', { name: /seats to add/i }),
      '50',
    )
    await user.click(
      within(dialog).getByRole('button', { name: /add seats|confirm/i }),
    )

    expect(axios.post).toHaveBeenCalledWith(
      `${EVENTS_URL}/${EVENT_ID}/add-seats`,
      { seats: 50 },
      expect.anything(),
    )
    expect(await screen.findByText(/100 seats available/i)).toBeInTheDocument()
  })

  it('FE-36 displays validation errors for invalid event details', async () => {
    const user = userEvent.setup()
    renderAdminDashboard({ events: [] })

    await openCreateEventForm(user)
    await user.click(
      screen.getByRole('button', { name: /create event|save event/i }),
    )

    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('FE-37 displays an error when the event API request fails', async () => {
    const user = userEvent.setup()
    axios.post.mockRejectedValue({
      response: { data: { detail: 'Could not create event' } },
    })
    renderAdminDashboard({ events: [] })

    await openCreateEventForm(user)
    await fillEventForm(user)
    await user.click(
      screen.getByRole('button', { name: /create event|save event/i }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /could not create event/i,
    )
  })
})