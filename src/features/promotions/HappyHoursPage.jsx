// /m/happy-hours: two lists (whole menu and group-wise); the server searches, filters and pages them.
import { rawRows } from './utils/exportRows.js'
import PromoPager from './components/PromoPager.jsx'
import { mdiDownload, mdiFilterRemoveOutline, mdiGlassCocktail, mdiLoading, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh, mdiShapeOutline } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import noHappyHours from '../../assets/images/HappyHoursSmall.png'
import noGroupWise from '../../assets/images/NoGroupWiseDiscountSmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { daysUntil, storeFormat } from '../../utils/format.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import StatusPill from '../restaurant/components/StatusPill.jsx'
import { getHappyHour, getHappyHours, KINDS } from './api/happyHourApi.js'
import HappyHourForm from './components/HappyHourForm.jsx'
import { toIso } from './utils/couponRules.js'
import '../restaurant/restaurant.css'
import './promotions.css'
import './happyHours.css'

const NO_FILTERS = { searchStr: '', status: '', page: 1 }
const TABS = [['happyHours', 'Happy Hours', mdiGlassCocktail], ['groupWise', 'Group-wise Happy Hours', mdiShapeOutline]]

export default function HappyHoursPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [query, setQuery] = useState({ ...NO_FILTERS, kind: 'happyHours' })
  const [search, setSearch] = useState('')
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [openingId, setOpeningId] = useState(null)
  const { kind } = query
  const isGroup = kind === 'groupWise'

  useEffect(() => {
    let live = true
    const { kind: list, ...body } = query
    getHappyHours(list, body)
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure) }))
    return () => { live = false }
  }, [query])

  const runSearch = () => setQuery((current) => ({ ...current, searchStr: search.trim(), page: 1 }))

  const loading = result.query !== query
  const error = loading ? '' : result.error
  const pagination = result.data?.pagination ?? {}
  const shown = loading || error ? [] : result.data?.[KINDS[kind].key] ?? []
  const first = (query.page - 1) * (pagination.perPage || 10)
  const lastPage = pagination.lastPage || 1
  const filtered = Boolean(query.searchStr || query.status)

  const show = (next) => { setSearch(''); setQuery({ ...NO_FILTERS, kind: next }) }
  const edit = async (id) => {
    setOpeningId(id)
    try {
      setEditing({ record: await getHappyHour(kind, id) })
    } catch (failure) {
      showToast('error', 'Could not open happy hour', errorText(failure))
    }
    setOpeningId(null)
  }

  const date = (value) => {
    const iso = toIso(value)
    return iso ? storeFormat(`${iso}T12:00:00Z`, timeZone, { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  }
  const expiry = (row) => {
    const left = daysUntil(toIso(row.toDate), timeZone)
    if (left === null || left > 7) return {}
    if (left < 0) return { hint: 'Expired', tone: 'pr-expired' }
    return { hint: left === 0 ? 'Ends today' : `${left}d left`, tone: 'pr-soon' }
  }
  const times = (row) => (row.fromTime && row.toTime ? `${row.fromTime} – ${row.toTime}` : '')
  const discount = (row) => (Number(row.discountPercentage) > 0 ? `${Number(row.discountPercentage)}% off` : '-')

  const exportRows = () => rawRows(shown)
  const title = isGroup ? 'Group Wise Happy Hours' : 'Happy Hours'

  // Reload on close too: removing a saved item or group has already changed the record.
  if (editing) {
    return <HappyHourForm record={editing.record} kind={kind} onClose={() => { setEditing(null); setQuery({ ...query }) }} onSaved={(saved) => { const stay = editing.record && saved === kind; setEditing(null); setSearch(stay ? search : ''); setQuery(stay ? { ...query } : { ...NO_FILTERS, kind: saved }) }} />
  }

  return (
    <div className="master hh-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Happy Hours')} size={26} /></span>
        <div>
          <h1>Happy Hours</h1>
          <p>Time-based discounts for your busy and quiet hours</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />Create New</button>
      </div>

      <section className="panel">
        <div className="hh-tabs" role="tablist">
          {TABS.map(([key, label, icon]) => (
            <button key={key} type="button" role="tab" aria-selected={kind === key} className={kind === key ? 'active' : ''} onClick={() => kind !== key && show(key)}><Icon path={icon} size={16} />{label}</button>
          ))}
        </div>
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder={isGroup ? 'Search group-wise happy hours' : 'Search by happy hour name'} aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && runSearch()} />
          </div>
          <div className="input">
            <select aria-label="Status" value={query.status} onChange={(event) => setQuery({ ...query, status: event.target.value, page: 1 })}>
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={() => show(kind)} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <button type="button" className="secondary-button" onClick={runSearch} aria-label="Search" title="Search"><Icon path={mdiMagnify} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => downloadCsv(title, exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!shown.length} onClick={() => printTable(title, exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Happy Hour</th>{!isGroup && <th>Discount</th>}<th>Valid Period</th><th>Expires On</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => {
                const till = expiry(row)
                return (
                  <tr key={row.id} className="hh-row" onClick={() => openingId === null && edit(row.id)}>
                    <td>{first + index + 1}</td>
                    <td><b>{row.happyHourName || '-'}</b>{times(row) && <small className="pr-till muted">{times(row)}</small>}{isGroup && row.groups?.length > 0 && <small className="pr-till muted">{row.groups.length} group{row.groups.length > 1 ? 's' : ''}</small>}</td>
                    {!isGroup && <td><span className="pr-chip">{discount(row)}</span></td>}
                    <td>{date(row.fromDate)}<small className="pr-till muted">to {date(row.toDate)}</small></td>
                    <td className={till.tone}>{date(row.toDate)}{till.hint && <small className="pr-till">{till.hint}</small>}</td>
                    <td><StatusPill row={row} /></td>
                    <td className="right">
                      <button type="button" className="icon-button row-edit" disabled={openingId !== null} onClick={(event) => { event.stopPropagation(); edit(row.id) }} aria-label={`Edit ${row.happyHourName}`} title="Edit">
                        <Icon path={openingId === row.id ? mdiLoading : mdiPencilOutline} className={openingId === row.id ? 'spin' : undefined} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <Loader text="Loading happy hours…" />}
          {!loading && !error && !shown.length && (
            <EmptyState image={filtered ? undefined : isGroup ? noGroupWise : noHappyHours} title={filtered ? 'Nothing matches these filters' : isGroup ? 'No group-wise happy hours yet' : 'No happy hours yet'} hint={filtered ? 'Try a different name or status.' : 'Create one to run a discount during set hours.'} />
          )}
          {!loading && !error && !shown.length && (
            <div className="hh-empty-action">
              {filtered
                ? <button type="button" className="secondary-button" onClick={() => show(kind)}><Icon path={mdiFilterRemoveOutline} size={16} />Reset filters</button>
                : <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}><Icon path={mdiPlus} />Create New</button>}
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
