// New / edit booking: guest, date and time, then only the tables that are free for it.
import {
  mdiAccountOutline, mdiAlertCircleOutline, mdiCalendarCheckOutline, mdiCalendarClockOutline, mdiCalendarOutline,
  mdiCellphone, mdiCheckCircleOutline, mdiClockOutline, mdiLoading, mdiNoteTextOutline, mdiTableChair,
} from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import Icon from '../../../../components/Icon.jsx'
import { errorText } from '../../../../utils/masters.js'
import { findCustomer, getFreeTables, saveReservation } from '../../api/diningApi.js'
import { MAX_GUESTS } from '../../utils/diningRules.js'
import { dayLabel, prettyTime, serverDate, storeParts } from '../../utils/storeTime.js'
import { seatsLabel } from '../../utils/tableRules.js'
import FormModal from '../FormModal.jsx'
import NumberStepper from '../NumberStepper.jsx'
import './reservationForm.css'

const MOBILE = /^[6-9]\d{9}$/

export default function ReservationForm({ reservation, lockedTable, onClose, onSaved }) {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [now] = useState(() => storeParts(Date.now(), timeZone))
  const [start] = useState(() => (reservation ? storeParts(reservation.reservationTime, timeZone) : { date: now.date, time: '' }))
  const [seed] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)
  const limit = lockedTable?.people || MAX_GUESTS

  const [mobile, setMobile] = useState(reservation?.customerMobile || '')
  const [name, setName] = useState(reservation?.customerName || '')
  const [typedName, setTypedName] = useState(Boolean(reservation))
  const [date, setDate] = useState(start.date)
  const [time, setTime] = useState(start.time)
  const [guests, setGuests] = useState(Number(reservation?.noOfPersons) || Math.min(2, limit))
  const [tableId, setTableId] = useState(String(lockedTable?.id ?? reservation?.tableId ?? ''))
  const [note, setNote] = useState(reservation?.remarks || '')
  const [errors, setErrors] = useState({})
  const [free, setFree] = useState({})
  const [attempt, setAttempt] = useState(0) // raised by Retry to check the tables again

  // Fill the name of a guest we already know.
  useEffect(() => {
    if (reservation || !MOBILE.test(mobile)) return undefined
    let live = true
    const timer = setTimeout(() => findCustomer(mobile)
      .then((customer) => { if (live && customer && !typedName) setName(customer.customerName) })
      .catch(() => {}), 350)
    return () => { live = false; clearTimeout(timer) }
  }, [mobile, reservation, typedName])

  const slot = date && time ? `${date}|${time}|${guests}|${attempt}` : ''
  useEffect(() => {
    if (!slot) return undefined
    let live = true
    const [day, at, persons] = slot.split('|')
    const timer = setTimeout(() => getFreeTables({
      reserveDate: serverDate(day), reserveTime: at, noOfPersons: Number(persons),
      durationMinutes: reservation?.durationMinutes || undefined, reservationId: reservation?.reservationId ?? null,
    })
      .then((tables) => live && setFree({ slot, tables }))
      .catch((failure) => live && setFree({ slot, tables: [], error: errorText(failure) })), 250)
    return () => { live = false; clearTimeout(timer) }
  }, [slot, reservation])

  const checking = Boolean(slot) && free.slot !== slot
  const tables = free.slot === slot ? free.tables : []
  const chosen = tables.find((table) => String(table.id) === tableId)
  const hint = !slot ? 'Pick the date and time to see the free tables.'
    : checking ? 'Checking availability…'
      : free.error || (lockedTable ? (chosen ? `${lockedTable.tableName} is available.` : `${lockedTable.tableName} is not available. Choose another date or time.`)
        : tables.length ? `${tables.length} ${tables.length === 1 ? 'table' : 'tables'} available.` : 'No available tables for this time and party size.')

  const validate = () => {
    const found = {}
    if (!reservation && !MOBILE.test(mobile)) found.mobile = 'Enter a valid 10-digit mobile number.'
    if (!reservation && !name.trim()) found.name = 'Enter the customer name.'
    if (!date) found.date = 'Pick a date.'
    if (!time) found.time = 'Pick a time.'
    const changed = !reservation || date !== start.date || time !== start.time
    const current = storeParts(Date.now(), timeZone)
    if (date && time && changed && `${date} ${time}` < `${current.date} ${current.time}`) found.time = 'This time has already passed.'
    if (!chosen) found.table = checking ? 'Wait for the table check.' : 'Select a free table.'
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveReservation({
    ...(reservation ? { reservationId: reservation.reservationId } : { requestKey: `${seed}-${tableId}-${date}-${time}-${guests}-${mobile}` }),
    tableId: Number(tableId),
    customerName: name.trim(),
    customerMobile: mobile,
    noOfPersons: guests,
    reserveDate: serverDate(date),
    reserveTime: time,
    remarks: note.trim() || null,
  })

  // Green when a table is free, red when none is.
  const state = !slot || checking ? '' : free.error || !tables.length || (lockedTable && !chosen) ? 'bad' : 'good'
  const stateIcon = checking ? mdiLoading : state === 'good' ? mdiCheckCircleOutline : state === 'bad' ? mdiAlertCircleOutline : mdiClockOutline
  const ready = chosen && name.trim()

  const field = (key, label, icon, control, required = true) => (
    <div className="field">
      <label className="field-label" htmlFor={`rv-${key}`}>{label} {required && <span className="required">*</span>}</label>
      <div className={`input ${errors[key] ? 'invalid' : ''}`}><Icon path={icon} className="field-icon" />{control}</div>
      {errors[key] && <p className="error-text">{errors[key]}</p>}
    </div>
  )

  return (
    <FormModal
      className="rv-modal"
      icon={mdiCalendarClockOutline}
      title={reservation ? 'Edit Reservation' : 'New Reservation'}
      editing={Boolean(reservation)}
      hint="Book a table for a guest in advance"
      submitLabel={checking ? 'Checking tables…' : reservation ? 'Update Reservation' : 'Book Table'}
      validate={validate}
      save={save}
      savedMessage={reservation ? 'Reservation updated' : 'Table booked'}
      onClose={onClose}
      onSaved={() => onSaved(date)}
    >
      <h3 className="rv-section">Customer</h3>
      <div className="rv-two">
        {/* The server does not change the guest of an existing booking. */}
        {field('mobile', 'Mobile Number', mdiCellphone, <input id="rv-mobile" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={mobile} disabled={Boolean(reservation)} onChange={(event) => setMobile(event.target.value.replace(/\D/g, ''))} />)}
        {field('name', 'Customer Name', mdiAccountOutline, <input id="rv-name" maxLength={40} placeholder="e.g. Ravi Kumar" value={name} disabled={Boolean(reservation)} onChange={(event) => { setName(event.target.value); setTypedName(Boolean(event.target.value)) }} />)}
      </div>

      <h3 className="rv-section">Booking</h3>
      <div className="rv-two">
        {field('date', 'Date', mdiCalendarOutline, <input id="rv-date" type="date" min={reservation ? undefined : now.date} value={date} onChange={(event) => setDate(event.target.value)} />)}
        {field('time', 'Time', mdiClockOutline, <input id="rv-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} />)}
        <div className="field">
          <span className="field-label">Guests <span className="required">*</span></span>
          <NumberStepper label="Guests" value={guests} min={1} max={limit} unit={guests === 1 ? 'Guest' : 'Guests'} onChange={setGuests} />
        </div>
        {field('table', 'Table', mdiTableChair, (
          <select id="rv-table" value={chosen ? tableId : ''} disabled={Boolean(lockedTable) || !tables.length} onChange={(event) => setTableId(event.target.value)}>
            <option value="">{!slot ? 'Pick date and time first' : checking ? 'Checking tables…' : tables.length ? 'Select table' : 'No free table'}</option>
            {tables.map((table) => <option key={table.id} value={table.id}>{`${table.name} · ${table.floorName} · ${seatsLabel(table.seats)}`}</option>)}
          </select>
        ))}
      </div>

      <p className={`rv-hint ${state}`} role="status">
        <Icon path={stateIcon} size={16} className={checking ? 'spin' : undefined} />
        <span>{hint}</span>
        {free.error && !checking && <button type="button" onClick={() => setAttempt(attempt + 1)}>Retry</button>}
      </p>

      {field('note', 'Note', mdiNoteTextOutline, <textarea id="rv-note" rows={2} maxLength={160} placeholder="Optional, e.g. birthday, baby chair, window side" value={note} onChange={(event) => setNote(event.target.value)} />, false)}

      <p className={`rv-summary ${ready ? 'ready' : ''}`}>
        <Icon path={mdiCalendarCheckOutline} size={20} />
        <span>
          {ready
            ? <>Table <b>{chosen.name}</b> for <b>{guests} {guests === 1 ? 'guest' : 'guests'}</b>, <b>{dayLabel(date, now.date)} at {prettyTime(time)}</b>, in the name of <b>{name.trim()}</b>.</>
            : 'Fill in the customer, time and table to see the booking summary.'}
        </span>
      </p>
      {Object.keys(errors).length > 0 && <p className="error-box" role="alert">Fix the highlighted fields to save this reservation.</p>}
    </FormModal>
  )
}
