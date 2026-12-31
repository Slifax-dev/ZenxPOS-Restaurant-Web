// Bookings are made on the store's clock, never the computer's timezone.
const pad = (number) => String(number).padStart(2, '0')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// A moment as { date: 'YYYY-MM-DD', time: 'HH:mm' } in the store's zone.
export const storeParts = (value, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone || 'Asia/Kolkata', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(value))
  const part = (type) => parts.find((item) => item.type === type).value
  return { date: `${part('year')}-${part('month')}-${part('day')}`, time: `${pad(part('hour') % 24)}:${part('minute')}` }
}

// The server wants DD-MM-YYYY; date inputs use YYYY-MM-DD.
export const serverDate = (date) => date.split('-').reverse().join('-')

export const prettyTime = (time) => {
  const [hour, minute] = time.split(':').map(Number)
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`
}

export const dayLabel = (date, today) => {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86400000)
  const names = { 0: 'Today', 1: 'Tomorrow', [-1]: 'Yesterday' }
  const [year, month, day] = date.split('-').map(Number)
  return names[days] ?? `${pad(day)} ${MONTHS[month - 1]} ${year}`
}

export const momentLabel = (value, timeZone) => {
  if (!value) return ''
  const { date, time } = storeParts(value, timeZone)
  return `${dayLabel(date, storeParts(Date.now(), timeZone).date)}, ${prettyTime(time)}`
}

// 15 minutes after the later of now and `value`, for extending a hold.
export const laterBy15 = (value) => new Date(Math.max(Date.now(), Date.parse(value)) + 15 * 60000).toISOString()
