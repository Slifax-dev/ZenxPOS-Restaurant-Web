import { configureStore } from '@reduxjs/toolkit'
import { loadSession } from '../utils/session.js'
import authReducer from './authSlice.js'

// Restore the login before the first render so a page refresh stays signed in.
const saved = loadSession()

export const store = configureStore({
  reducer: { auth: authReducer },
  preloadedState: saved ? {
    auth: {
      user: saved.user,
      token: saved.token,
      permissions: saved.user.permissions || [],
      isLoggedIn: true,
    },
  } : undefined,
})
