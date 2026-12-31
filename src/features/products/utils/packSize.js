// The variant name is saved with its unit ("500 ml") and typed without it ("500").
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const text = (value) => String(value ?? '').trim()

export const withUnit = (packSize, unitName) => {
  const value = text(packSize)
  const unit = text(unitName)
  if (!value || !unit) return value
  return new RegExp(`(?:\\s|^)${escape(unit)}$`, 'i').test(value) ? value : `${value} ${unit}`
}

export const withoutUnit = (packSize, unitName) => {
  const value = text(packSize)
  const unit = text(unitName)
  return unit ? value.replace(new RegExp(`\\s*${escape(unit)}$`, 'i'), '').trim() : value
}
