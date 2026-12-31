// Step 1: pick the table the order is for.
import { mdiAccountGroupOutline, mdiSnowflake } from '@mdi/js'
import { useState } from 'react'
import noTables from '../../../../assets/empty/NoTableLayoutSmall.png'
import EmptyState from '../../../../components/EmptyState.jsx'
import Icon from '../../../../components/Icon.jsx'
import { occupancyLabel } from '../../utils/diningRules.js'
import { momentLabel } from '../../utils/storeTime.js'

// Green is free and red is taken, as in the mobile app.
const TONES = { Available: '#0E9F6E', Occupied: '#E02424', Paid: '#E02424', Cleaning: '#E02424', 'Ready to Bill': '#2563EB', Reserved: '#F26B21' }
const LEGEND = ['Available', 'Occupied', 'Reserved', 'Ready to Bill']

export default function TablePicker({ tables, carts, search, timeZone, onPick }) {
  const [floor, setFloor] = useState('')
  const [size, setSize] = useState('')
  const [ac, setAc] = useState('')
  const floors = [...new Set(tables.map((table) => table.floor))]
  const query = search.trim().toLowerCase()

  const shown = tables.filter((table) => (!floor || table.floor === floor)
    && (!size || (size === '6' ? table.capacity >= 6 : table.capacity === Number(size)))
    && (!ac || (ac === 'ac') === table.ac)
    && (!query || [table.name, table.code, table.floor].some((value) => String(value ?? '').toLowerCase().includes(query))))

  return (
    <>
      <div className="master-filters">
        <div className="input">
          <select aria-label="Floor" value={floor} onChange={(event) => setFloor(event.target.value)}>
            <option value="">All Floors</option>
            {floors.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="input">
          <select aria-label="Seats" value={size} onChange={(event) => setSize(event.target.value)}>
            <option value="">Any size</option>
            <option value="2">2 Seats</option>
            <option value="4">4 Seats</option>
            <option value="6">6+ Seats</option>
          </select>
        </div>
        <div className="input">
          <select aria-label="AC or Non-AC" value={ac} onChange={(event) => setAc(event.target.value)}>
            <option value="">AC &amp; Non-AC</option>
            <option value="ac">AC</option>
            <option value="non">Non-AC</option>
          </select>
        </div>
      </div>

      <div className="ko-legend">
        {LEGEND.map((status) => (
          <span key={status} style={{ '--tone': TONES[status] }}><i />{status} <b>{tables.filter((table) => (!floor || table.floor === floor) && table.status === status).length}</b></span>
        ))}
      </div>

      <div className="ko-scroll ko-tables">
        {shown.map((table) => {
          const tone = TONES[table.status] ?? '#6B7280'
          const inCart = (carts[`${table.id}:${table.sessionId ?? 'new'}`] ?? []).reduce((sum, row) => sum + row.qty, 0)
          return (
            <button key={table.id} type="button" className="ko-table" style={{ '--tone': tone }} onClick={() => onPick(table)}>
              <span className="ko-table-name">{table.name}</span>
              <span className="ko-table-status"><i />{table.status}</span>
              <span className="ko-table-seats"><Icon path={mdiAccountGroupOutline} size={18} />{table.capacity}{table.ac && <Icon path={mdiSnowflake} size={14} className="ko-ac" />}</span>
              <small>{inCart ? `${inCart} ${inCart === 1 ? 'item' : 'items'} in cart` : occupancyLabel(table.occupancy) || table.floor}</small>
              {table.booking?.at && <small>Reserved {momentLabel(table.booking.at, timeZone)}</small>}
            </button>
          )
        })}
      </div>
      {!shown.length && <EmptyState image={noTables} title="No tables match the filters" />}
    </>
  )
}
