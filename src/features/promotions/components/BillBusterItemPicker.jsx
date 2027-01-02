// Type to search a dish, pick it from the list below the box.
import { mdiMagnify } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import { errorText } from '../../../utils/masters.js'
import { searchItems } from '../api/billBusterApi.js'

export default function BillBusterItemPicker({ id, name, invalid, onPick }) {
  const [text, setText] = useState(null) // null until the box is being used
  const [result, setResult] = useState({})
  const open = text !== null

  useEffect(() => {
    if (text === null) return undefined
    let live = true
    const timer = setTimeout(() => {
      searchItems(text.trim())
        .then((rows) => live && setResult({ text, rows }))
        .catch((failure) => live && setResult({ text, error: errorText(failure, 'Could not load items.') }))
    }, 300)
    return () => { live = false; clearTimeout(timer) }
  }, [text])

  const loading = result.text !== text

  return (
    <div className="bb-picker" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setText(null)}>
      <div className={`input ${invalid ? 'invalid' : ''}`}>
        <Icon path={mdiMagnify} />
        <input id={id} autoComplete="off" placeholder="Search item name" value={open ? text : name}
          onFocus={() => setText('')} onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault()
            if (event.key === 'Escape' && open) { event.stopPropagation(); setText(null) }
          }} />
      </div>
      {open && (
        <ul className="bb-options">
          {loading ? <li className="muted">Loading…</li> : result.error ? <li className="error-text">{result.error}</li> : !result.rows.length ? <li className="muted">No items found.</li>
            : result.rows.map((item) => (
              <li key={item.variantId}>
                <button type="button" onClick={() => { onPick(item); setText(null) }}>{[item.productFullName, item.packSize, item.eanCode].filter(Boolean).join(' · ')}</button>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}
