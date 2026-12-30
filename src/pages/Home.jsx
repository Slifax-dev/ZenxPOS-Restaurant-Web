import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import Logo from '../components/Logo.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { clearUser } from '../store/authSlice.js'
import { clearSession } from '../utils/session.js'

// Placeholder until the Dashboard is converted.
export default function Home() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)
  const [leaving, setLeaving] = useState(false)

  const logout = async () => {
    setLeaving(true)
    // End the server session first so this device's slot is freed.
    try {
      await api.post(endpoints.logout, {}, { timeout: 5000 })
    } catch (error) {
      console.warn('Logout failed:', error.message)
    }
    clearSession()
    navigate('/login', { replace: true })
    dispatch(clearUser())
  }

  return (
    <main className="home-page">
      <ThemeToggle />
      <div className="home-card">
        <Logo />
        <h1>Welcome{user?.name ? `, ${user.name}` : ''}</h1>
        <p className="muted">Login successful. Dashboard will be converted next.</p>
        <button type="button" className="primary-button" onClick={logout} disabled={leaving}>
          {leaving ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </main>
  )
}
