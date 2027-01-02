// A dropdown that can be searched, like the app's. `options` is a list of [value, label].
import { useState } from 'react'

export default function SearchSelect({ id, value, options, placeholder, disabled, label, onChange }) {
  const [typed, setTyped] = useState(null) // null while the list is closed
  const chosen = options.find(([key]) => String(key) === String(value))?.[1] ?? ''
  const found = options.filter(([, text]) => String(text).toLowerCase().includes((typed ?? '').trim().toLowerCase()))
  const pick = (key) => { onChange(String(key)); setTyped(null) }

  return (
    <div className="pr-select" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setTyped(null)}>
      <input id={id} aria-label={label} autoComplete="off" disabled={disabled} placeholder={chosen || placeholder} value={typed ?? chosen}
        onFocus={() => setTyped('')} onClick={() => typed === null && setTyped('')} onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') { event.preventDefault(); if (typed !== null && found.length) pick(found[0][0]) }
          if (event.key === 'Escape' && typed !== null) { event.stopPropagation(); setTyped(null) }
        }} />
      {typed !== null && (
        <ul>
          {value !== '' && <li><button type="button" onClick={() => pick('')}>{placeholder}</button></li>}
          {found.map(([key, text]) => <li key={key}><button type="button" className={String(key) === String(value) ? 'on' : undefined} onClick={() => pick(key)}>{text}</button></li>)}
          {!found.length && <li className="muted">No matches</li>}
        </ul>
      )}
    </div>
  )
}
