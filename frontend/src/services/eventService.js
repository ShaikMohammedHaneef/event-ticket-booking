
import axios from 'axios'

const EVENTS_URL = '/api/events'
const SEARCH_URL = '/api/events/search'

export async function getEvents() {
  const response = await axios.get(EVENTS_URL)
  return response.data
}

export async function searchEvents(params) {
  const response = await axios.get(SEARCH_URL, { params })
  return response.data
}
