// Labels and sentences for complimentary rules. Dates here are YYYY-MM-DD.
import { daysUntil, storeFormat } from '../../../utils/format.js'

export const REASONS = [['celebration', 'Birthday / Celebration'], ['recovery', 'Service recovery'], ['staff', 'Staff meal'], ['vip', 'VIP / Owner guest'], ['promotion', 'Promotion'], ['other', 'Other']]
export const ORDER_TYPES = [['all', 'All order types'], ['dine-in', 'Dine-in'], ['takeaway', 'Takeaway'], ['delivery', 'Delivery']]
export const TYPES = [['item', 'Free item'], ['bill', 'Full bill comp']]

const labelOf = (list, value) => list.find(([key]) => String(key) === String(value))?.[1] || '-'
const rupees = (value) => {
  const number = Number(value) || 0
  return `₹${number % 1 === 0 ? number : number.toFixed(2)}`
}

export const isBill = (row) => row?.type === 'bill'
export const typeLabel = (row) => (isBill(row) ? 'Full bill' : 'Free item')
export const reasonLabel = (row) => labelOf(REASONS, row.reason)
export const orderTypeLabel = (row) => labelOf(ORDER_TYPES, row.orderType)

export const givesLabel = (row, categories, menuItems) => {
  if (isBill(row)) return 'Full bill'
  if (row.itemId == null) return `Any ${categories.find((category) => String(category.value ?? category.id) === String(row.categoryId))?.label || '-'} item`
  return menuItems.find((item) => String(item.id) === String(row.itemId))?.productName || 'Item not found'
}

export const limitLabel = (row) => {
  if (isBill(row)) return Number(row.maxBillValue) > 0 ? `Up to ${rupees(row.maxBillValue)}` : 'No cap'
  return `${Number(row.maxQuantity) || 1} per bill`
}

export const prettyDate = (iso, timeZone) => (iso ? storeFormat(`${iso.slice(0, 10)}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' }) : '')

export const validity = (row, timeZone) => {
  if (!row.validFrom && !row.validTo) return { text: 'Always' }
  const text = row.validTo ? `Till ${prettyDate(row.validTo, timeZone)}` : `From ${prettyDate(row.validFrom, timeZone)}`
  if (row.validTo && daysUntil(row.validTo, timeZone) < 0) return { text, hint: 'Expired', tone: 'expired' }
  if (row.validFrom && daysUntil(row.validFrom, timeZone) > 0) {
    return { text, hint: row.validTo ? `Starts ${prettyDate(row.validFrom, timeZone)}` : 'Not started', tone: 'soon' }
  }
  return { text }
}

// One plain sentence that explains the whole rule.
export const summaryText = (row, categories, menuItems) => {
  const what = isBill(row)
    ? `Makes the full bill free${Number(row.maxBillValue) > 0 ? `, up to ${rupees(row.maxBillValue)}` : ''}`
    : `Gives up to ${Number(row.maxQuantity) || 1} × ${givesLabel(row, categories, menuItems)} free per bill`
  const where = row.orderType === 'all' ? 'on all order types' : `on ${orderTypeLabel(row).toLowerCase()} orders`
  return `${what} ${where}. ${row.approvalRequired ? 'Manager approval is needed.' : 'No approval is needed.'}`
}
