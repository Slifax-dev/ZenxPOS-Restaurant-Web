// /m/coupons: the server searches, filters and pages the list.
import { rawRows } from './utils/exportRows.js'
import { mdiDownload, mdiLoading, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh, mdiTicketPercentOutline } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noCoupons from '../../assets/images/NoCouponsSmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { daysUntil, storeFormat } from '../../utils/format.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import { getCoupon, getCoupons } from './api/couponApi.js'
import CouponForm from './components/CouponForm.jsx'
import PromoPager from './components/PromoPager.jsx'
import { discountLabel, rupees, toDmy, toIso } from './utils/couponRules.js'
import '../restaurant/restaurant.css'
import './promotions.css'

const NO_FILTERS = { searchStr: '', status: '', fromDate: '', toDate: '', page: 1 }

const validTill = (coupon, timeZone) => {
  const iso = toIso(coupon.toDate)
  if (!iso) return { text: '-' }
  const text = storeFormat(`${iso}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' })
  const left = daysUntil(iso, timeZone)
  if (left < 0) return { text, hint: 'Expired', tone: 'expired' }
  if (left <= 7) return { text, hint: left === 0 ? 'Ends today' : `${left}d left`, tone: 'soon' }
  return { text }
}

export default function CouponsPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [query, setQuery] = useState(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [openingId, setOpeningId] = useState(null)

  useEffect(() => {
    let live = true
    getCoupons({ ...query, fromDate: toDmy(query.fromDate), toDate: toDmy(query.toDate) })
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure) }))
    return () => { live = false }
  }, [query])

  const runSearch = () => setQuery((current) => ({ ...current, searchStr: search.trim(), page: 1 }))

  const loading = result.query !== query
  const error = loading ? '' : result.error
  const pagination = result.data?.pagination ?? {}
  const shown = loading || error ? [] : result.data?.coupons ?? []
  const first = (query.page - 1) * (pagination.perPage || 10)
  const lastPage = pagination.lastPage || 1
  const filtered = Boolean(query.searchStr || query.status || query.fromDate || query.toDate)

  const filter = (patch) => setQuery((current) => ({ ...current, ...patch, page: 1 }))
  const reset = () => { setSearch(''); setQuery({ ...NO_FILTERS }) }
  const edit = async (id) => {
    if (openingId !== null) return
    setOpeningId(id)
    try {
      setEditing({ record: await getCoupon(id) })
    } catch (failure) {
      showToast('error', 'Could not open coupon', errorText(failure))
    }
    setOpeningId(null)
  }
  const exportRows = () => rawRows(shown)

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Coupons')} size={26} /></span>
        <div>
          <h1>Coupons</h1>
          <p>Create and manage discount coupons</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />New Coupon</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by coupon name" aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && runSearch()} />
          </div>
          <div className="input">
            <select aria-label="Status" value={query.status} onChange={(event) => filter({ status: event.target.value })}>
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <label className="input pr-date"><span>From</span><input type="date" value={query.fromDate} max={query.toDate || undefined} onChange={(event) => filter({ fromDate: event.target.value, ...(query.toDate && query.toDate < event.target.value && { toDate: '' }) })} /></label>
          <label className="input pr-date"><span>To</span><input type="date" value={query.toDate} min={query.fromDate || undefined} onChange={(event) => filter({ toDate: event.target.value })} /></label>
          <button type="button" className="secondary-button" onClick={reset} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <button type="button" className="secondary-button" onClick={runSearch} aria-label="Search" title="Search"><Icon path={mdiMagnify} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv('Coupons', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable('Coupons', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Code</th><th>Coupon Name</th><th>Min Bill</th><th>Discount</th><th>Valid Till</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const till = validTill(row, timeZone)
                return (
                  <tr key={row.id} className="pr-row" onClick={() => edit(row.id)}>
                    <td>{first + index + 1}</td>
                    <td><span className="pr-name"><Icon path={mdiTicketPercentOutline} size={16} /><b>{row.couponCode || '-'}</b></span></td>
                    <td>{row.couponName || '-'}</td>
                    <td>{rupees(row.minAmount)}</td>
                    <td>{discountLabel(row) === '-' ? '-' : <span className="pr-chip">{discountLabel(row)}</span>}</td>
                    <td className={till.tone ? `pr-${till.tone}` : undefined}>{till.text}{till.hint && <small className="pr-till">{till.hint}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" disabled={openingId !== null} aria-label={`Edit ${row.couponCode}`} title="Edit">
                        <Icon path={openingId === row.id ? mdiLoading : mdiPencilOutline} className={openingId === row.id ? 'spin' : undefined} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <Loader text="Loading coupons…" />}
          {!loading && !error && !shown.length && (
            <div className="pr-empty">
              <EmptyState image={filtered ? undefined : noCoupons} title={filtered ? 'No coupons match these filters' : 'No coupons yet'} hint={filtered ? 'Try a different name, status or date range.' : 'Create a coupon to give customers a discount on their bill.'} />
              {filtered
                ? <button type="button" className="secondary-button" onClick={reset}><Icon path={mdiRefresh} />Reset filters</button>
                : <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />New Coupon</button>}
            </div>
          )}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {shown.length ? first + 1 : 0} to {shown.length ? first + shown.length : 0} of {pagination.total ?? shown.length} entries</span>
          <PromoPager page={query.page} lastPage={lastPage} disabled={loading} onPage={(page) => setQuery({ ...query, page })} />
        </div>
      </section>

      {editing && (
        <CouponForm record={editing.record} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setQuery({ ...query, page: editing.record ? query.page : 1 }) }} />
      )}
    </div>
  )
}
