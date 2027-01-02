export const GROUP_TYPES = [['1', 'Category'], ['2', 'Sub-Category'], ['3', 'Brand']]
export const groupTypeName = (type) => GROUP_TYPES.find(([key]) => key === type)?.[1] ?? ''

// The server uses "07:30 PM"; time inputs use "19:30".
export const toClock = (value) => {
  const found = String(value ?? '').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?$/i)
  if (!found) return ''
  const [, hours, minutes, half] = found
  const hour = half ? (Number(hours) % 12) + (half.toUpperCase() === 'PM' ? 12 : 0) : Number(hours)
  return `${String(hour).padStart(2, '0')}:${minutes}`
}
export const toTwelveHour = (clock) => {
  if (!clock) return ''
  const [hours, minutes] = clock.split(':')
  return `${String(Number(hours) % 12 || 12).padStart(2, '0')}:${minutes} ${Number(hours) >= 12 ? 'PM' : 'AM'}`
}

// Digits and one dot, never more than 100.
export const percentInput = (text) => {
  const [whole, ...rest] = text.replace(/[^0-9.]/g, '').split('.')
  const value = rest.length ? `${whole}.${rest.join('')}` : whole
  return Number(value) > 100 ? '100' : value
}
