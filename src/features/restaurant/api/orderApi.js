// Server calls of the KOT Orders screen.
import { api } from '../../../api/client.js'
import { toMenuItem, toOrderTable, toVariant } from '../utils/orderRules.js'

const read = (response) => {
  if (!response.data?.success) throw response.data
  return response.data.data
}
const post = async (url, body) => read(await api.post(url, body))

// `now` is the server's clock, used to decide when a reservation can check in.
export const getOrderTables = async () => {
  const response = await api.post('/api/getTableLayout', { floorId: null, noofPersons: null, acOrNonac: null, status: null })
  const rows = read(response).rows.filter((row) => row.status !== 4).map(toOrderTable)
  rows.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  return { tables: rows, now: Date.parse(response.headers.date) || Date.now() }
}

export const getCategories = async () => {
  const data = read(await api.get('/api/getCategoriesForKot', { params: { includeTotal: 1, kotOnly: 1 } }))
  const rows = Array.isArray(data) ? data : data.rows
  return [{ id: null, categoryName: 'All', productCount: data.totalProductCount }, ...rows]
}

export const getMenu = async (search, categoryId) => {
  const rows = await post('/api/getProductsForKot', {
    searchStr: search || null, categoryId, subCategoryId: null, includeHotKeys: true, kotOnly: true,
  })
  return rows.map(toMenuItem)
}

export const getVariants = async (productId) => (await post('/api/getProductVariantsForKot', { productId })).map(toVariant)

export const getWaiters = async () => {
  const data = await post('/api/getTableWaiters', {})
  return data?.rows ?? data ?? []
}

export const startTable = (order) => post('/api/createTableSession', order)
export const addToTable = (order) => post('/api/addMoreItems', order)
export const checkInTable = (reservationId) => post('/api/checkInReservation', { reservationId, arrivalConfirmed: true, items: [] })
