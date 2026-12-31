import {
  mdiAccountPlusOutline, mdiBagChecked, mdiCalendarCheckOutline, mdiCartOutline, mdiCashPlus, mdiChartLine, mdiChevronRight,
  mdiClipboardListOutline, mdiClockAlertOutline, mdiClockOutline, mdiLockOutline, mdiPackageVariantClosed,
  mdiRefresh, mdiSilverwareForkKnife,
} from '@mdi/js'
import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useOutletContext } from 'react-router-dom'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import PaymentDonut from '../components/dashboard/PaymentDonut.jsx'
import RecentOrders from '../components/dashboard/RecentOrders.jsx'
import SalesChart from '../components/dashboard/SalesChart.jsx'
import Icon from '../components/Icon.jsx'
import Modal from '../components/Modal.jsx'
import { daysUntil, money, storeFormat } from '../utils/format.js'
import { pathOf } from '../utils/menu.js'
import { hasFeaturePermission, hasSubFeaturePermission } from '../utils/permissions.js'

const REFRESH_MS = 30_000
const KOT_MS = 10_000
const NOTICE_KEY = 'licenseNoticeSeen'

// Calls `load` now and on a timer, skipping while the tab is hidden.
function usePolling(load, interval, enabled) {
  useEffect(() => {
    if (!enabled) return undefined
    load()
    const timer = setInterval(() => !document.hidden && load(), interval)
    return () => clearInterval(timer)
  }, [load, interval, enabled])
}

const quickActions = (permissions, kotEnabled) => [
  {
    label: 'POS Billing', hint: 'Create a new bill', icon: mdiCartOutline,
    allowed: hasFeaturePermission(permissions, 'Sales/Billing'),
  },
  {
    label: 'Day Close', hint: "Today's closing report", icon: mdiCalendarCheckOutline,
    allowed: hasFeaturePermission(permissions, 'Day Close'),
  },
  {
    label: 'Products', hint: 'Manage your menu', icon: mdiPackageVariantClosed,
    allowed: hasSubFeaturePermission(permissions, 'Masters', 'Products'),
  },
  {
    label: 'Customer', title: 'Customers', hint: 'Add & manage', icon: mdiAccountPlusOutline,
    allowed: hasFeaturePermission(permissions, 'Customer') || hasSubFeaturePermission(permissions, 'Masters', 'Customer'),
  },
  { label: 'KOT Orders', hint: 'Kitchen tickets', icon: mdiClipboardListOutline, allowed: kotEnabled },
  {
    label: 'Expenses Entry', title: 'Add Expenses', hint: 'Record a spend', icon: mdiCashPlus,
    allowed: hasFeaturePermission(permissions, 'Expenses Entry') || hasSubFeaturePermission(permissions, 'Expenses', 'Expenses Entry'),
  },
]

function Actions({ actions }) {
  return (
    <section className="quick">
      <h2>Quick Actions</h2>
      <div className="actions-grid">
        {actions.map((action) => {
          const content = (
            <>
              <span><Icon path={action.allowed ? action.icon : mdiLockOutline} size={22} /></span>
              <div>
                <strong>{action.title || action.label}</strong>
                <small>{action.allowed ? action.hint : 'No access'}</small>
              </div>
              {action.allowed && <Icon path={mdiChevronRight} className="go" />}
            </>
          )
          return action.allowed
            ? <Link key={action.label} to={pathOf(action.label)} className="action">{content}</Link>
            : <div key={action.label} className="action disabled" aria-disabled="true">{content}</div>
        })}
      </div>
    </section>
  )
}

function Stat({ tone, icon, badge, badgeTone = '', value, title, caption, share, loading }) {
  return (
    <article className={`stat ${tone}`}>
      <header>
        <span className="stat-icon"><Icon path={icon} size={22} /></span>
        <span className={`stat-badge ${badgeTone}`}>{badge}</span>
      </header>
      <strong className={loading ? 'skeleton' : ''}>{loading ? ' ' : value}</strong>
      <h3>{title}</h3>
      <p>{caption}</p>
      {share !== undefined && <div className="share" aria-hidden="true"><i style={{ width: `${share}%` }} /></div>}
      <Icon path={icon} size={104} className="watermark" />
    </article>
  )
}

function LicenseNotice({ user }) {
  const expiry = user?.licenseExpiryDate || user?.endDate || user?.expiryDate || user?.subscriptionEndDate
  const daysLeft = typeof user?.contract?.daysLeft === 'number' ? user.contract.daysLeft : daysUntil(expiry, user?.timeZone)
  const inGrace = Boolean(user?.contract?.inGrace)
  const [open, setOpen] = useState(() => !sessionStorage.getItem(NOTICE_KEY))

  if (!open || user?.renewalRequired || !(inGrace || (daysLeft !== null && daysLeft >= 0 && daysLeft <= 7))) return null

  const close = () => {
    sessionStorage.setItem(NOTICE_KEY, '1')
    setOpen(false)
  }
  const days = (count) => `${count} ${count === 1 ? 'day' : 'days'}`

  return (
    <Modal className="center" label="License expiry" onClose={close}>
      <span className="round-icon big danger"><Icon path={mdiClockAlertOutline} size={28} /></span>
      <h2>{inGrace ? 'License Expired' : daysLeft === 0 ? 'License Expires Today' : 'License Expiring Soon'}</h2>
      <p className="muted">
        {inGrace
          ? `You can keep using ZenxPOS for ${days(user.contract.graceDaysLeft ?? 0)} more; after that the account becomes inactive until it is renewed.`
          : daysLeft === 0
            ? 'Renew now to avoid service interruption.'
            : `Your ZenxPOS license expires in ${days(daysLeft)}. Renew now to avoid interruption.`}
      </p>
      <div className="modal-actions">
        <button type="button" className="secondary-button" onClick={close}>Continue</button>
        <Link className="primary-button link-button" to={pathOf('Subscription')} state={{ renew: true }} onClick={close}>Renew Now</Link>
      </div>
    </Modal>
  )
}

function OrderMix({ dineIn, takeAway }) {
  const rows = [
    { name: 'Dine In', tone: 'green', count: Number(dineIn?.count || 0), amount: Number(dineIn?.amount || 0) },
    { name: 'Take Away', tone: 'blue', count: Number(takeAway?.count || 0), amount: Number(takeAway?.amount || 0) },
  ]
  const orders = rows[0].count + rows[1].count
  const amount = rows[0].amount + rows[1].amount

  return (
    <section className="panel">
      <header className="panel-header"><h2>Today's Order Mix</h2></header>
      <div className="mix-total">
        <div><strong>{orders}</strong><small>Total orders</small></div>
        <div><strong>{money(orders ? amount / orders : 0)}</strong><small>Average order value</small></div>
      </div>
      <ul className="mix">
        {rows.map((row) => {
          const share = amount > 0 ? Math.round((row.amount / amount) * 100) : 0
          return (
            <li key={row.name} className={row.tone}>
              <div><span>{row.name} · {row.count} {row.count === 1 ? 'order' : 'orders'}</span><strong>{money(row.amount)}</strong></div>
              <div className="share" role="img" aria-label={`${share}% of sales`}><i style={{ width: `${share}%` }} /></div>
              <small>{share}% of sales</small>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Overview({ user, kotEnabled, actions }) {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const [activeOrders, setActiveOrders] = useState(null)

  const loadDashboard = useCallback(async () => {
    try {
      const { data: response } = await api.get(endpoints.dashboard, { params: { restaurant: 1 } })
      if (!response?.success) throw new Error(response?.errors || 'Dashboard request failed')
      setData(response.data)
      setStatus('ready')
    } catch (error) {
      console.warn('Dashboard failed:', error.message)
      setStatus('error')
    }
  }, [])

  const loadKots = useCallback(async () => {
    try {
      const { data: response } = await api.post(endpoints.kotDetails, { status: null })
      if (!response?.success) return
      setActiveOrders((response.data?.rows ?? []).filter((session) =>
        session.kots?.some((ticket) => ticket.items?.some((item) => [1, 2, 3].includes(item.itemStatus)))).length)
    } catch (error) {
      console.warn('KOT count failed:', error.message)
    }
  }, [])

  usePolling(loadDashboard, REFRESH_MS, true)
  usePolling(loadKots, KOT_MS, kotEnabled)

  const loading = status === 'loading'
  const restaurant = data?.restaurant
  const dineIn = Number(restaurant?.dineIn?.count || 0)
  const takeAway = Number(restaurant?.takeAway?.count || 0)
  const percent = Number(data?.salesPercentage || 0)
  const split = Number(restaurant?.dineIn?.amount || 0) + Number(restaurant?.takeAway?.amount || 0)
  const shareOf = (amount) => (split > 0 ? (Number(amount || 0) / split) * 100 : 0)

  return (
    <>
      {status === 'error' && (
        <div className="error-box" role="alert">
          Unable to load dashboard data.
          <button type="button" className="retry" onClick={loadDashboard}><Icon path={mdiRefresh} />Retry</button>
        </div>
      )}
      <div className="stats">
        <Stat
          tone="orange" icon={mdiChartLine} loading={loading}
          badge={`${percent >= 0 ? '+' : '-'}${Math.round(Math.abs(percent))}%`} badgeTone={percent >= 0 ? 'up' : 'down'}
          value={data ? money(data.totalSales) : '—'} title="Today's Sales" caption="Total revenue today"
        />
        <Stat
          tone="green" icon={mdiSilverwareForkKnife} badge="Today" loading={loading}
          value={data ? money(restaurant?.dineIn?.amount) : '—'} title="Dine In" share={shareOf(restaurant?.dineIn?.amount)} caption={`${dineIn} ${dineIn === 1 ? 'order' : 'orders'}`}
        />
        <Stat
          tone="blue" icon={mdiBagChecked} badge="Today" loading={loading}
          value={data ? money(restaurant?.takeAway?.amount) : '—'} title="Take Away" share={shareOf(restaurant?.takeAway?.amount)} caption={`${takeAway} takeaway ${takeAway === 1 ? 'order' : 'orders'}`}
        />
        <Stat
          tone="violet" icon={mdiClockOutline} badge="Live"
          value={activeOrders ?? '—'} title="Active Orders" caption={`Dine in orders ${dineIn}`}
        />
      </div>

      <Actions actions={actions} />
      <div className="dash-row">
        <SalesChart data={data?.salesComparison} />
        <PaymentDonut payments={data?.paymentSummary ?? []} />
      </div>
      <div className="dash-row">
        <RecentOrders orders={restaurant?.recentOrders ?? []} timeZone={user?.timeZone} />
        <OrderMix dineIn={restaurant?.dineIn} takeAway={restaurant?.takeAway} />
      </div>
    </>
  )
}

export default function Dashboard() {
  const user = useSelector((state) => state.auth.user)
  const { kotEnabled } = useOutletContext()
  const allowed = hasFeaturePermission(user?.permissions, 'Dashboard') && !user?.renewalRequired
  const actions = quickActions(user?.permissions, kotEnabled).filter((action) => action.label !== 'KOT Orders' || kotEnabled)

  const hour = Number(storeFormat(new Date(), user?.timeZone, { hour: '2-digit', hourCycle: 'h23' }))
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="dashboard">
      <div className="hello">
        <div>
          <p>{greeting},</p>
          <h1>{user?.name || 'there'}</h1>
          <span>{storeFormat(new Date(), user?.timeZone, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} · Here is how your restaurant is doing today</span>
        </div>
        {hasFeaturePermission(user?.permissions, 'Sales/Billing') && !user?.renewalRequired && (
          <Link to={pathOf('POS Billing')} className="hello-button"><Icon path={mdiCartOutline} size={20} />New Bill</Link>
        )}
      </div>

      {allowed ? <Overview user={user} kotEnabled={kotEnabled} actions={actions} /> : <Actions actions={actions} />}
      <LicenseNotice user={user} />
    </div>
  )
}
