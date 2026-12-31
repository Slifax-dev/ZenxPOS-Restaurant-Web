// Popup of one table with the actions allowed right now.
import {
  mdiCalendarClockOutline, mdiCalendarPlus, mdiClipboardListOutline, mdiClose, mdiPlusCircleOutline, mdiReceiptTextCheckOutline, mdiSwapHorizontal, mdiTableChair,
} from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'
import { occupancyLabel } from '../../utils/diningRules.js'
import { momentLabel } from '../../utils/storeTime.js'
import { seatsLabel } from '../../utils/tableRules.js'

const BUTTONS = {
  reservation: ['View Reservation', mdiCalendarClockOutline],
  reserve: ['Reserve Table', mdiCalendarPlus],
  viewOrder: ['View Order', mdiClipboardListOutline],
  shift: ['Shift Table', mdiSwapHorizontal],
  bill: ['Close Bill', mdiReceiptTextCheckOutline],
  startOrder: ['Start Order', mdiPlusCircleOutline],
  addItems: ['Add Items', mdiPlusCircleOutline],
}

export default function TableDetails({ table, actions, timeZone, onAction, onClose }) {
  const booking = table.live?.nextReservation
  const facts = [
    ['Floor', table.floorName],
    ['Table type', table.typeName],
    ['Seats', seatsLabel(table.people)],
    ['AC / Non-AC', table.ac ? 'AC' : 'Non-AC'],
    ['Occupancy', occupancyLabel(table.live?.occupancy) || table.layoutStatus],
    ...(booking ? [
      ['Next reservation', momentLabel(booking.at, timeZone)],
      ['Hold begins', momentLabel(booking.holdFrom, timeZone)],
      ['Arrival deadline', momentLabel(booking.holdUntil, timeZone)],
    ] : []),
  ]

  return (
    <Modal label="Table Details" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiTableChair} size={22} /></span>
        <div><h2>Table {table.tableName}</h2><p>{table.floorName}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        <dl className="rs-facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}
        </dl>
        {table.live?.reservationConflict && <p className="error-box">The people at this table overlap the next reservation.</p>}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
        {actions.map((key, index) => (
          <button key={key} type="button" className={index === actions.length - 1 ? 'primary-button' : 'secondary-button'} onClick={() => onAction(key)}>
            <Icon path={BUTTONS[key][1]} />{BUTTONS[key][0]}
          </button>
        ))}
      </footer>
    </Modal>
  )
}
