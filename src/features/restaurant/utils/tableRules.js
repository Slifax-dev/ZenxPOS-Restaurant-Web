// Names, codes and choices, the same as the mobile app's.
export const FLOOR_TYPES = [['indoor', 'Indoor'], ['outdoor', 'Outdoor'], ['rooftop', 'Rooftop'], ['private', 'Private dining']]
export const AC_CHOICES = [[true, 'AC'], [false, 'Non-AC']]
export const STATUS_CHOICES = [[true, 'Active', 'on'], [false, 'In-Active', 'off']]
export const MAX_SEATS = 20
export const MAX_BULK_TABLES = 30

export const isActive = (row) => Number(row.status) === 1
export const sameText = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
export const floorTypeLabel = (type) => FLOOR_TYPES.find(([value]) => value === type)?.[1] ?? 'Indoor'
export const seatsLabel = (seats) => `${Number(seats) || 0} ${Number(seats) === 1 ? 'seat' : 'seats'}`

export const suggestCode = (name) => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length === 1 ? words[0].slice(0, 2) : words.map((word) => word[0]).join('')
  return letters.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase()
}

// "GF12" -> ["gf", 12], so GF2 sorts before GF10.
const nameParts = (name) => {
  const text = String(name ?? '').trim().toLowerCase()
  const match = text.match(/^(.*?)(\d+)$/)
  return match ? [match[1], Number(match[2])] : [text, -1]
}

export const sortTables = (tables, floors) => {
  const order = new Map(floors.map((floor, index) => [floor.id, index]))
  return [...tables].sort((a, b) => {
    const byFloor = (order.get(a.floorId) ?? 999) - (order.get(b.floorId) ?? 999)
    if (byFloor) return byFloor
    const [textA, numberA] = nameParts(a.tableName)
    const [textB, numberB] = nameParts(b.tableName)
    return textA.localeCompare(textB) || numberA - numberB
  })
}

// The next free names on a floor: floor code and the next numbers, e.g. GF9, GF10.
export const nextTableNames = (floor, tables, howMany) => {
  if (!floor) return []
  const prefix = String(floor.floorCode || 'T').toUpperCase()
  const onFloor = tables.filter((table) => table.floorId === floor.id)
  const used = new Set(onFloor.map((table) => String(table.tableName).trim().toLowerCase()))
  let number = 1
  for (const table of onFloor) {
    const [text, value] = nameParts(table.tableName)
    if (text === prefix.toLowerCase() && value >= number) number = value + 1
  }
  const names = []
  for (; names.length < howMany; number += 1) {
    if (!used.has(`${prefix}${number}`.toLowerCase())) names.push(`${prefix}${number}`)
  }
  return names
}
