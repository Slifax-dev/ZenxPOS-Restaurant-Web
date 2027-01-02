// /m/purchase-wise-discounts: the server searches, filters and pages the list.
import { rawRows } from './utils/exportRows.js'
import PromoPager from './components/PromoPager.jsx'
import { mdiDownload, mdiLoading, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noSchemes from '../../assets/images/NoPurchaseWiseDiscountSmall.png'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { daysUntil, money, storeFormat } from '../../utils/format.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import { getScheme, getSchemes } from './api/purchaseWiseDiscountApi.js'
import { DiscountEmpty } from './components/DiscountSection.jsx'
import PurchaseWiseDiscountForm from './components/PurchaseWiseDiscountForm.jsx'
import { toIso } from './utils/couponRules.js'
import '../restaurant/restaurant.css'
import './promotions.css'
import './purchaseWiseDiscount.css'

const NO_FILTERS = { searchStr: '', status: '', page: 1 }

const validTill = (scheme, timeZone) => {
  const iso = toIso(scheme.toDate)
  if (!iso) return { text: '-' }
  const text = storeFormat(`${iso}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' })
  const left = daysUntil(iso, timeZone)
  if (left < 0) return { text, hint: 'Expired', tone: 'expired' }
  if (left <= 7) return { text, hint: left === 0 ? 'Ends today' : `${left}d left`, tone: 'soon' }
  return { text }
}

// Smallest quantity first.
const tiersOf = (row) => [...(row.discounts || [])].sort((a, b) => Number(a.purchaseQty) - Number(b.purchaseQty))
const tierText = (tier) => `Buy ${tier.purchaseQty} @ ${money(tier.salePrice)}`

export default function PurchaseWiseDiscountsPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [query, setQuery] = useState(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [openingId, setOpeningId] = useState(null)

  useEffect(() => {
    let live = true
    getSchemes(query)
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure) }))
    return () => { live = false }
  }, [query])

  const runSearch = () => setQuery((current) => ({ ...current, searchStr: search.trim(), page: 1 }))

  const loading = result.query !== query
  const error = loading ? '' : result.error
  const pagination = result.data?.pagination ?? {}
  const shown = loading || error ? [] : result.data?.purchaseWiseDiscounts ?? []
  const first = (query.page - 1) * (pagination.perPage || 10)
  const lastPage = pagination.lastPage || 1
  const filtered = Boolean(query.searchStr || query.status)

  const filter = (patch) => setQuery((current) => ({ ...current, ...patch, page: 1 }))
  const reset = () => { setSearch(''); setQuery({ ...NO_FILTERS }) }
  const edit = async (id) => {
    setOpeningId(id)
    try {
      setEditing({ record: await getScheme(id) })
    } catch (failure) {
      showToast('error', 'Could not open scheme', errorText(failure))
    }
    setOpeningId(null)
  }
  // Reload on close too: a tier may have been deleted while the form was open.
  const close = () => { setEditing(null); setQuery({ ...query }) }
  const exportRows = () => rawRows(shown)

  if (editing) {
    return <PurchaseWiseDiscountForm key={editing.record?.id ?? 'new'} record={editing.record} onEditExisting={(record) => setEditing({ record })} onClose={close} onSaved={() => { setEditing(null); setQuery({ ...query, page: editing.record ? query.page : 1 }) }} />
  }

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Purchase Wise Discounts')} size={26} /></span>
        <div>
          <h1>Purchase-Wise Schemes</h1>
          <p>Lower the unit price when customers buy more</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />New Scheme</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by item name" aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && runSearch()} />
          </div>
          <div className="input">
            <select aria-label="Status" value={query.status} onChange={(event) => filter({ status: event.target.value })}>
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={reset} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <button type="button" className="secondary-button" onClick={runSearch} aria-label="Search" title="Search"><Icon path={mdiMagnify} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv('Purchase Wise Schemes', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable('Purchase Wise Schemes', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Item</th><th>Pack Size</th><th>MRP</th><th>Qty / Price</th><th>Expires On</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const till = validTill(row, timeZone)
                return (
                  <tr key={row.id} className="dsc-link" onClick={() => openingId === null && edit(row.id)}>
                    <td>{first + index + 1}</td>
                    <td><b>{row.productFullName || '-'}</b></td>
                    <td>{row.packSize || '-'}</td>
                    <td>{row.mrp ? money(row.mrp) : '-'}</td>
                    <td><span className="pwd-tiers">{tiersOf(row).slice(0, 2).map((tier, i) => <span key={tier.id ?? i} className="pr-chip">{tierText(tier)}</span>)}{tiersOf(row).length > 2 && <small className="muted">+{tiersOf(row).length - 2} more</small>}{!tiersOf(row).length && '-'}</span></td>
                    <td className={till.tone ? `pr-${till.tone}` : undefined}>{till.text}{till.hint && <small className="pr-till">{till.hint}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" disabled={openingId !== null} aria-label={`Edit scheme for ${row.productFullName}`} title="Edit">
                        <Icon path={openingId === row.id ? mdiLoading : mdiPencilOutline} className={openingId === row.id ? 'spin' : undefined} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <Loader text="Loading schemes…" />}
          {!loading && !error && !shown.length && (
            <DiscountEmpty image={filtered ? null : noSchemes} title={filtered ? 'No schemes match these filters' : 'No purchase schemes yet'} hint={filtered ? 'Try a different item name or status.' : 'Create a scheme to give a lower price on bigger orders.'} action={filtered ? 'Reset filters' : 'New Scheme'} onAction={filtered ? reset : () => setEditing({ record: null })} />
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
