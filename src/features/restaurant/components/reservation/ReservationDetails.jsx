// One booking with the actions the server allows: arrival, hold, cancel, no-show.
import { mdiAccountCheckOutline, mdiAccountOffOutline, mdiCalendarClockOutline, mdiClockPlusOutline, mdiClose, mdiCloseCircleOutline, mdiPencilOutline } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'
import { showToast } from '../../../../components/toastStore.js'
import { errorText } from '../../../../utils/masters.js'
import { reservationAction } from '../../api/diningApi.js'
import { canDo } from '../../utils/diningRules.js'
import { laterBy15, momentLabel } from '../../utils/storeTime.js'
import ReservationPill from './ReservationPill.jsx'

const DONE = { arrived: 'Arrival recorded', extend: 'Hold extended by 15 minutes', cancel: 'Reservation cancelled', noshow: 'Marked as no-show' }

export default function ReservationDetails({ reservation, onClose, onEdit, onChanged }) {
  const user = useSelector((state) => state.auth.user)
  const [now] = useState(() => Date.now())
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const canEdit = canDo(user, 'tablereservation', 'edit')
  const holdEnd = Date.parse(reservation.holdUntil)
  const booked = reservation.status === 1
  const zone = user?.timeZone

  const act = async (action) => {
    if ((action === 'cancel' || action === 'noshow') && !window.confirm(action === 'cancel' ? 'Cancel this booking?' : 'Mark this booking as no-show?')) return
    setBusy(action)
    setError('')
    try {
      await reservationAction(action, {
        reservationId: reservation.reservationId,
        remarks: reservation.remarks || null,
        ...(action === 'extend' ? { holdUntil: laterBy15(reservation.holdUntil) } : {}),
      })
      showToast('success', 'Success', DONE[action])
      onChanged()
    } catch (failure) {
      setError(errorText(failure))
    }
    setBusy('')
  }

  const actionButton = (key, label, icon) => (
    <button type="button" className="secondary-button" disabled={Boolean(busy)} onClick={() => act(key)}>
      <Icon path={icon} />{busy === key ? 'Please wait…' : label}
    </button>
  )

  const facts = [
    ['Guest', reservation.customerName],
    ['Mobile', reservation.customerMobile],
    ['Date and time', momentLabel(reservation.reservationTime, zone)],
    ['Table', reservation.tableName || reservation.tableCode],
    ['Party size', reservation.noOfPersons],
    ['Duration', reservation.durationMinutes ? `${reservation.durationMinutes} min` : ''],
    ['Hold begins', momentLabel(reservation.holdFrom, zone)],
    ['Arrival deadline', momentLabel(reservation.holdUntil, zone)],
    ...(reservation.arrivedAt ? [['Arrived', momentLabel(reservation.arrivedAt, zone)]] : []),
    ...(reservation.remarks ? [['Note', reservation.remarks]] : []),
  ]

  return (
    <Modal label="Reservation Details" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiCalendarClockOutline} size={22} /></span>
        <div><h2>Reservation Details</h2></div>
        <ReservationPill status={reservation.status} />
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        <dl className="rs-facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}
        </dl>
        {booked && canEdit && (
          <div className="rv-actions">
            {!reservation.arrivedAt && now >= Date.parse(reservation.arrivalFrom ?? reservation.checkInFrom) && now <= holdEnd && actionButton('arrived', 'Record arrival', mdiAccountCheckOutline)}
            {Number.isFinite(holdEnd) && actionButton('extend', 'Extend hold 15 min', mdiClockPlusOutline)}
            {actionButton('cancel', 'Cancel booking', mdiCloseCircleOutline)}
            {!reservation.arrivedAt && now > holdEnd && actionButton('noshow', 'No-show', mdiAccountOffOutline)}
          </div>
        )}
        {error && <p className="error-box" role="alert">{error}</p>}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
        {booked && canEdit && <button type="button" className="primary-button" onClick={onEdit}><Icon path={mdiPencilOutline} />Edit</button>}
      </footer>
    </Modal>
  )
}
