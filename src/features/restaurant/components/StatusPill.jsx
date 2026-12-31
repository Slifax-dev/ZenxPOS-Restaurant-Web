import { isActive } from '../utils/tableRules.js'

export default function StatusPill({ row }) {
  return <span className={`status ${isActive(row) ? 'completed' : 'cancelled'}`}>{isActive(row) ? 'Active' : 'In-Active'}</span>
}
