// A wooden table with its chairs, seen from above. Big tables get one chair at each end.
const chairs = (count) => Array.from({ length: count }, (_, index) => <i key={index} />)

export default function TableDrawing({ seats, name, busy }) {
  const count = Math.min(seats, 12)
  const ends = count >= 6 ? 1 : 0
  const rest = count - ends * 2
  return (
    <span className={`tl-drawing${count <= 2 ? ' round' : ''}${busy ? ' busy' : ''}`}>
      <span className="tl-row top">{chairs(Math.ceil(rest / 2))}</span>
      <span className="tl-middle">
        {ends > 0 && <i className="end left" />}
        <span className="tl-wood" style={{ '--long': Math.ceil(rest / 2) }}><b>{name}</b></span>
        {ends > 0 && <i className="end right" />}
      </span>
      <span className="tl-row bottom">{chairs(Math.floor(rest / 2))}</span>
    </span>
  )
}
