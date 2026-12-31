// Statuses, permissions and allowed actions for Table Layout and Reservations (as in the app).
import {
  mdiAccountGroup, mdiAccountOffOutline, mdiCalendarCheck, mdiCalendarClockOutline, mdiCheckCircleOutline,
  mdiCloseCircleOutline, mdiReceiptTextOutline, mdiSilverwareForkKnife, mdiWrenchOutline,
} from '@mdi/js'

export const LAYOUT_STATUS = {
  Available: { color: '#16A34A', soft: '#F0F8F3', icon: mdiCheckCircleOutline },
  Occupied: { color: '#F97316', soft: '#FFF6F0', icon: mdiSilverwareForkKnife },
  Reserved: { color: '#7C3AED', soft: '#F7F3FC', icon: mdiCalendarClockOutline },
  'Ready to Bill': { color: '#2563EB', soft: '#F2F7FC', icon: mdiReceiptTextOutline },
  Maintenance: { color: '#6B7280', soft: '#F5F6F8', icon: mdiWrenchOutline },
}

// The server numbers reservation statuses 1-5.
export const RESERVATION_STATUS = {
  1: { label: 'Booked', color: '#C2560C', soft: '#FFF4EA', icon: mdiCalendarCheck },
  5: { label: 'Seated', color: '#15803D', soft: '#EAF7EF', icon: mdiAccountGroup },
  3: { label: 'Completed', color: '#4B5563', soft: '#F3F4F6', icon: mdiCheckCircleOutline },
  4: { label: 'Cancelled', color: '#B42318', soft: '#FDECEC', icon: mdiCloseCircleOutline },
  2: { label: 'No-show', color: '#B45309', soft: '#FEF3C7', icon: mdiAccountOffOutline },
}
export const MAX_GUESTS = 30

const plain = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

// A KOT permission also covers the dining screens, as on the server.
export const canDo = (user, feature, action) => (user?.permissions || []).some((group) =>
  (group.subFeatures || []).some((grant) => {
    const name = plain(grant.subFeature ?? group.feature)
    return Number(grant[action]) === 1 && (name === feature || name.includes('kot'))
  }))

export const occupancyLabel = (occupancy) => {
  if (occupancy?.state === 'cleaning') return 'Cleaning'
  if (occupancy?.state === 'paid_occupied') return 'Paid · Customer still at table'
  if (occupancy?.overrun) return 'Dining overrun'
  return occupancy?.state === 'dining' ? 'Dining' : ''
}

// Which buttons the table popup shows.
export const tableActions = (table, user) => {
  const live = table?.live
  if (!live || table.layoutStatus === 'Maintenance') return []
  const actions = []
  if (live.nextReservation && canDo(user, 'tablereservation', 'view')) actions.push('reservation')
  if (live.occupancy?.state === 'dining' && live.tableSessionId != null) {
    actions.push('viewOrder')
    if (canDo(user, 'kot', 'edit') && table.layoutStatus === 'Occupied' && !live.billingStarted && live.billId == null) actions.push('shift')
  } else if (!live.occupancy && table.layoutStatus === 'Available' && canDo(user, 'tablereservation', 'add')) {
    actions.push('reserve')
  }
  // Billing and ordering sit last (the main button).
  if (canDo(user, 'kot', 'add')) {
    if (live.occupancy?.state === 'dining' && live.tableSessionId != null && live.billId == null) actions.push('bill')
    if (live.occupancy?.state === 'dining' && live.tableSessionId != null) {
      if (table.layoutStatus === 'Occupied') actions.push('addItems')
    } else if (!live.occupancy && table.layoutStatus === 'Available' && live.walkInAllowed !== false && live.reservationId == null) {
      actions.push('startOrder')
    }
  }
  return actions
}

// Free tables that can take the guests of `source`.
export const shiftTargets = (tables, source) => {
  const guests = source.live.noOfPersons ?? source.live.occupancy?.noOfPersons
  return tables.filter(({ id, layoutStatus, live, people }) => id !== source.id && layoutStatus === 'Available'
    && live && !live.occupancy && live.tableSessionId == null && live.walkInAllowed !== false
    && live.reservationId == null && (!guests || people >= guests))
}
