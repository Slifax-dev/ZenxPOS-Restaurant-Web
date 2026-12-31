// Kitchen Display: statuses, search and order of the tickets (same rules as the mobile app).
import { mdiCheckCircleOutline, mdiClipboardListOutline, mdiClockOutline, mdiCloseCircleOutline, mdiPotSteamOutline } from '@mdi/js'
import { LATE_MINUTES, minutesSince } from './kotRules.js'

export const KDS_STATUS = {
  pending: { label: 'Pending', icon: mdiClockOutline, color: '#64748B' },
  preparing: { label: 'Preparing', icon: mdiPotSteamOutline, color: '#D97706' },
  completed: { label: 'Completed', icon: mdiCheckCircleOutline, color: '#12A96B' },
  cancelled: { label: 'Cancelled', icon: mdiCloseCircleOutline, color: '#E02424' },
}

export const KDS_FILTERS = [
  { key: 'all', label: 'All KOTs', icon: mdiClipboardListOutline, color: '#F26B21' },
  ...Object.entries(KDS_STATUS).map(([key, look]) => ({ key, ...look })),
]

// The kitchen is done with a ticket once it is ready, so "ready" and "served" are both completed.
const FROM_KOT = { new: 'pending', preparing: 'preparing', ready: 'completed', served: 'completed', cancelled: 'cancelled' }
export const kdsStatus = (kot) => FROM_KOT[kot.status]

const isOpen = (kot) => kot.status === 'new' || kot.status === 'preparing'

export const isLate = (kot, now) => Boolean(kot.createdAt) && isOpen(kot) && minutesSince(kot.createdAt, now) >= LATE_MINUTES

export const ORDER_LABEL = { 'dine-in': 'Dine-in', takeaway: 'Takeaway', delivery: 'Delivery' }

export const placeLabel = (kot) => {
  if (kot.sessionId == null) return kot.tableName || 'Direct bill'
  return kot.orderType === 'dine-in' ? `Table ${kot.tableName || '-'}` : ORDER_LABEL[kot.orderType]
}

export const matchesSearch = (kot, search) => {
  const query = search.trim().toLowerCase()
  if (!query) return true
  return [kot.kotNo, placeLabel(kot), kot.waiter, ...kot.items.map((item) => item.name)].join(' ').toLowerCase().includes(query)
}

// Open tickets first (oldest on top), then finished ones (newest on top).
export const sortTickets = (kots) => [...kots].sort((a, b) => {
  if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
  const difference = (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0)
  return isOpen(a) ? difference : -difference
})
