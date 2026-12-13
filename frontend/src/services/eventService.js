
import api from './api'

const EVENTS_URL = '/api/events'
const SEARCH_URL = '/api/events/search'

export async function getEvents() {
  const response = await api.get(EVENTS_URL)
  return response.data
}

export async function searchEvents(params) {
  const response = await api.get(SEARCH_URL, { params })
  return response.data
}
