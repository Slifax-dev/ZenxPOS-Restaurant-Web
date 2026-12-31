// Server calls of closing a table bill (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body = {}) => {
  const response = await api.post(url, body)
  if (!response.data?.success) throw response.data
  return response.data.data
}

const getPaymentModes = async () => {
  const modes = []
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await post('/api/getPaymentModes', { searchStr: null, status: 1, page })
    modes.push(...data.paymentModes)
    last = data.pagination?.lastPage ?? 1
  }
  return modes
}

// Builds the temporary bill from the table's KOTs, then reads everything the bill needs.
export const openTableBill = async (tableId, tableSessionId) => {
  await post('/api/addToTemp', { tableId, tableSessionId })
  const [rows, settings, modes] = await Promise.all([
    post('/api/getKotTempBillItems'),
    api.get('/api/getBillingSettings').then((response) => {
      if (!response.data?.success) throw response.data
      return response.data.data
    }),
    getPaymentModes(),
  ])
  const customerId = rows.find((row) => row.customer_id)?.customer_id
  const quote = customerId ? await post('/api/getKotCustomerDiscount', { customerId: Number(customerId), tableSessionId }) : null
  return { rows, settings, modes, quote }
}

export const saveTableBill = (bill) => post('/api/saveTableBill', bill)
export const clearTableBill = () => post('/api/KotClearTempBill')
