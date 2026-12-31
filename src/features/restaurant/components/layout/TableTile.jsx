import { mdiAccountGroupOutline, mdiSnowflake } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { LAYOUT_STATUS, occupancyLabel } from '../../utils/diningRules.js'
import { momentLabel } from '../../utils/storeTime.js'
import { seatsLabel } from '../../utils/tableRules.js'
import TableDrawing from './TableDrawing.jsx'

export default function TableTile({ table, timeZone, onClick }) {
  const look = LAYOUT_STATUS[table.layoutStatus] || LAYOUT_STATUS.Maintenance
  const occupancy = table.live?.occupancy
  const booking = table.live?.nextReservation
  const detail = (!['cleaning', 'paid_occupied'].includes(occupancy?.state) && occupancyLabel(occupancy))
    || (booking ? `Reserved ${momentLabel(booking.at, timeZone)}` : table.layoutStatus === 'Maintenance' ? 'Not in service' : 'Click to view details')

  return (
    <button type="button" className={`tl-tile${table.layoutStatus === 'Maintenance' ? ' off' : ''}`} style={{ '--tone': look.color, '--soft': look.soft }} onClick={onClick}>
      <span className="tl-top">
        <span className="tl-pill"><Icon path={look.icon} size={13} />{table.layoutStatus}</span>
        {table.ac && <Icon path={mdiSnowflake} size={16} className="tl-ac" />}
      </span>
      <TableDrawing seats={table.people} name={table.tableName} busy={!['Available', 'Maintenance'].includes(table.layoutStatus)} />
      <span className="tl-seats"><Icon path={mdiAccountGroupOutline} size={15} />{seatsLabel(table.people)}</span>
      <small>{detail}</small>
    </button>
  )
}
