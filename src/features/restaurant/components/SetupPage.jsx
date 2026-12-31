// Heading, filters, table and page buttons shared by the restaurant setup screens.
import { mdiDownload, mdiEyeOutline, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useState } from 'react'
import EmptyState from '../../../components/EmptyState.jsx'
import Icon from '../../../components/Icon.jsx'
import Loader from '../../../components/Loader.jsx'
import { downloadCsv, printTable } from '../../../utils/exportTable.js'
import { menuIcon } from '../../../utils/menu.js'
import { isActive } from '../utils/tableRules.js'
import StatusPill from './StatusPill.jsx'
import '../restaurant.css'

const PAGE_SIZE = 10

export default function SetupPage({ title, subtitle, what, rows, loading, error, onRetry, searchBy, filters = [], columns, summary, onAdd, onView, onEdit }) {
  const [values, setValues] = useState({})
  const [page, setPage] = useState(1)

  const change = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setPage(1)
  }
  const search = (values.search || '').trim().toLowerCase()
  const found = (rows || []).filter((row) => searchBy.some((key) => String(row[key] ?? '').toLowerCase().includes(search))
    && filters.every((filter) => !values[filter.name] || String(row[filter.name]) === values[filter.name])
    && (!values.status || String(isActive(row) ? 1 : 0) === values.status))
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const current = Math.min(page, lastPage)
  const first = (current - 1) * PAGE_SIZE
  const shown = loading ? [] : found.slice(first, first + PAGE_SIZE)

  const exportRows = () => [
    ['S.No', ...columns.map((column) => column.label), 'Status'],
    ...found.map((row, index) => [index + 1, ...columns.map((column) => column.text(row)), isActive(row) ? 'Active' : 'In-Active']),
  ]

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon(title)} size={26} /></span>
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <button type="button" className="primary-button" onClick={onAdd} disabled={!rows}><Icon path={mdiPlus} />Add {what}</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder={`Search by ${what.toLowerCase()} name`} aria-label="Search" value={values.search || ''} onChange={(event) => change('search', event.target.value)} />
          </div>
          {[...filters, { name: 'status', label: 'All statuses', choices: [['1', 'Active'], ['0', 'In-Active']] }].map((filter) => (
            <div className="input" key={filter.name}>
              <select aria-label={filter.label} value={values[filter.name] || ''} onChange={(event) => change(filter.name, event.target.value)}>
                <option value="">{filter.label}</option>
                {filter.choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          ))}
          <button type="button" className="secondary-button" onClick={() => { setValues({}); setPage(1); onRetry() }} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv(title, exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable(title, exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={onRetry}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th>{columns.map((column) => <th key={column.label}>{column.label}</th>)}<th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => (
                <tr key={row.id}>
                  <td>{first + index + 1}</td>
                  {columns.map((column) => <td key={column.label}>{column.show ? column.show(row) : column.text(row)}</td>)}
                  <td><StatusPill row={row} /></td>
                  <td className="right">
                    <button type="button" className="icon-button row-edit" onClick={() => onView(row)} aria-label="View" title="View"><Icon path={mdiEyeOutline} /></button>{' '}
                    <button type="button" className="icon-button row-edit" onClick={() => onEdit(row)} aria-label="Edit" title="Edit"><Icon path={mdiPencilOutline} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <Loader />}
          {!loading && !error && !shown.length && <EmptyState title={`No ${title} Found`} />}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {shown.length ? first + 1 : 0} to {first + shown.length} of {found.length} entries{summary && !loading ? ` · ${summary(found)}` : ''}</span>
          <button type="button" className="secondary-button" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button>
          <span className="page-number">{current}</span>
          <button type="button" className="secondary-button" disabled={current >= lastPage} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      </section>
    </div>
  )
}
