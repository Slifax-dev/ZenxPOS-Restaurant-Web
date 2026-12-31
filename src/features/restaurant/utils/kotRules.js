// Statuses, filters and grouping of kitchen tickets (same rules as the mobile app).
import {
  mdiBellRingOutline, mdiCheckAll, mdiCheckCircleOutline, mdiClipboardListOutline, mdiClockOutline,
  mdiCloseCircleOutline, mdiPotSteamOutline, mdiSilverwareForkKnife,
} from '@mdi/js'

export const LATE_MINUTES = 15

const BLUE = '#2563EB'
const ORANGE = '#F26B21'
const GREEN = '#12A96B'
const GREY = '#667085'
const RED = '#E02424'

// Every line moves on its own: pending → preparing → ready → served.
export const ITEM_STATUS = {
  pending: { label: 'Pending', icon: mdiClockOutline, color: BLUE, next: 'preparing' },
  preparing: { label: 'Preparing', icon: mdiPotSteamOutline, color: ORANGE, next: 'ready' },
  ready: { label: 'Ready', icon: mdiCheckCircleOutline, color: GREEN, next: 'served' },
  served: { label: 'Served', icon: mdiCheckAll, color: GREY },
  cancelled: { label: 'Cancelled', icon: mdiCloseCircleOutline, color: RED },
}

// A ticket's status comes from its lines.
export const KOT_STATUS = {
  new: { label: 'Pending', icon: mdiBellRingOutline, color: BLUE },
  preparing: ITEM_STATUS.preparing,
  ready: ITEM_STATUS.ready,
  served: { label: 'Served', icon: mdiSilverwareForkKnife, color: GREY },
  cancelled: ITEM_STATUS.cancelled,
}

export const KOT_FILTERS = [
  { key: 'new', label: 'Pending', icon: mdiBellRingOutline, color: BLUE, match: ['new'] },
  { key: 'preparing', label: 'Preparing', icon: mdiPotSteamOutline, color: ORANGE, match: ['preparing'] },
  { key: 'completed', label: 'Completed', icon: mdiCheckCircleOutline, color: GREEN, match: ['ready', 'served'] },
  { key: 'cancelled', label: 'Cancelled', icon: mdiCloseCircleOutline, color: RED, match: ['cancelled'] },
  { key: 'all', label: 'All KOTs', icon: mdiClipboardListOutline, color: GREY, match: Object.keys(KOT_STATUS) },
]

const kotStatus = (items) => {
  const live = items.filter((item) => item.status !== 'cancelled')
  if (!live.length) return 'cancelled'
  if (live.every((item) => item.status === 'served')) return 'served'
  if (live.every((item) => item.status === 'ready' || item.status === 'served')) return 'ready'
  if (live.every((item) => item.status === 'pending')) return 'new'
  return 'preparing'
}

const isActive = (kot) => ['new', 'preparing', 'ready'].includes(kot.status)

// The server numbers item statuses 1–5.
const BY_NUMBER = [null, 'pending', 'preparing', 'ready', 'served', 'cancelled']

// Combo lines list what is inside, so the kitchen knows what to cook.
const itemNote = (item) => {
  if (!item.combo?.parts?.length) return item.remarks
  const parts = item.combo.parts.map((part) => `${part.quantity * item.qty} x ${[part.name, part.packSize].filter(Boolean).join(' - ')}`)
  return [...parts, item.remarks].filter(Boolean).join('\n')
}

export const toKots = (sessions) => sessions.flatMap((session) => session.kots.map((ticket) => {
  const items = ticket.items.map((item) => ({
    id: item.kotTranId,
    name: item.productFullName || `Item #${item.productId}`,
    qty: item.qty,
    note: itemNote(item),
    status: BY_NUMBER[item.itemStatus] || 'pending',
  }))
  return {
    id: ticket.kotId,
    kotNo: ticket.kotNo,
    createdAt: ticket.createdAt,
    sessionId: session.tableSessionId,
    tableId: session.tableId,
    tableName: session.tableName,
    orderType: session.orderType || 'dine-in',
    customerName: session.customerName,
    waiter: session.waiterName,
    note: ticket.remarks,
    items,
    status: kotStatus(items),
  }
}))

export const minutesSince = (createdAt, now) => Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60000))

export const elapsed = (createdAt, now) => {
  if (!createdAt) return '—'
  const minutes = minutesSince(createdAt, now)
  if (minutes < 1) return 'Now'
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ''}`
}

export const isLate = (kot, now) => Boolean(kot.createdAt)
  && (kot.status === 'new' || kot.status === 'preparing')
  && minutesSince(kot.createdAt, now) >= LATE_MINUTES

// One card per table (a direct bill gets its own). Work still to do comes first, oldest first.
export const groupKots = (kots) => {
  const groups = new Map()
  for (const kot of kots) {
    const direct = kot.sessionId == null
    const key = direct ? `direct-${kot.id}` : String(kot.sessionId)
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        sessionId: kot.sessionId,
        tableId: kot.tableId,
        title: direct ? kot.tableName || 'Direct bill' : `Table ${kot.tableName || `#${kot.tableId}`}`,
        subtitle: direct ? 'Direct bill' : kot.customerName || 'Dine-in',
        kots: [],
      })
    }
    groups.get(key).kots.push(kot)
  }
  const age = (kot) => Date.parse(kot.createdAt) || 0
  const rank = (group) => (group.kots.some(isActive) ? 0 : 1)
  return [...groups.values()]
    .map((group) => ({ ...group, kots: group.kots.sort((a, b) => age(a) - age(b)) }))
    .sort((a, b) => rank(a) - rank(b) || age(a.kots[0]) - age(b.kots[0]))
}
