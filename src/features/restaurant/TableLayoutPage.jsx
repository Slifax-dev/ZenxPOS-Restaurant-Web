// Live floor view: counts, filters and one tile per table.
import { mdiFilterRemoveOutline, mdiSnowflake } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import noTables from '../../assets/empty/NoTableLayoutSmall.png'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { menuIcon } from '../../utils/menu.js'
import { getLayout } from './api/diningApi.js'
import BillModal from './components/bill/BillModal.jsx'
import ShiftTableForm from './components/layout/ShiftTableForm.jsx'
import SentOrder from './components/layout/SentOrder.jsx'
import TableDetails from './components/layout/TableDetails.jsx'
import TableTile from './components/layout/TableTile.jsx'
import ReservationForm from './components/reservation/ReservationForm.jsx'
import ReservationView from './components/reservation/ReservationView.jsx'
import useLive from './hooks/useLive.js'
import { LAYOUT_STATUS, shiftTargets, tableActions } from './utils/diningRules.js'
import { seatsLabel } from './utils/tableRules.js'
import './restaurant.css'
import './layout.css'

const matches = (table, status) => table.layoutStatus === status
  || (status === 'Reserved' && Boolean(table.live?.nextReservation))
const NO_FILTERS = { floor: '', seats: '', ac: '', status: '' }

export default function TableLayoutPage() {
  const user = useSelector((state) => state.auth.user)
  const navigate = useNavigate()
  const { data, loading, error, reload } = useLive(getLayout)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [open, setOpen] = useState(null) // { id, view }

  const tables = data?.tables ?? []
  const floors = data?.floors ?? []
  const onFloor = tables.filter((table) => !filters.floor || String(table.floorId) === filters.floor)
  const shown = onFloor.filter((table) => (!filters.status || matches(table, filters.status))
    && (!filters.seats || String(table.people) === filters.seats)
    && (!filters.ac || (filters.ac === 'ac') === table.ac))
  const selected = tables.find((table) => table.id === open?.id)
  const set = (name, value) => setFilters((current) => ({ ...current, [name]: value }))
  const close = () => setOpen(null)
  const done = () => { close(); reload() }
  const hasFilters = Object.values(filters).some(Boolean)
  const seatChoices = [...new Set(tables.map((table) => table.people).filter(Boolean))].sort((a, b) => a - b)

  return (
    <div className="master tl-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Table Layout')} size={26} /></span>
        <div>
          <h1>Table Layout</h1>
          <p>Select a table to view details and actions</p>
        </div>
      </div>

      <div className="tl-counts">
        <button type="button" className={`tl-count all${filters.status ? '' : ' active'}`} onClick={() => set('status', '')}>
          <b>{onFloor.length}</b><span>All Tables</span>
        </button>
        {Object.entries(LAYOUT_STATUS).map(([name, look]) => (
          <button key={name} type="button" className={`tl-count${filters.status === name ? ' active' : ''}`} style={{ '--tone': look.color, '--soft': look.soft }} onClick={() => set('status', filters.status === name ? '' : name)}>
            <b>{onFloor.filter((table) => matches(table, name)).length}<Icon path={look.icon} size={18} /></b><span>{name}</span>
          </button>
        ))}
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input">
            <select aria-label="Floor" value={filters.floor} onChange={(event) => set('floor', event.target.value)}>
              <option value="">All Floors</option>
              {floors.map((floor) => <option key={floor.id} value={floor.id}>{floor.floorName}</option>)}
            </select>
          </div>
          <div className="input">
            <select aria-label="Seats" value={filters.seats} onChange={(event) => set('seats', event.target.value)}>
              <option value="">Any size</option>
              {seatChoices.map((count) => <option key={count} value={count}>{seatsLabel(count)}</option>)}
            </select>
          </div>
          <div className="input">
            <select aria-label="AC or Non-AC" value={filters.ac} onChange={(event) => set('ac', event.target.value)}>
              <option value="">AC &amp; Non-AC</option>
              <option value="ac">AC</option>
              <option value="non">Non-AC</option>
            </select>
          </div>
          {hasFilters && <button type="button" className="secondary-button" onClick={() => setFilters(NO_FILTERS)}><Icon path={mdiFilterRemoveOutline} />Reset</button>}
          <span className="tl-showing muted">Showing {shown.length} of {onFloor.length} tables</span>
        </div>

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}
        {/* One box of a fixed height, so the page does not grow when the tables arrive. */}
        <div className="tl-body">
          {loading && <Loader />}
          {shown.length > 0 && (
            <div className="tl-grid">
              {shown.map((table) => <TableTile key={table.id} table={table} timeZone={user?.timeZone} onClick={() => setOpen({ id: table.id, view: 'details' })} />)}
            </div>
          )}
          {data && !shown.length && (
            <EmptyState image={noTables} title={tables.length ? 'No tables match these filters' : 'No tables yet'} hint={tables.length ? 'Try another floor, size or status.' : 'Add a table from the Tables screen to see it here.'} />
          )}
        </div>

        <div className="tl-legend">
          {Object.entries(LAYOUT_STATUS).map(([name, look]) => <span key={name}><i style={{ background: look.color }} />{name}</span>)}
          <span><Icon path={mdiSnowflake} size={14} className="tl-ac" />AC</span>
        </div>
      </section>

      {selected && open.view === 'details' && (
        <TableDetails table={selected} actions={tableActions(selected, user)} timeZone={user?.timeZone} onClose={close} onAction={(view) => (view === 'startOrder' || view === 'addItems' ? navigate(`/m/kot-orders?table=${selected.id}`) : setOpen({ id: selected.id, view }))} />
      )}
      {selected && open.view === 'viewOrder' && selected.live?.tableSessionId != null && (
        <SentOrder table={selected} timeZone={user?.timeZone} onClose={close} />
      )}
      {selected && open.view === 'bill' && selected.live?.tableSessionId != null && (
        <BillModal table={{ id: selected.id, name: selected.tableName, sessionId: selected.live.tableSessionId }} onClose={() => { close(); reload() }} onSaved={done} />
      )}
      {selected && open.view === 'shift' && selected.live?.tableSessionId != null && (
        <ShiftTableForm table={selected} targets={shiftTargets(tables, selected)} onClose={close} onSaved={done} />
      )}
      {selected && open.view === 'reserve' && (
        <ReservationForm lockedTable={selected} onClose={close} onSaved={done} />
      )}
      {selected && open.view === 'reservation' && selected.live?.nextReservation && (
        <ReservationView reservationId={selected.live.nextReservation.id} onClose={close} onChanged={reload} />
      )}
    </div>
  )
}
