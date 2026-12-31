// Server calls of the restaurant screens.
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

// Lists come a page at a time, so read every page.
const everyPage = async (url, keys, filters = {}) => {
  const rows = keys.map(() => new Map())
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await post(url, { ...filters, page })
    keys.forEach((key, index) => data[key].forEach((row) => rows[index].set(row.id, row)))
    last = data.pagination?.lastPage || 1
  }
  return rows.map((map) => [...map.values()])
}

const NO_SEARCH = { searchStr: null, status: null }

export const getTableTypes = async () => (await everyPage('/api/getTableTypes', ['tableTypes'], NO_SEARCH))[0]
export const getFloors = async () => (await everyPage('/api/getFloors', ['floors'], NO_SEARCH))[0]
export const getTables = async () => {
  const [[floors, tableTypes], [tables]] = await Promise.all([
    everyPage('/api/getTableOptions', ['floors', 'tableTypes']),
    everyPage('/api/getTables', ['tables'], { ...NO_SEARCH, floorId: null }),
  ])
  return { floors, tableTypes, tables }
}

export const saveTableType = (values) => post(values.id ? '/api/updateTableType' : '/api/addTableType', values)
export const saveFloor = (values) => post(values.id ? '/api/updateFloor' : '/api/addFloor', values)
export const saveTables = (rows) => {
  if (rows[0].id) return post('/api/updateTable', rows[0])
  return rows.length === 1 ? post('/api/addTable', rows[0]) : post('/api/addTables', { tables: rows })
}
