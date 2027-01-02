// Live summary of the happy hour being filled in.
import { toDmy } from '../utils/couponRules.js'
import { groupTypeName, toTwelveHour } from '../utils/happyHourRules.js'

export default function HappyHourPreview({ values, isGroup }) {
  const { name, discount, active, products, groups, fromTime, toTime, fromDate, toDate } = values
  const days = fromDate && toDate ? Math.round((Date.parse(toDate) - Date.parse(fromDate)) / 86_400_000) : 0

  return (
    <section className="hh-card hh-preview">
      <div className="hh-preview-head">
        <h3>{name || 'Happy hour preview'}</h3>
        <span className={`status ${active ? 'completed' : 'cancelled'}`}>{active ? 'Active' : 'In-Active'}</span>
      </div>
      {isGroup ? (
        <>
          {groups.slice(0, 4).map((row) => (
            <div key={`${row.groupType}-${row.groupId}`} className="hh-ladder"><span>{groupTypeName(row.groupType)} · {row.groupName}</span><b>{row.discountPercentage}% off</b></div>
          ))}
          {groups.length > 4 && <p>+{groups.length - 4} more groups</p>}
          {!groups.length && <p>Add groups to see their discounts here.</p>}
        </>
      ) : (
        <>
          <strong>{discount ? `${discount}% off the menu` : 'Set a discount'}</strong>
          {products.length > 0 && <p>Except {products.length} item{products.length > 1 ? 's' : ''}</p>}
        </>
      )}
      {fromTime && toTime && <p>{toTwelveHour(fromTime)} – {toTwelveHour(toTime)}, daily</p>}
      {fromDate && toDate && <p>{toDmy(fromDate)} to {toDmy(toDate)}{days > 0 && ` · ${days} day${days > 1 ? 's' : ''}`}</p>}
    </section>
  )
}
