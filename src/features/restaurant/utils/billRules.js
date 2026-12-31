// Bill totals and payment rules. They must match the server, or it rejects the bill.
const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100
const sum = (rows, pick) => rows.reduce((total, row) => total + (Number(pick(row)) || 0), 0)

export const billTotals = ({ rows, settings, quote }, charge) => {
  const subtotal = sum(rows, (row) => row.amount)
  const extraDiscount = Number(quote?.amount) || 0
  const discount = sum(rows, (row) => row.discount_amount) + extraDiscount
  const gst = extraDiscount > 0 ? sum(quote.lines, (line) => line.tax) : sum(rows, (row) => row.gst_amount)
  const exclusive = Number(settings?.exclusiveGstBilling) === 1
  const extra = Math.max(Number(charge) || 0, 0)
  const raw = subtotal - discount + (exclusive ? gst : 0) + extra
  const total = round2(raw)
  return { subtotal, discount: round2(discount), gst: round2(gst), exclusive, extra, total, roundOff: total - raw }
}

export const isCash = (mode) => String(mode?.paymentMode ?? '').toLowerCase().includes('cash')

// `amounts` is what was typed per mode; null means "everything in the selected mode".
export const payment = (totals, modes, selectedId, amounts) => {
  const selected = modes.find((mode) => mode.id === selectedId) ?? modes.find(isCash) ?? modes[0]
  const typed = (mode) => (amounts ? Number(amounts[mode.id]) || 0 : 0)
  const hasCash = amounts ? modes.some((mode) => isCash(mode) && typed(mode) > 0) : isCash(selected)
  const cashRound = hasCash && Math.round(totals.total) > 0 ? round2(Math.round(totals.total) - totals.total) : 0
  const payable = round2(totals.total + cashRound)
  const entries = modes.map((mode) => ({ mode, amount: amounts ? typed(mode) : mode === selected ? payable : 0 }))
  const paid = round2(sum(entries, (entry) => entry.amount))
  const due = Math.max(0, round2(payable - paid))
  const refundable = sum(entries.filter(({ mode }) => isCash(mode) && Number(mode.allowChange) === 1), (entry) => entry.amount)
  const over = Math.max(0, round2(paid - payable))
  const change = Math.min(over, refundable)

  let left = change
  const rows = entries.map(({ mode, amount }) => {
    const refunded = isCash(mode) && Number(mode.allowChange) === 1 ? Math.min(amount, left) : 0
    left = round2(left - refunded)
    return { paymentModeId: Number(mode.id), amount: round2(amount - refunded) }
  }).filter((row) => row.amount > 0)
  // A bill of zero still names a payment mode.
  if (!rows.length && payable === 0 && selected) rows.push({ paymentModeId: Number(selected.id), amount: 0 })

  return {
    selected, entries, payable, due, change, rows,
    roundOffValue: Number((totals.roundOff + cashRound).toFixed(3)),
    problem: !selected ? 'No payment mode is set up.' : due > 0 ? 'Some amount is still due.' : over > refundable ? 'Only cash with change can be paid above the total.' : '',
  }
}

export const billRequest = (tableSessionId, data, totals, paying) => {
  const gifts = data.rows.filter((row) => row.productOfferGift)
    .map(({ productOfferGift: { productId, variantId, freeQty } }) => ({ productId, variantId, freeQty }))
  return {
    tableSessionId,
    totalAmount: paying.payable,
    roundOffValue: paying.roundOffValue,
    additionalCharges: totals.extra,
    payment: paying.rows,
    productOfferGifts: gifts,
    ...(data.quote ? { applyCustomerDiscount: true } : {}),
  }
}
