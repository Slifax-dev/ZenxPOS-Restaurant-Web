// Server calls of Expenses Entry (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

export const getExpenses = (filters, page) => post('/api/getExpenses', { ...filters, page })
export const addExpense = (expense) => post('/api/addExpense', expense)
export const cancelExpense = (id) => post('/api/cancelExpense', { id })

// For export: every page of the filtered list.
export const getAllExpenses = async (filters) => {
  const rows = []
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await getExpenses(filters, page)
    rows.push(...data.expenses)
    last = data.pagination?.lastPage || 1
  }
  return rows
}

export const getExpenseHeads = async () => {
  const heads = []
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await post('/api/getExpenseHeads', { searchStr: null, status: 1, page })
    heads.push(...data.expenseHeads)
    last = data.pagination?.lastPage || 1
  }
  return heads
}

// `date` is DD-MM-YYYY. A closed day takes no more entries.
export const isDayClosed = async (date) => Boolean((await post('/api/getDayCloseReport', { date }))?.dayClosed)
