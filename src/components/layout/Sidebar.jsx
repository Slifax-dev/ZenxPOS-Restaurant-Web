import { mdiChevronDown, mdiClose, mdiLogout, mdiMagnify, mdiSilverwareForkKnife } from '@mdi/js'
import { useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { menuIcon, pathOf, sectionIcon } from '../../utils/menu.js'
import Icon from '../Icon.jsx'
import Logo from '../Logo.jsx'

function Item({ label, compact, onNavigate }) {
  const hint = compact ? label : undefined
  return (
    <NavLink to={pathOf(label)} className="nav-item" onClick={onNavigate} title={hint} aria-label={hint}>
      <i className="nav-icon"><Icon path={menuIcon(label)} size={18} /></i>
      <span>{label}</span>
    </NavLink>
  )
}

export default function Sidebar({ sections, businessName, userName, showDashboard, compact, onExpand, onNavigate, onLogout }) {
  const { pathname } = useLocation()
  const [query, setQuery] = useState('')
  // undefined = follow the current page; null = the user closed every section.
  const [opened, setOpened] = useState()

  const activeId = sections.find((section) => section.items.some((item) => pathOf(item.label) === pathname))?.id
  const openId = opened === undefined ? activeId : opened
  const search = compact ? '' : query.trim().toLowerCase()
  const searchInput = useRef(null)
  const visible = search
    ? sections
      .map((section) => ({ ...section, items: section.items.filter((item) => item.label.toLowerCase().includes(search)) }))
      .filter((section) => section.items.length > 0)
    : sections

  const navigate = () => {
    setQuery('')
    setOpened(undefined)
    onNavigate()
  }

  const searchFromMini = () => {
    onExpand()
    requestAnimationFrame(() => searchInput.current?.focus())
  }

  // Single pages sit under "Main", grouped pages under "Manage".
  const singles = search ? [] : visible.filter((section) => section.items.length === 1)
  const groups = search ? visible : visible.filter((section) => section.items.length > 1)

  return (
    <aside className={`sidebar ${compact ? 'compact' : ''}`}>
      <div className="sidebar-brand">
        <span className="brand-icon"><Icon path={mdiSilverwareForkKnife} size={22} /></span>
        <div>
          <Logo className="sidebar-logo" />
          <small title={businessName}>{businessName}</small>
        </div>
        <button type="button" className="icon-button sidebar-close" onClick={onNavigate} aria-label="Close menu">
          <Icon path={mdiClose} />
        </button>
      </div>

      {compact ? (
        <button type="button" className="sidebar-search" onClick={searchFromMini} aria-label="Search pages" title="Search pages">
          <Icon path={mdiMagnify} />
        </button>
      ) : (
        <label className="sidebar-search">
          <Icon path={mdiMagnify} />
          <input ref={searchInput} placeholder="Search pages…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search pages" />
        </label>
      )}

      <nav>
        {!search && (showDashboard || singles.length > 0) && <p className="nav-label">Main</p>}
        {showDashboard && !search && <Item label="Dashboard" compact={compact} onNavigate={navigate} />}
        {singles.map((section) => <Item key={section.id} label={section.items[0].label} compact={compact} onNavigate={navigate} />)}
        {!search && groups.length > 0 && <p className="nav-label">Manage</p>}
        {groups.map((section) => {
          const open = !compact && (Boolean(search) || openId === section.id)
          return (
            <div key={section.id} className={`nav-section ${open ? 'open' : ''}`}>
              <button
                type="button"
                className={`nav-item ${compact && activeId === section.id ? 'active' : ''}`}
                title={compact ? section.title : undefined}
                aria-label={compact ? section.title : undefined}
                aria-expanded={open}
                onClick={(event) => {
                  const group = event.currentTarget.parentElement
                  if (compact) onExpand()
                  setOpened(open ? null : section.id)
                  if (!open) requestAnimationFrame(() => group.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
                }}
              >
                <i className="nav-icon"><Icon path={sectionIcon(section.title)} size={18} /></i>
                <span>{section.title}</span>
                <Icon path={mdiChevronDown} className="chevron" />
              </button>
              {open && (
                <div className="nav-sub">
                  {section.items.map((item) => <Item key={item.id} label={item.label} onNavigate={navigate} />)}
                </div>
              )}
            </div>
          )
        })}
        {search && visible.length === 0 && <p className="nav-empty">No pages found</p>}
      </nav>

      <div className="sidebar-user">
        <span className="avatar">{(userName || 'U').charAt(0).toUpperCase()}</span>
        <div>
          <strong>{userName}</strong>
          <small>Signed in</small>
        </div>
        <button type="button" className="icon-button logout" onClick={onLogout} aria-label="Logout" title="Logout">
          <Icon path={mdiLogout} size={19} />
        </button>
      </div>
    </aside>
  )
}
