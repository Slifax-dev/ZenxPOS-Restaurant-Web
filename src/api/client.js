import axios from 'axios'
import { clearSession, getToken, SESSION_MESSAGE_KEY } from '../utils/session.js'

// Dev uses the Vite proxy (same origin). A production build calls the API directly.
const baseURL = import.meta.env.VITE_API_BASE_URL
  ?? (import.meta.env.PROD ? 'https://retail-api.zenxpos.com' : '')

export const api = axios.create({
  baseURL,
  timeout: 20000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// The session is gone (signed out by an admin, replaced by another login, or expired).
api.interceptors.response.use(undefined, (error) => {
  const url = String(error.config?.url ?? '')
  const token = getToken()
  if (
    error.response?.status === 401 &&
    !/api\/(login|logout)$/.test(url) &&
    token &&
    error.config?.headers?.Authorization === `Bearer ${token}`
  ) {
    clearSession()
    sessionStorage.setItem(
      SESSION_MESSAGE_KEY,
      error.response.data?.errors || 'Your session has ended. Please log in again.',
    )
    window.location.assign('/login')
  }
  return Promise.reject(error)
})
