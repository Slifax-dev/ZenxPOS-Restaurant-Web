// /m/complimentary: rules for free items and bills staff can give.
import PromoPager from './components/PromoPager.jsx'
import { mdiDownload, mdiEyeOutline, mdiFilterRemoveOutline, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import noResults from '../../assets/images/SearchingNoItemsSmall.png'
import noRules from '../../assets/images/NoComplimentarySmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import useLoad from '../restaurant/hooks/useLoad.js'
import { getComplimentary } from './api/complimentaryApi.js'
import ComplimentaryForm from './components/ComplimentaryForm.jsx'
import ComplimentaryView from './components/ComplimentaryView.jsx'
import { givesLabel, limitLabel, orderTypeLabel, REASONS, reasonLabel, typeLabel, TYPES, validity } from './utils/complimentaryRules.js'
import { toDmy } from './utils/couponRules.js'
import './promotions.css'
import './complimentary.css'

const PAGE_SIZE = 10
const NO_FILTERS = { search: '', type: '', reason: '', status: '' }
const FILTERS = [
  { name: 'type', label: 'All types', choices: TYPES },
  { name: 'reason', label: 'All reasons', choices: REASONS },
  { name: 'status', label: 'All statuses', choices: [['1', 'Active'], ['0', 'In-Active']] },
]
const date = (value) => toDmy(value?.slice(0, 10)) || '-'

export default function ComplimentaryPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const { data, loading, error, reload } = useLoad(getComplimentary)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [viewing, setViewing] = useState(null)

  const categories = data?.categories ?? []
  const menuItems = data?.menuItems ?? []
  const gives = (row) => givesLabel(row, categories, menuItems)
  const search = filters.search.trim().toLowerCase()
  const found = loading || error ? [] : (data?.rows ?? []).filter((row) => (!search || `${row.name} ${gives(row)}`.toLowerCase().includes(search))
    && (!filters.type || row.type === filters.type)
    && (!filters.reason || row.reason === filters.reason)
    && (!filters.status || String(row.status) === filters.status))
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const current = Math.min(page, lastPage)
  const first = (current - 1) * PAGE_SIZE
  const shown = found.slice(first, first + PAGE_SIZE)
  const filtered = Object.values(filters).some(Boolean)

  const change = (name, value) => { setFilters((before) => ({ ...before, [name]: value })); setPage(1) }
  const reset = () => { setFilters(NO_FILTERS); setPage(1) }
  const add = () => setEditing({ record: null })
  const edit = (record) => { setViewing(null); setEditing({ record }) }

  const exportRows = () => [
    ['S.No', 'Name', 'Reason', 'Type', 'Gives', 'Limit', 'Order Type', 'Valid From', 'Valid Till', 'Approval', 'Status'],
    ...found.map((row, index) => [index + 1, row.name, reasonLabel(row), typeLabel(row), gives(row), limitLabel(row), orderTypeLabel(row), date(row.validFrom), date(row.validTo), row.approvalRequired ? 'Required' : 'Not required', Number(row.status) === 1 ? 'Active' : 'In-Active']),
  ]

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Complimentary')} size={26} /></span>
        <div>
          <h1>Complimentary</h1>
          <p>Rules for free items and bills staff can give</p>
        </div>
        <button type="button" className="primary-button" onClick={add} disabled={!data}><Icon path={mdiPlus} />New Complimentary</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by name or item" aria-label="Search" value={filters.search} onChange={(event) => change('search', event.target.value)} />
          </div>
          {FILTERS.map((filter) => (
            <div className="input" key={filter.name}>
              <select aria-label={filter.label} value={filters[filter.name]} onChange={(event) => change(filter.name, event.target.value)}>
                <option value="">{filter.label}</option>
                {filter.choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          ))}
          {filtered && <button type="button" className="secondary-button" onClick={reset}><Icon path={mdiFilterRemoveOutline} />Reset</button>}
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!found.length} onClick={() => downloadCsv('Complimentary', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!found.length} onClick={() => printTable('Complimentary', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Complimentary</th><th>Type</th><th>Gives</th><th>Limit</th><th>Validity</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const till = validity(row, timeZone)
                return (
                  <tr key={row.id}>
                    <td>{first + index + 1}</td>
                    <td><button type="button" className="cp-name" onClick={() => setViewing(row)}><b>{row.name || '-'}</b><small>{reasonLabel(row)}</small></button></td>
                    <td>{typeLabel(row)}</td>
                    <td>{gives(row)}</td>
                    <td><span className="pr-chip">{limitLabel(row)}</span></td>
                    <td className={till.tone ? `pr-${till.tone}` : undefined}>{till.text}{till.hint && <small className="pr-till">{till.hint}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" onClick={() => setViewing(row)} aria-label={`View ${row.name}`} title="View"><Icon path={mdiEyeOutline} /></button>{' '}
                      <button type="button" className="icon-button row-edit" onClick={() => edit(row)} aria-label={`Edit ${row.name}`} title="Edit"><Icon path={mdiPencilOutline} /></button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <Loader text="Loading complimentary rules…" />}
          {!loading && !error && !shown.length && (
            <>
              <EmptyState image={filtered ? noResults : noRules} title={filtered ? 'No complimentary rules match these filters' : 'No complimentary rules yet'} hint={filtered ? 'Try a different name, type, reason or status.' : 'Add a rule for the free items or bills your staff are allowed to give.'} />
              <div className="cp-empty-action">
                {filtered
                  ? <button type="button" className="secondary-button" onClick={reset}><Icon path={mdiFilterRemoveOutline} size={16} />Reset filters</button>
                  : <button type="button" className="primary-button" onClick={add}><Icon path={mdiPlus} />New Complimentary</button>}
              </div>
            </>
          )}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {shown.length ? first + 1 : 0} to {first + shown.length} of {found.length} entries</span>
          <PromoPager page={current} lastPage={lastPage} onPage={setPage} />
        </div>
      </section>

      {viewing && <ComplimentaryView row={viewing} categories={categories} menuItems={menuItems} timeZone={timeZone} onClose={() => setViewing(null)} onEdit={() => edit(viewing)} />}
      {editing && <ComplimentaryForm record={editing.record} categories={categories} menuItems={menuItems} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setPage(1); reload() }} />}
    </div>
  )
}
