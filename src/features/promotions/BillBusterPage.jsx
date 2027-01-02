// /m/bill-buster: the server searches, filters and pages the list.
import { rawRows } from './utils/exportRows.js'
import { mdiDownload, mdiLoading, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiReceiptTextOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noBillBuster from '../../assets/images/NoBillBusterSmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { daysUntil, storeFormat } from '../../utils/format.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import { getBillBuster, getBillBusters } from './api/billBusterApi.js'
import BillBusterForm from './components/BillBusterForm.jsx'
import PromoPager from './components/PromoPager.jsx'
import { rupees, toIso } from './utils/couponRules.js'
import '../restaurant/restaurant.css'
import './promotions.css'
import './billBuster.css'

const NO_FILTERS = { searchStr: '', status: '', page: 1 }

const expiresOn = (row, timeZone) => {
  const iso = toIso(row.toDate)
  if (!iso) return { text: '-' }
  const text = storeFormat(`${iso}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' })
  const left = daysUntil(iso, timeZone)
  if (left < 0) return { text, hint: 'Expired', tone: 'expired' }
  if (left <= 7) return { text, hint: left === 0 ? 'Ends today' : `${left}d left`, tone: 'soon' }
  return { text }
}

const describeItem = (item) => {
  const name = [item.productFullName, item.packSize].filter(Boolean).join(' ')
  if (Number(item.freeQty) > 0) return `${name} · ${Number(item.freeQty)} free`
  if (Number(item.discountPercentage) > 0) return `${name} · ${Number(item.discountPercentage)}% off`
  return name || '-'
}
const billOff = (row) => Number(row.discountPercentage) > 0
const offerLabel = (row) => {
  if (billOff(row)) return `${Number(row.discountPercentage)}% off bill`
  const count = row.discounts?.length ?? 0
  return count ? `${count} free item${count > 1 ? 's' : ''}` : '-'
}
const freeItems = (row) => (billOff(row) ? [] : row.discounts ?? [])

export default function BillBusterPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [query, setQuery] = useState(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [openingId, setOpeningId] = useState(null)

  useEffect(() => {
    let live = true
    getBillBusters(query)
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure) }))
    return () => { live = false }
  }, [query])

  const runSearch = () => setQuery((current) => ({ ...current, searchStr: search.trim(), page: 1 }))

  const loading = result.query !== query
  const error = loading ? '' : result.error
  const pagination = result.data?.pagination ?? {}
  const shown = loading || error ? [] : result.data?.billBusters ?? []
  const first = (query.page - 1) * (pagination.perPage || 10)
  const lastPage = pagination.lastPage || 1
  const filtered = Boolean(query.searchStr || query.status)

  const reset = () => { setSearch(''); setQuery({ ...NO_FILTERS }) }
  const edit = async (id) => {
    if (openingId !== null) return
    setOpeningId(id)
    try {
      setEditing({ record: await getBillBuster(id) })
    } catch (failure) {
      showToast('error', 'Could not open bill buster', errorText(failure))
    }
    setOpeningId(null)
  }
  const exportRows = () => rawRows(shown)

  if (editing) {
    return <BillBusterForm record={editing.record} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setQuery({ ...query, page: editing.record ? query.page : 1 }) }} />
  }

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Bill Buster')} size={26} /></span>
        <div>
          <h1>Bill Buster</h1>
          <p>Reward big bills with a discount or free items</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />New Bill Buster</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by bill buster name" aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && runSearch()} />
          </div>
          <div className="input">
            <select aria-label="Status" value={query.status} onChange={(event) => setQuery({ ...query, status: event.target.value, page: 1 })}>
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={reset} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <button type="button" className="secondary-button" onClick={runSearch} aria-label="Search" title="Search"><Icon path={mdiMagnify} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv('Bill Busters', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable('Bill Busters', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Bill Buster</th><th>Bill Amount</th><th>Offer</th><th>Free Items</th><th>Expires On</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const till = expiresOn(row, timeZone)
                const items = freeItems(row)
                return (
                  <tr key={row.id} className="pr-row" onClick={() => edit(row.id)}>
                    <td>{first + index + 1}</td>
                    <td><span className="pr-name"><Icon path={mdiReceiptTextOutline} size={16} /><b>{row.schemeName || '-'}</b></span></td>
                    <td>{rupees(row.billAmount)}<small className="pr-till muted">and above</small></td>
                    <td>{offerLabel(row) === '-' ? '-' : <span className="pr-chip">{offerLabel(row)}</span>}</td>
                    <td>
                      {!items.length && '-'}
                      {items.slice(0, 2).map((item, i) => <span key={item.id || i} className="bb-free">{describeItem(item)}</span>)}
                      {items.length > 2 && <small className="muted">+{items.length - 2} more</small>}
                    </td>
                    <td className={till.tone ? `pr-${till.tone}` : undefined}>{till.text}{till.hint && <small className="pr-till">{till.hint}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" disabled={openingId !== null} aria-label={`Edit ${row.schemeName}`} title="Edit">
                        <Icon path={openingId === row.id ? mdiLoading : mdiPencilOutline} className={openingId === row.id ? 'spin' : undefined} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <Loader text="Loading bill busters…" />}
          {!loading && !error && !shown.length && (
            <div className="pr-empty">
              <EmptyState image={filtered ? undefined : noBillBuster} title={filtered ? 'No bill busters match these filters' : 'No bill busters yet'} hint={filtered ? 'Try a different name or status.' : 'Create one to reward customers who spend more.'} />
              {filtered
                ? <button type="button" className="secondary-button" onClick={reset}><Icon path={mdiRefresh} />Reset filters</button>
                : <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />New Bill Buster</button>}
            </div>
          )}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {shown.length ? first + 1 : 0} to {shown.length ? first + shown.length : 0} of {pagination.total ?? shown.length} entries</span>
          <PromoPager page={query.page} lastPage={lastPage} disabled={loading} onPage={(page) => setQuery({ ...query, page })} />
        </div>
      </section>

    </div>
  )
}
