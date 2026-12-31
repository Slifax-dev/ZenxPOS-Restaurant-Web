// Server calls of Table Layout and Table Reservation.
import { api } from '../../../api/client.js'
import { sortTables } from '../utils/tableRules.js'
import { getTables } from './restaurantApi.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

export const getLayout = async () => {
  const [setup, live] = await Promise.all([
    getTables(),
    post('/api/getTableLayout', { floorId: null, noofPersons: null, acOrNonac: null, status: null }),
  ])
  const floors = setup.floors.filter((floor) => Number(floor.status) === 1)
  const liveById = new Map(live.rows.map((row) => [row.tableId, row]))
  const types = new Map(setup.tableTypes.map((type) => [type.id, type]))
  const rows = setup.tables
    .filter((table) => Number(table.status) === 1 && floors.some((floor) => floor.id === table.floorId))
    .map((table) => {
      const type = types.get(table.tableTypeId)
      const now = liveById.get(table.id)
      const status = now?.statusName || 'Maintenance'
      return {
        ...table,
        live: now,
        people: Number(table.capacity ?? type?.seats) || 0,
        ac: table.acNonAc === 1 || (table.acNonAc !== 2 && Number(type?.airConditioning) === 1),
        typeName: type?.tableType,
        floorName: floors.find((floor) => floor.id === table.floorId)?.floorName,
        layoutStatus: status === 'Paid' || status === 'Cleaning' ? 'Occupied' : status,
      }
    })
  return { floors, tables: sortTables(rows, floors) }
}

export const shiftTable = (tableSessionId, toTableId) => post('/api/shiftTable', { tableSessionId, toTableId })
export const getSentOrder = (tableSessionId) => post('/api/getTableKotDetails', { tableSessionId })

export const getReservations = async () => {
  const rows = []
  let afterId = 0
  do {
    const batch = await post('/api/getReservations', { searchStr: null, reservationDate: null, status: null, afterId })
    rows.push(...batch.rows)
    afterId = batch.nextAfterId
  } while (afterId != null)
  return rows
}

export const getFreeTables = (slot) => post('/api/getAvailableReservationTables', slot)

export const findCustomer = async (mobile) => {
  const data = await post('/api/getCustomers', { searchStr: mobile, status: '', page: '', customerType: '' })
  return data.customers.find((customer) => String(customer.mobile || '').replace(/\D/g, '') === mobile)
}

// A new guest is also saved in Customers, as the app does.
const saveGuest = async ({ customerName, customerMobile }) => {
  if (await findCustomer(customerMobile)) return
  await post('/api/addCustomer', {
    customerName, mobile: customerMobile, city: '', address: '', gst: '', discount: '', customerType: 1,
    creditLimit: '', creditDays: '', outstandingAmount: '', birthday: '', anniversary: '', preferredTable: '', status: 1,
  })
}

export const saveReservation = async (values) => {
  if (values.reservationId) return post('/api/updateReservation', values)
  await saveGuest(values)
  return post('/api/createReservation', values)
}

const ACTION_URLS = {
  arrived: '/api/recordReservationArrival',
  extend: '/api/extendReservationHold',
  cancel: '/api/cancelReservation',
  noshow: '/api/markReservationNoShow',
}
export const reservationAction = (action, body) => post(ACTION_URLS[action], body)
