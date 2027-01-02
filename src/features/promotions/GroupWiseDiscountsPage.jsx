// /m/group-wise-discounts: the server filters and pages the list.
import { rawRows } from './utils/exportRows.js'
import PromoPager from './components/PromoPager.jsx'
import { mdiDownload, mdiFileTreeOutline, mdiLoading, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh, mdiShapeOutline, mdiTagOutline } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noDiscounts from '../../assets/images/NoGroupWiseDiscountSmall.png'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { daysUntil, storeFormat } from '../../utils/format.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import { getGroupWiseDiscount, getGroupWiseDiscounts, GROUP_TYPES } from './api/groupWiseDiscountApi.js'
import { DiscountEmpty } from './components/DiscountSection.jsx'
import GroupWiseDiscountForm from './components/GroupWiseDiscountForm.jsx'
import useGroupWiseDiscountNames from './hooks/useGroupWiseDiscountNames.js'
import { toIso } from './utils/couponRules.js'
import '../restaurant/restaurant.css'
import './promotions.css'

const NO_FILTERS = { status: '', groupType: '', groupId: '', page: 1 }

const TYPE_ICONS = { 1: mdiShapeOutline, 2: mdiFileTreeOutline, 3: mdiTagOutline }
const typeLabel = (row) => GROUP_TYPES[row.groupType]?.label ?? row.groupTypeName ?? '-'
const discountText = (row) => (Number(row.discount) > 0 ? `${Number(Number(row.discount).toFixed(2))}% off` : '-')

const expiresOn = (row, timeZone) => {
  const iso = toIso(row.toDate)
  if (!iso) return { text: '-' }
  const text = storeFormat(`${iso}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' })
  const left = daysUntil(iso, timeZone)
  if (left < 0) return { text, hint: 'Expired', tone: 'expired' }
  if (left <= 7) return { text, hint: left === 0 ? 'Ends today' : `${left}d left`, tone: 'soon' }
  const from = toIso(row.fromDate)
  return { text, since: from ? storeFormat(`${from}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' }) : '' }
}

export default function GroupWiseDiscountsPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [query, setQuery] = useState(NO_FILTERS)
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [openingId, setOpeningId] = useState(null)
  const groups = useGroupWiseDiscountNames(query.groupType)

  useEffect(() => {
    let live = true
    getGroupWiseDiscounts(query)
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure) }))
    return () => { live = false }
  }, [query])

  const loading = result.query !== query
  const error = loading ? '' : result.error
  const pagination = result.data?.pagination ?? {}
  const shown = loading || error ? [] : result.data?.groupWiseDiscounts ?? []
  const first = (query.page - 1) * (pagination.perPage || 10)
  const lastPage = pagination.lastPage || 1
  const filtered = Boolean(query.status || query.groupType || query.groupId)

  const filter = (patch) => setQuery((current) => ({ ...current, ...patch, page: 1 }))
  const edit = async (id) => {
    setOpeningId(id)
    try {
      setEditing({ record: await getGroupWiseDiscount(id) })
    } catch (failure) {
      showToast('error', 'Could not open discount', errorText(failure))
    }
    setOpeningId(null)
  }
  const exportRows = () => rawRows(shown)

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Group Wise Discounts')} size={26} /></span>
        <div>
          <h1>Group-Wise Discounts</h1>
          <p>Discount a whole category or brand</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />Add Discount</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input">
            <select aria-label="Group type" value={query.groupType} onChange={(event) => filter({ groupType: event.target.value, groupId: '' })}>
              <option value="">All group types</option>
              {Object.entries(GROUP_TYPES).map(([key, config]) => <option key={key} value={key}>{config.label}</option>)}
            </select>
          </div>
          <div className="input">
            <select aria-label="Group name" value={query.groupId} disabled={!query.groupType || groups.loading} onChange={(event) => filter({ groupId: event.target.value })}>
              <option value="">{!query.groupType ? 'Pick a group type first' : groups.loading ? 'Loading…' : groups.error ? 'Could not load names' : 'All names'}</option>
              {groups.names.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <div className="input">
            <select aria-label="Status" value={query.status} onChange={(event) => filter({ status: event.target.value })}>
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={() => setQuery({ ...NO_FILTERS })} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv('Group Wise Discounts', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable('Group Wise Discounts', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Group Type</th><th>Group Name</th><th>Discount</th><th>Expires On</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const expiry = expiresOn(row, timeZone)
                return (
                  <tr key={row.id} className="dsc-link" onClick={() => openingId === null && edit(row.id)}>
                    <td>{first + index + 1}</td>
                    <td><span className="pr-chip"><Icon path={TYPE_ICONS[row.groupType] ?? mdiShapeOutline} size={13} /> {typeLabel(row)}</span></td>
                    <td><b>{row.groupName || '-'}</b></td>
                    <td><span className="pr-chip">{discountText(row)}</span></td>
                    <td className={expiry.tone ? `pr-${expiry.tone}` : undefined}>{expiry.text}{expiry.hint ? <small className="pr-till">{expiry.hint}</small> : expiry.since && <small className="dsc-sub">From {expiry.since}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" disabled={openingId !== null} aria-label={`Edit discount for ${row.groupName}`} title="Edit">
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
            <DiscountEmpty image={filtered ? null : noDiscounts} title={filtered ? 'No discounts match these filters' : 'No group discounts yet'} hint={filtered ? 'Try a different group or status.' : 'Add a discount to a category or brand to see it here.'} action={filtered ? 'Reset filters' : 'Add Discount'} onAction={filtered ? () => setQuery({ ...NO_FILTERS }) : () => setEditing({ record: null })} />
          )}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {shown.length ? first + 1 : 0} to {shown.length ? first + shown.length : 0} of {pagination.total ?? shown.length} entries</span>
          <PromoPager page={query.page} lastPage={lastPage} disabled={loading} onPage={(page) => setQuery({ ...query, page })} />
        </div>
      </section>

      {editing && (
        <GroupWiseDiscountForm record={editing.record} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setQuery({ ...query }) }} />
      )}
    </div>
  )
}
