import { mdiWeatherNight, mdiWhiteBalanceSunny } from '@mdi/js'
import { useState } from 'react'
import Icon from './Icon.jsx'

// index.html sets the starting theme on <html> before React loads.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const next = theme === 'dark' ? 'light' : 'dark'

  const toggle = () => {
    document.documentElement.dataset.theme = next
    localStorage.setItem('theme', next)
    setTheme(next)
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <Icon path={theme === 'dark' ? mdiWhiteBalanceSunny : mdiWeatherNight} size={20} />
    </button>
  )
}
