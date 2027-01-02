// /m/product-wise-discounts: the server searches, filters and pages the list.
import { rawRows } from './utils/exportRows.js'
import PromoPager from './components/PromoPager.jsx'
import { mdiDownload, mdiLoading, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noOffers from '../../assets/images/NoProductWiseDiscountSmall.png'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { daysUntil, storeFormat } from '../../utils/format.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import { getProductWiseDiscount, getProductWiseDiscounts } from './api/productWiseDiscountApi.js'
import { DiscountEmpty } from './components/DiscountSection.jsx'
import ProductWiseDiscountForm from './components/ProductWiseDiscountForm.jsx'
import { toIso } from './utils/couponRules.js'
import '../restaurant/restaurant.css'
import './promotions.css'
import './productWiseDiscount.css'

const NO_FILTERS = { searchStr: '', status: '', page: 1 }

const offerLabel = (row) => {
  const free = Number(row.freeQty)
  const reward = free > 0 ? ` · ${free} × ${row.freeProductFullName || 'Reward product'}` : ''
  if (Number(row.discountPercentage) > 0) return `${Number(row.discountPercentage)}% off${reward}`
  if (Number(row.discountValue) > 0) return `₹${Number(row.discountValue)} off${reward}`
  return free > 0 ? `Buy ${row.purchaseQty || 1} Get ${free}` : '-'
}

const validTill = (row, timeZone) => {
  const iso = toIso(row.toDate)
  if (!iso) return { text: '-' }
  const text = storeFormat(`${iso}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' })
  const left = daysUntil(iso, timeZone)
  if (left < 0) return { text, hint: 'Expired', tone: 'expired' }
  if (left <= 7) return { text, hint: left === 0 ? 'Ends today' : `${left}d left`, tone: 'soon' }
  return { text }
}

export default function ProductWiseDiscountsPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [query, setQuery] = useState(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [openingId, setOpeningId] = useState(null)

  useEffect(() => {
    let live = true
    getProductWiseDiscounts(query)
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure) }))
    return () => { live = false }
  }, [query])

  const runSearch = () => setQuery((current) => ({ ...current, searchStr: search.trim(), page: 1 }))

  const loading = result.query !== query
  const error = loading ? '' : result.error
  const pagination = result.data?.pagination ?? {}
  const shown = loading || error ? [] : result.data?.itemWiseDiscounts ?? []
  const first = (query.page - 1) * (pagination.perPage || 10)
  const lastPage = pagination.lastPage || 1
  const filtered = Boolean(query.searchStr || query.status)

  const filter = (patch) => setQuery((current) => ({ ...current, ...patch, page: 1 }))
  const reset = () => { setSearch(''); setQuery({ ...NO_FILTERS }) }
  const edit = async (id) => {
    setOpeningId(id)
    try {
      setEditing({ record: await getProductWiseDiscount(id) })
    } catch (failure) {
      showToast('error', 'Could not open offer', errorText(failure))
    }
    setOpeningId(null)
  }
  const exportRows = () => rawRows(shown)

  if (editing) {
    return <ProductWiseDiscountForm record={editing.record} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setQuery({ ...query, page: editing.record ? query.page : 1 }) }} />
  }

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Product Wise Discounts')} size={26} /></span>
        <div>
          <h1>Product-Wise Discounts</h1>
          <p>Create or manage offers on menu items</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />Add Offer</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by product name" aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && runSearch()} />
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
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv('Product Wise Discounts', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable('Product Wise Discounts', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Product</th><th>Pack Size</th><th>MRP</th><th>Offer</th><th>Expires On</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const till = validTill(row, timeZone)
                return (
                  <tr key={row.id} className="dsc-link" onClick={() => openingId === null && edit(row.id)}>
                    <td>{first + index + 1}</td>
                    <td><b>{row.productFullName || '-'}</b></td>
                    <td>{row.packSize || '-'}</td>
                    <td>{row.mrp == null ? '-' : `₹${Number(row.mrp).toFixed(2)}`}</td>
                    <td><span className="pr-chip">{offerLabel(row)}</span></td>
                    <td className={till.tone ? `pr-${till.tone}` : undefined}>{till.text}{till.hint && <small className="pr-till">{till.hint}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" disabled={openingId !== null} aria-label={`Edit offer for ${row.productFullName}`} title="Edit">
                        <Icon path={openingId === row.id ? mdiLoading : mdiPencilOutline} className={openingId === row.id ? 'spin' : undefined} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <Loader text="Loading discounts…" />}
          {!loading && !error && !shown.length && (
            <DiscountEmpty image={filtered ? null : noOffers} title={filtered ? 'No offers match these filters' : 'No product offers yet'} hint={filtered ? 'Try a different product name or status.' : 'Add an offer to a menu item to see it here.'} action={filtered ? 'Reset filters' : 'Add Offer'} onAction={filtered ? reset : () => setEditing({ record: null })} />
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
