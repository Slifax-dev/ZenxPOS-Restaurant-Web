export const money = (value, digits = 2) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`

// Times are shown on the store's clock, never the computer's timezone.
export const storeFormat = (value, timeZone, options) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  try {
    return new Intl.DateTimeFormat('en-IN', { timeZone: timeZone || 'Asia/Kolkata', ...options }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-IN', options).format(date)
  }
}

// Whole days from today (store calendar) to a YYYY-MM-DD / ISO date.
export const daysUntil = (value, timeZone) => {
  const target = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!target) return null
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'Asia/Kolkata' }).format(new Date())
  return Math.round((Date.parse(target[0]) - Date.parse(today)) / 86_400_000)
}
