// Table Layout only knows the booking id, so this reads it, then shows it or its edit form.
import { useCallback, useState } from 'react'
import Loader from '../../../../components/Loader.jsx'
import Modal from '../../../../components/Modal.jsx'
import { getReservations } from '../../api/diningApi.js'
import useLoad from '../../hooks/useLoad.js'
import ReservationDetails from './ReservationDetails.jsx'
import ReservationForm from './ReservationForm.jsx'

export default function ReservationView({ reservationId, onClose, onChanged }) {
  const load = useCallback(() => getReservations().then((rows) => rows.find((row) => row.reservationId === reservationId) || null), [reservationId])
  const { data, error, reload } = useLoad(load)
  const [editing, setEditing] = useState(false)
  const changed = () => { reload(); onChanged() }

  if (!data) {
    return (
      <Modal label="Reservation" onClose={onClose} className="master-modal">
        <div className="mm-body">
          {error ? <p className="error-box">{error}</p> : data === null ? <p>This reservation is no longer available.</p> : <Loader />}
        </div>
      </Modal>
    )
  }
  if (editing) return <ReservationForm reservation={data} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); changed() }} />
  return <ReservationDetails reservation={data} onClose={onClose} onEdit={() => setEditing(true)} onChanged={changed} />
}
