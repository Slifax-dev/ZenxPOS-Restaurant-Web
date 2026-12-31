// The row of count tiles that filters the kitchen screens.
import Icon from '../../../../components/Icon.jsx'

export default function StatusTiles({ tiles, counts, active, onChange }) {
  return (
    <div className="kot-tiles" role="tablist">
      {tiles.map((tile) => (
        <button key={tile.key} type="button" role="tab" aria-selected={active === tile.key} className="kot-tile" style={{ '--tone': tile.color }} onClick={() => onChange(tile.key)}>
          <span><Icon path={tile.icon} size={20} /></span>
          {tile.label}
          <b>{String(counts(tile)).padStart(2, '0')}</b>
        </button>
      ))}
    </div>
  )
}
