// Section cards, fact tiles, offer preview and empty list shared by the discount screens.
import noItems from '../../../assets/empty/NoItemsSmall.png'
import Icon from '../../../components/Icon.jsx'
import '../discountSection.css'

export function Section({ icon, title, subtitle, action, children }) {
  return (
    <section className="dsc-card">
      <header>
        <span><Icon path={icon} size={18} /></span>
        <div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
        {action}
      </header>
      {children}
    </section>
  )
}

export function Tiles({ items }) {
  return (
    <dl className="dsc-tiles">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}
    </dl>
  )
}

// Dates are YYYY-MM-DD; shown as the app shows them, with the number of days.
export function Preview({ icon, title, active, from, to, children }) {
  const dmy = (iso) => iso.split('-').reverse().join('-')
  const days = from && to ? Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1 : 0
  return (
    <section className="dsc-preview">
      <header>
        <Icon path={icon} size={18} /><h3>{title}</h3>
        <span className={`status ${active ? 'completed' : 'cancelled'}`}>{active ? 'Active' : 'In-Active'}</span>
      </header>
      {children}
      {from && to && <p className="dsc-dates">{dmy(from)} to {dmy(to)}{days > 0 && ` · ${days} day${days > 1 ? 's' : ''}`}</p>}
    </section>
  )
}

export function DiscountEmpty({ image = noItems, title, hint, action, onAction }) {
  return (
    <div className="empty-state">
      {image && <img src={image} alt="" />}
      <strong>{title}</strong>
      <p>{hint}</p>
      <button type="button" className="secondary-button dsc-empty-action" onClick={onAction}>{action}</button>
    </div>
  )
}
