// Table bookings: Today / Upcoming / Past / All, search, status filter and export.
import { mdiDownload, mdiEyeOutline, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import noReservation from '../../assets/empty/NoTableReservationSmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { menuIcon } from '../../utils/menu.js'
import { getReservations } from './api/diningApi.js'
import ReservationDetails from './components/reservation/ReservationDetails.jsx'
import ReservationForm from './components/reservation/ReservationForm.jsx'
import ReservationPill from './components/reservation/ReservationPill.jsx'
import useLive from './hooks/useLive.js'
import { canDo, RESERVATION_STATUS } from './utils/diningRules.js'
import { dayLabel, prettyTime, storeParts } from './utils/storeTime.js'
import './restaurant.css'
import './reservations.css'

const PAGE_SIZE = 10
const TABS = [['today', 'Today'], ['upcoming', 'Upcoming'], ['past', 'Past'], ['all', 'All']]
const bucket = (date, today) => (date === today ? 'today' : date > today ? 'upcoming' : 'past')

export default function ReservationsPage() {
  const user = useSelector((state) => state.auth.user)
  const { data, loading, error, reload } = useLive(getReservations)
  const [tab, setTab] = useState('today')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null) // { id, view: 'details' | 'edit' } or { view: 'add' }

  const today = storeParts(new Date(), user?.timeZone).date
  const rows = (data || []).map((row) => ({ ...row, ...storeParts(row.reservationTime, user?.timeZone), table: row.tableName || row.tableCode || `Table ${row.tableId}` }))
  const query = search.trim().toLowerCase()
  const found = rows
    .filter((row) => (tab === 'all' || bucket(row.date, today) === tab)
      && (!query || `${row.customerName} ${row.customerMobile}`.toLowerCase().includes(query))
      && (!status || String(row.status) === status))
    // Soonest first; the Past tab shows the latest first.
    .sort((a, b) => (tab === 'past' ? -1 : 1) * (Date.parse(a.reservationTime) - Date.parse(b.reservationTime)))
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const current = Math.min(page, lastPage)
  const first = (current - 1) * PAGE_SIZE
  const shown = found.slice(first, first + PAGE_SIZE)
  const selected = rows.find((row) => row.reservationId === open?.id)
  const canAdd = canDo(user, 'tablereservation', 'add')
  const canEdit = canDo(user, 'tablereservation', 'edit')

  const reset = () => { setSearch(''); setStatus(''); setPage(1) }
  const close = () => setOpen(null)
  const saved = (date) => { close(); setTab(bucket(date, today)); reset(); reload() }
  const exportRows = () => [
    ['S.No', 'Customer', 'Mobile', 'Date', 'Time', 'Table', 'Guests', 'Status', 'Note'],
    ...found.map((row, index) => [index + 1, row.customerName, row.customerMobile, row.date.split('-').reverse().join('-'), prettyTime(row.time), row.table, row.noOfPersons, RESERVATION_STATUS[row.status]?.label, row.remarks || '-']),
  ]

  return (
    <div className="master rv-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Table Reservation')} size={26} /></span>
        <div>
          <h1>Table Reservations</h1>
          <p>Book tables for guests in advance</p>
        </div>
        <button type="button" className="primary-button" disabled={!canAdd} onClick={() => setOpen({ view: 'add' })}><Icon path={mdiPlus} />New Reservation</button>
      </div>

      <section className="panel">
        <div className="rv-tabs" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => { setTab(key); setPage(1) }}>
              {label}<span>{rows.filter((row) => key === 'all' || bucket(row.date, today) === key).length}</span>
            </button>
          ))}
        </div>

        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by name or mobile" aria-label="Search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          </div>
          <div className="input">
            <select aria-label="Status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
              <option value="">All statuses</option>
              {Object.entries(RESERVATION_STATUS).map(([key, look]) => <option key={key} value={key}>{look.label}</option>)}
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={() => { reset(); reload() }} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!found.length} onClick={() => downloadCsv('Table Reservations', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!found.length} onClick={() => printTable('Table Reservations', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Customer</th><th>Time</th><th>Table</th><th>Guests</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {shown.map((row, index) => (
                <tr key={row.reservationId}>
                  <td>{first + index + 1}</td>
                  <td><b>{row.customerName || '-'}</b><small>{row.customerMobile}</small></td>
                  <td><b>{prettyTime(row.time)}</b><small>{dayLabel(row.date, today)}</small></td>
                  <td>{row.table}</td>
                  <td>{row.noOfPersons}</td>
                  <td><ReservationPill status={row.status} /></td>
                  <td className="right">
                    <button type="button" className="icon-button row-edit" onClick={() => setOpen({ id: row.reservationId, view: 'details' })} aria-label="View" title="View"><Icon path={mdiEyeOutline} /></button>{' '}
                    {row.status === 1 && <button type="button" className="icon-button row-edit" disabled={!canEdit} onClick={() => setOpen({ id: row.reservationId, view: 'edit' })} aria-label="Edit" title="Edit"><Icon path={mdiPencilOutline} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <Loader />}
          {data && !shown.length && <EmptyState image={noReservation} title="No Reservations Found" />}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {shown.length ? first + 1 : 0} to {first + shown.length} of {found.length} reservations</span>
          <button type="button" className="secondary-button" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button>
          <span className="page-number">{current}</span>
          <button type="button" className="secondary-button" disabled={current >= lastPage} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      </section>

      {open?.view === 'add' && <ReservationForm onClose={close} onSaved={saved} />}
      {open?.view === 'edit' && selected && <ReservationForm reservation={selected} onClose={close} onSaved={saved} />}
      {open?.view === 'details' && selected && (
        <ReservationDetails reservation={selected} onClose={close} onEdit={() => setOpen({ id: selected.reservationId, view: 'edit' })} onChanged={reload} />
      )}
    </div>
  )
}
