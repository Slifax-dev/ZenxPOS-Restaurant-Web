// Menu, combo and cart rules of KOT Orders (same as the mobile app).
const imageUrl = (path) => (!path || /^https?:\/\//i.test(path) ? path : `/${path.replace(/^\/+/, '')}`)

export const toOrderTable = (row) => ({
  id: row.tableId,
  name: row.tableName,
  code: row.tableCode,
  floor: row.floorName || 'Unassigned',
  capacity: Number(row.capacity) || 0,
  ac: row.acOrNonAc === 1,
  status: row.statusName,
  sessionId: row.occupancy?.state === 'dining' ? row.tableSessionId : null,
  reservationId: row.reservationId,
  occupancy: row.occupancy,
  booking: row.nextReservation,
  walkInAllowed: row.walkInAllowed,
})

// A new walk-in order can be started here.
export const canWalkIn = (table) => !table.occupancy && table.walkInAllowed !== false && !table.reservationId
export const canOrder = (table) => Boolean(table.sessionId) || canWalkIn(table)

// Add-ons are picked the same way as an optional combo group.
const pickerDefinition = (row) => {
  if (row.combo || !row.addOns?.length) return row.combo
  return {
    id: 0,
    basePrice: Number(row.dineInPrice),
    fixed: [],
    groups: [{
      id: 1, name: 'Add-ons', min: 0, max: row.addOns.length,
      options: row.addOns.map((addOn) => ({ variantId: addOn.id, name: addOn.name, extraPrice: Number(addOn.price), quantity: 1 })),
    }],
  }
}

export const toVariant = (row) => ({
  code: row.variantId,
  name: row.packSize,
  combo: pickerDefinition(row),
  price: Number(row.combo?.basePrice ?? row.dineInPrice),
})

export const toMenuItem = (row) => {
  const variants = row.variants?.map(toVariant)
  return {
    id: row.productId,
    name: row.productFullName || row.productShortName,
    type: row.dietaryType === 'non_veg' ? 'nonveg' : row.dietaryType,
    image: imageUrl(row.image),
    unit: row.packSize || row.unitTypeName,
    price: variants?.length > 1 ? Math.min(...variants.map((variant) => variant.price)) : Number(row.combo?.basePrice ?? row.dineInPrice),
    variants,
  }
}

export const partLabel = (part) => [part.name, part.packSize].filter(Boolean).join(' · ')
const describeParts = (parts) => parts.map((part) => (part.quantity > 1 ? `${part.quantity} × ` : '') + partLabel(part)).join(', ')

// What the chosen options cost and contain; `picks` are { groupId, variantId }.
export const comboChoice = (variant, picks) => {
  const { id, fixed, groups, basePrice } = variant.combo
  const parts = [...fixed]
  const selection = { id, picks: [] }
  let valid = true
  for (const group of groups) {
    const chosen = group.options.filter((option) => picks.some((pick) => pick.groupId === group.id && pick.variantId === option.variantId))
    if (chosen.length < group.min || chosen.length > group.max) valid = false
    for (const option of chosen) {
      parts.push(option)
      selection.picks.push({ groupId: group.id, variantId: option.variantId })
    }
  }
  // A plain item with no add-on picked is just the normal item.
  if (id === 0 && !parts.length) return { valid, price: Number(basePrice), key: String(variant.code) }
  const price = parts.reduce((sum, part) => sum + Math.round(part.extraPrice * 100), Math.round(basePrice * 100)) / 100
  const key = JSON.stringify([variant.code, selection, price, parts.map((part) => [part.variantId, part.quantity])])
  return { valid, price, key, selection, description: describeParts(parts) }
}

export const cartLine = (item, variant, choice) => ({
  key: choice?.key ?? String(variant.code),
  productId: item.id,
  variantId: variant.code,
  name: item.name,
  type: item.type,
  variantName: choice?.description ? [variant.name, choice.description].filter(Boolean).join(' / ') : variant.name || item.unit,
  price: choice?.price ?? variant.price,
  combo: choice?.selection,
  note: '',
})

// Adds `change` (+/-) of a line; a line that reaches zero leaves the cart.
export const changeCart = (cart, line, change) => {
  const found = cart.some((row) => row.key === line.key)
  const rows = found ? cart.map((row) => (row.key === line.key ? { ...row, qty: row.qty + change } : row)) : [...cart, { ...line, qty: change }]
  return rows.filter((row) => row.qty > 0)
}

// The kitchen ticket the server asks us to print after a KOT, or null.
export const kitchenTicket = (printEvent) => {
  if (!printEvent?.printing?.kitchen) return null
  const { kot, waiterName, tableName } = printEvent
  const items = kot.items.map((item) => {
    const parts = item.combo?.parts?.map((part) => `${part.quantity * item.qty} x ${[part.name, part.packSize].filter(Boolean).join(' - ')}`) ?? []
    return {
      name: [item.productFullName, item.packSize].filter(Boolean).join(' · '),
      qty: item.qty,
      note: [...parts, item.remarks].filter(Boolean).join('\n'),
      status: item.itemStatus,
    }
  })
  return { title: tableName ? `Table ${tableName}` : '', kot: { kotNo: kot.kotNo, createdAt: kot.createdAt, waiter: waiterName, note: kot.remarks, items } }
}

// Puts an edited line where the old one was; two identical lines become one.
export const replaceLine = (cart, oldKey, line, qty) => {
  const old = cart.find((row) => row.key === oldKey)
  const twin = cart.find((row) => row.key === line.key && row.key !== oldKey)
  const next = { ...line, note: old?.note || twin?.note || '', qty: qty + (twin?.qty ?? 0) }
  return cart.filter((row) => row !== twin).map((row) => (row.key === oldKey ? next : row))
}

export const orderItems = (cart) => cart.map((row) => ({
  ...(row.combo ? { combo: row.combo } : {}),
  productId: row.productId, variantId: row.variantId, qty: row.qty, price: row.price, remarks: row.note || null,
}))
