// The line under a table: what is happening there and until when.
import { dayLabel, prettyTime, storeParts } from './storeTime.js'

export const tableNote = (table, timeZone) => {
  const { occupancy, nextReservation: booking } = table.live || {}
  if (table.layoutStatus === 'Maintenance') return 'Not in service'
  if (table.layoutStatus === 'Ready to Bill') return 'Bill ready'
  if (occupancy?.state === 'cleaning') return 'Cleaning now'
  if (occupancy?.state === 'paid_occupied') return 'Paid · still seated'
  if (occupancy?.overrun) return 'Over dining time'
  if (occupancy?.expectedAvailableAt) return `Free by ${prettyTime(storeParts(occupancy.expectedAvailableAt, timeZone).time)}`
  if (booking?.waiting) return 'Guest is waiting'
  if (booking) {
    const { date, time } = storeParts(booking.at, timeZone)
    const today = storeParts(Date.now(), timeZone).date
    return `Booked ${date === today ? '' : `${dayLabel(date, today)}, `}${prettyTime(time)}`
  }
  return table.layoutStatus === 'Available' ? 'Ready for guests' : 'Click to view details'
}
