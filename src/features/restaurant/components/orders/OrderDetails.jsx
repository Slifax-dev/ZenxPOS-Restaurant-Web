// Waiter (optional) and, for a new table, the number of guests.
import { mdiAccountOutline } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import NumberStepper from '../NumberStepper.jsx'

export default function OrderDetails({ waiters, waiterId, onWaiter, guests, capacity, onGuests, disabled }) {
  return (
    <div className="ko-details">
      <div className="input">
        <Icon path={mdiAccountOutline} className="field-icon" />
        <select aria-label="Waiter" value={waiterId} disabled={disabled} onChange={(event) => onWaiter(event.target.value)}>
          <option value="">No waiter</option>
          {waiters.map((waiter) => <option key={waiter.id} value={waiter.id}>{waiter.name}</option>)}
        </select>
      </div>
      {onGuests && <NumberStepper label="Guests" value={guests} min={1} max={Math.max(1, capacity)} unit={guests === 1 ? 'Guest' : 'Guests'} onChange={onGuests} />}
    </div>
  )
}
