import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'

const MIN_SPLASH_DURATION_MS = 1000

export default function Splash() {
  const navigate = useNavigate()
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn)

  useEffect(() => {
    const timer = setTimeout(
      () => navigate(isLoggedIn ? '/home' : '/login', { replace: true }),
      MIN_SPLASH_DURATION_MS,
    )
    return () => clearTimeout(timer)
  }, [isLoggedIn, navigate])

  return (
    <main className="splash">
      <Logo />
    </main>
  )
}
