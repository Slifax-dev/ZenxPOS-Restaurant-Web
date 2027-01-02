// The server sends and expects dates as DD-MM-YYYY; date inputs use YYYY-MM-DD.
export const toIso = (value) => {
  const text = String(value ?? '').trim()
  const dmy = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/)
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  return text.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? ''
}
export const toDmy = (iso) => (iso ? iso.split('-').reverse().join('-') : '')
export const nextDay = (iso) => (iso ? new Date(Date.parse(iso) + 86_400_000).toISOString().slice(0, 10) : undefined)

export const discountLabel = (coupon) => {
  if (Number(coupon.discountPercentage) > 0) return `${Number(coupon.discountPercentage)}% off`
  if (Number(coupon.discountValue) > 0) return `₹${Number(coupon.discountValue)} off`
  return '-'
}

export const VALIDATION_MODES = [['1', 'Calendar'], ['2', 'Rolling']]
export const ELIGIBILITY = [['all', 'All Customers'], ['selected', 'Selected Customers'], ['segments', 'Customer Segments']]
export const SEGMENTS = [[1, 'Regular Customers'], [2, 'VIP Customers']]

// Only Rolling mode locks the coupon, for as long as its usage type says (once, daily, weekly, monthly).
export const lockDaysFor = (usageTypeId, mode) => (mode === '2' ? { 1: '1', 2: '1', 3: '7', 4: '30' }[usageTypeId] ?? '' : '')

export const rupees = (value) => {
  const amount = Number(value)
  if (value === null || value === undefined || value === '' || Number.isNaN(amount)) return '-'
  return `₹${amount % 1 === 0 ? amount : amount.toFixed(2)}`
}
