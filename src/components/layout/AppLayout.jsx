import {
  mdiCalendarMonthOutline, mdiCardAccountDetailsOutline, mdiChevronDown, mdiClose, mdiHeadset, mdiLockOutline, mdiLogout, mdiMenu, mdiMenuOpen,
} from '@mdi/js'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import '../../dashboard.css'
import { api } from '../../api/client.js'
import { endpoints } from '../../api/endpoints.js'
import { clearUser } from '../../store/authSlice.js'
import { storeFormat } from '../../utils/format.js'
import { buildMenu, pathOf } from '../../utils/menu.js'
import { hasFeaturePermission } from '../../utils/permissions.js'
import { clearSession } from '../../utils/session.js'
import ChangePasswordModal from '../ChangePasswordModal.jsx'
import HelpModal from '../HelpModal.jsx'
import Icon from '../Icon.jsx'
import Modal from '../Modal.jsx'
import ThemeToggle from '../ThemeToggle.jsx'
import Sidebar from './Sidebar.jsx'

const NARROW = '(max-width: 999px)'
const isNarrow = () => window.matchMedia(NARROW).matches
const watchNarrow = (onChange) => {
  const media = window.matchMedia(NARROW)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export default function AppLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const user = useSelector((state) => state.auth.user)
  const permissions = user?.permissions
  const [menuOpen, setMenuOpen] = useState(() => !isNarrow())
  // On wide screens a closed menu stays as an icon strip; on narrow ones it slides away.
  const narrow = useSyncExternalStore(watchNarrow, isNarrow)
  const [profileOpen, setProfileOpen] = useState(false)
  const [dialog, setDialog] = useState(null) // 'password' | 'help' | 'logout'
  const [leaving, setLeaving] = useState(false)
  const [kotEnabled, setKotEnabled] = useState(true)

  // Restaurants that don't use KOT don't see the kitchen pages.
  useEffect(() => {
    if (user?.renewalRequired) return
    api.get(endpoints.kotPrintSettings)
      .then(({ data }) => {
        const settings = data?.data
        if (data?.success && settings) setKotEnabled(settings.enableKot == null || Number(settings.enableKot) !== 0)
      })
      .catch((error) => console.warn('KOT settings unavailable:', error.message))
  }, [user?.clientId, user?.id, user?.renewalRequired])

  const sections = useMemo(
    () => buildMenu(permissions, { kotEnabled, renewalOnly: Boolean(user?.renewalRequired) }),
    [permissions, kotEnabled, user?.renewalRequired],
  )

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

  const open = (name) => {
    setProfileOpen(false)
    setDialog(name)
  }

  const title = pathname === '/home'
    ? 'Dashboard'
    : pathname === pathOf('Subscription') ? 'Subscription' : sections.flatMap((section) => section.items).find((item) => pathname === pathOf(item.label))?.label
  const address = [user?.city, user?.address].filter(Boolean).join(', ')
  const today = storeFormat(new Date(), user?.timeZone, { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className={`app-shell ${menuOpen ? 'menu-open' : ''}`}>
      <Sidebar
        sections={sections}
        businessName={user?.businessName}
        userName={user?.name}
        showDashboard={!user?.renewalRequired && hasFeaturePermission(permissions, 'Dashboard')}
        compact={!narrow && !menuOpen}
        onExpand={() => setMenuOpen(true)}
        onNavigate={() => isNarrow() && setMenuOpen(false)}
        onLogout={() => open('logout')}
      />
      <button type="button" className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close menu" />

      <div className="app-main">
        <header className="app-header">
          <button type="button" className="icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Minimize menu' : 'Expand menu'} title={menuOpen ? 'Minimize menu' : 'Expand menu'} aria-expanded={menuOpen}>
            <Icon path={menuOpen ? mdiMenuOpen : mdiMenu} size={22} />
          </button>
          {user?.logo && <img className="business-logo" src={user.logo} alt="" />}
          <div className="header-title">
            <strong>{user?.businessName || title}</strong>
            <small>{address || title}</small>
          </div>
          <span className="date-chip"><Icon path={mdiCalendarMonthOutline} size={16} />{today}</span>
          <ThemeToggle />
          <div className="profile" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setProfileOpen(false)}>
            <button type="button" className="profile-button" onClick={() => setProfileOpen(!profileOpen)} aria-haspopup="menu" aria-expanded={profileOpen}>
              <span className="avatar">{(user?.name || 'U').charAt(0).toUpperCase()}</span>
              <span className="profile-name">{user?.name}</span>
              <Icon path={mdiChevronDown} />
            </button>
            {profileOpen && (
              <div className="profile-menu" role="menu">
                <button type="button" role="menuitem" onClick={() => open('password')}><Icon path={mdiLockOutline} />Change Password</button>
                {user?.isAdmin === 1 && (
                  <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate(pathOf('Subscription')) }}><Icon path={mdiCardAccountDetailsOutline} />Subscription</button>
                )}
                <button type="button" role="menuitem" onClick={() => open('help')}><Icon path={mdiHeadset} />Help & Support</button>
                <button type="button" role="menuitem" onClick={() => open('logout')}><Icon path={mdiLogout} />Logout</button>
              </div>
            )}
          </div>
        </header>

        <main className="app-content">
          <Outlet context={{ kotEnabled, openHelp: () => setDialog('help') }} />
        </main>
      </div>

      {dialog === 'password' && <ChangePasswordModal onClose={() => setDialog(null)} />}
      {dialog === 'help' && <HelpModal onClose={() => setDialog(null)} />}
      {dialog === 'logout' && (
        <Modal className="confirm-modal" label="Logout" onClose={() => setDialog(null)}>
          <button type="button" className="close-button" onClick={() => setDialog(null)} aria-label="Close"><Icon path={mdiClose} /></button>
          <div className="confirm-content">
            <span className="confirm-icon"><Icon path={mdiLogout} size={26} /></span>
            <div>
              <h2>Logout?</h2>
              <p>Are you sure you want to logout?</p>
            </div>
          </div>
          <div className="confirm-actions">
            <button type="button" onClick={() => setDialog(null)} autoFocus>Cancel</button>
            <button type="button" className="confirm-yes" onClick={logout} disabled={leaving}>{leaving ? 'Logging out…' : 'Logout'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
