// Every field of the records, like the app's export button.
const IGNORED = new Set(['trash', 'createdAt', 'updatedAt', 'created_at', 'updated_at'])
const heading = (key) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, (first) => first.toUpperCase())

export const rawRows = (records) => {
  const keys = [...new Set(records.flatMap((record) => Object.keys(record)))].filter((key) => !IGNORED.has(key))
  return [keys.map(heading), ...records.map((record) => keys.map((key) => {
    const value = record[key]
    return value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : value
  }))]
}
