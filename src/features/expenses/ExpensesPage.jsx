// Expenses Entry: the list with filters on the left, a new entry on the right.
import { mdiCashRemove, mdiCloseCircleOutline, mdiDownload, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noExpenses from '../../assets/empty/NoExpensesHeadSmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import ConfirmDialog from '../restaurant/components/orders/ConfirmDialog.jsx'
import { serverDate, storeParts } from '../restaurant/utils/storeTime.js'
import { cancelExpense, getAllExpenses, getExpenseHeads, getExpenses, isDayClosed } from './api/expenseApi.js'
import ExpenseForm from './components/ExpenseForm.jsx'
import { canExpense, nextDay, statusName, TYPES } from './utils.js'
import './expenses.css'

const NO_FILTERS = { type: '', head: '', status: '', from: '', to: '' }
const toRequest = ({ type, head, status, from, to }) => ({
  expenseType: type ? Number(type) : null,
  expenseHeadId: head ? Number(head) : null,
  status: status === '' ? null : Number(status),
  fromDate: from ? serverDate(from) : null,
  toDate: to ? serverDate(to) : null,
})

export default function ExpensesPage() {
  const user = useSelector((state) => state.auth.user)
  const [draft, setDraft] = useState(NO_FILTERS)
  const [query, setQuery] = useState({ filters: NO_FILTERS, page: 1 })
  const [result, setResult] = useState({})
  const [heads, setHeads] = useState([])
  const [closed, setClosed] = useState(false)
  const [cancelling, setCancelling] = useState(null)
  const today = storeParts(new Date(), user?.timeZone).date

  useEffect(() => {
    getExpenseHeads().then(setHeads).catch((failure) => showToast('error', 'Could not load expense heads', errorText(failure)))
  }, [])

  useEffect(() => {
    isDayClosed(serverDate(today)).then(setClosed).catch((failure) => console.warn('Day close status unavailable:', failure))
  }, [today])

  useEffect(() => {
    let live = true
    getExpenses(toRequest(query.filters), query.page)
      .then((data) => live && setResult({ query, rows: data.expenses, pagination: data.pagination }))
      .catch((failure) => live && setResult({ query, rows: [], error: errorText(failure, 'Could not load expenses.') }))
    return () => { live = false }
  }, [query])

  const loading = result.query !== query
  const rows = loading ? [] : result.rows
  const total = result.pagination?.totalRecords ?? rows.length
  const first = (query.page - 1) * (result.pagination?.perPage || 10)
  const lastPage = result.pagination?.lastPage || 1
  const reload = (page = query.page) => setQuery({ ...query, page })

  const set = (name, value) => setDraft((current) => ({ ...current, [name]: value }))
  const search = (event) => {
    event.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) return showToast('error', 'Check the dates', 'From date must be on or before the To date.')
    return setQuery({ filters: draft, page: 1 })
  }
  const reset = () => { setDraft(NO_FILTERS); setQuery({ filters: NO_FILTERS, page: 1 }) }

  const exportAll = async (write) => {
    try {
      const all = await getAllExpenses(toRequest(query.filters))
      write('Expenses', [
        ['S.No', 'Receipt', 'Date', 'Expense Head', 'Type', 'Amount', 'Remarks', 'Status'],
        ...all.map((row, index) => [index + 1, row.receiptNum, row.transactionDate, row.expenseHeadName, TYPES[row.expenseType], row.amount, row.remarks, statusName(row)]),
      ])
    } catch (failure) {
      showToast('error', 'Could not export', errorText(failure))
    }
  }

  const confirmCancel = async () => {
    const { id } = cancelling
    setCancelling(null)
    try {
      await cancelExpense(id)
      showToast('success', 'Success', 'Expense cancelled successfully.')
      reload()
    } catch (failure) {
      showToast('error', 'Could not cancel the expense', errorText(failure))
    }
  }

  return (
    <div className="master ex-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Expenses Entry')} size={26} /></span>
        <div>
          <h1>Expenses Entry</h1>
          <p>Record and review money in and out</p>
        </div>
      </div>

      <div className="ex-body">
        <section className="panel">
          <form className="master-filters" onSubmit={search}>
            <div className="input">
              <select aria-label="Type" value={draft.type} onChange={(event) => set('type', event.target.value)}>
                <option value="">All types</option>
                <option value="1">In</option>
                <option value="2">Out</option>
              </select>
            </div>
            <div className="input">
              <select aria-label="Expense head" value={draft.head} onChange={(event) => set('head', event.target.value)}>
                <option value="">All heads</option>
                {heads.map((head) => <option key={head.id} value={head.id}>{head.expenseHead}</option>)}
              </select>
            </div>
            <div className="input">
              <select aria-label="Status" value={draft.status} onChange={(event) => set('status', event.target.value)}>
                <option value="">Both</option>
                <option value="1">Active</option>
                <option value="0">Cancelled</option>
              </select>
            </div>
            <label className="input ex-date"><span>From</span><input type="date" value={draft.from} max={draft.to || undefined} onChange={(event) => set('from', event.target.value)} /></label>
            <label className="input ex-date"><span>To</span><input type="date" value={draft.to} min={draft.from || undefined} onChange={(event) => set('to', event.target.value)} /></label>
            <button type="submit" className="primary-button">Search</button>
            <button type="button" className="secondary-button" onClick={reset} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
            <span className="master-export">
              <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => exportAll(downloadCsv)}><Icon path={mdiDownload} />CSV</button>
              <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => exportAll(printTable)}><Icon path={mdiPrinterOutline} />PDF</button>
            </span>
          </form>

          {!loading && result.error && <p className="error-box" role="alert">{result.error}<button type="button" className="retry" onClick={() => reload()}>Retry</button></p>}

          <div className="table-wrap">
            <table>
              <thead><tr><th>S.No</th><th>Date</th><th>Expense Head</th><th>In/Out</th><th>Amount</th><th>Remarks</th><th>Status</th><th className="right">Actions</th></tr></thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id}>
                    <td>{first + index + 1}</td>
                    <td>{row.transactionDate}</td>
                    <td>{row.expenseHeadName || '-'}</td>
                    <td><span className={`status ${row.expenseType === 1 ? 'completed' : 'cancelled'}`}>{TYPES[row.expenseType]}</span></td>
                    <td><b>₹{Number(row.amount).toLocaleString('en-IN')}</b></td>
                    <td className="ex-remarks" title={row.remarks}>{row.remarks || '-'}</td>
                    <td><span className={`status ${Number(row.status) === 1 ? 'completed' : 'cancelled'}`}>{statusName(row)}</span></td>
                    <td className="right">
                      {Number(row.status) === 1 && <button type="button" className="icon-button row-edit ex-cancel" disabled={!canExpense(user, 'edit')} onClick={() => setCancelling(row)} aria-label="Cancel expense" title="Cancel"><Icon path={mdiCloseCircleOutline} /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {loading && <Loader />}
            {!loading && !rows.length && !result.error && <EmptyState image={noExpenses} title="No Expenses Found" />}
          </div>

          <div className="master-footer">
            <span className="muted">Showing {rows.length ? first + 1 : 0} to {first + rows.length} of {total} entries</span>
            <button type="button" className="secondary-button" disabled={loading || query.page <= 1} onClick={() => reload(query.page - 1)}>Previous</button>
            <span className="page-number">{query.page}</span>
            <button type="button" className="secondary-button" disabled={loading || query.page >= lastPage} onClick={() => reload(query.page + 1)}>Next</button>
          </div>
        </section>

        <ExpenseForm heads={heads} today={today} minDate={closed ? nextDay(today) : undefined} disabled={!canExpense(user, 'add')} onSaved={() => reload(1)} />
      </div>

      {cancelling && (
        <ConfirmDialog
          icon={mdiCashRemove} title="Cancel Expense" text="Are you sure you want to cancel the expense entry?" yes="Yes, Cancel"
          onYes={confirmCancel} onClose={() => setCancelling(null)}
        />
      )}
    </div>
  )
}
