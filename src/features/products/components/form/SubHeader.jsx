export default function SubHeader({ title, subtitle, count, right }) {
  return (
    <div className="product-subheader">
      <div>
        <h3>{title}</h3>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {count !== undefined && <span className="product-count">{count}</span>}
      {right}
    </div>
  )
}
