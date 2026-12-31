import Icon from '../../../../components/Icon.jsx'
import { RESERVATION_STATUS } from '../../utils/diningRules.js'

export default function ReservationPill({ status }) {
  const look = RESERVATION_STATUS[status] || RESERVATION_STATUS[1]
  return <span className="rv-pill" style={{ color: look.color, background: look.soft }}><Icon path={look.icon} size={13} />{look.label}</span>
}
