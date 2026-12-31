// A searchable dropdown of one master, with "Add …" inside the list, like the app's.
import { mdiCheck, mdiChevronDown, mdiChevronUp, mdiClose, mdiMagnify, mdiPlus } from '@mdi/js'
import { useId, useRef, useState } from 'react'
import Icon from '../../../../components/Icon.jsx'

export default function MasterSelect({ label, addLabel = label, required, error, value, options, onChange, onAdd, disabled }) {
  const id = useId()
  const toggle = useRef(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const selected = options.find(([key]) => key === value)?.[1]
  const found = options.filter(([, name]) => String(name).toLowerCase().includes(search.trim().toLowerCase()))

  const close = () => {
    setOpen(false)
    setSearch('')
  }

  const pick = (key) => {
    onChange(key)
    close()
    toggle.current.focus()
  }

  const onKeyDown = (event) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      close()
      toggle.current.focus()
    }
    // Enter in the search box picks the first match instead of saving the product.
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
      event.preventDefault()
      if (found.length) pick(found[0][0])
    }
  }

  return (
    <div className="field product-select" onKeyDown={onKeyDown} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && close()}>
      <label className="field-label" htmlFor={id}>{label} {required && <span className="required">*</span>}</label>
      <div className={`input ${error ? 'invalid' : ''}`}>
        <button ref={toggle} type="button" id={id} className="product-select-value" disabled={disabled} aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
          <span className={selected ? '' : 'muted'}>{selected || `Select ${label}`}</span>
          <Icon path={open ? mdiChevronUp : mdiChevronDown} />
        </button>
        {value && !disabled && <button type="button" className="product-select-clear" onClick={() => pick('')} aria-label={`Clear ${label}`}><Icon path={mdiClose} size={16} /></button>}
      </div>
      {open && (
        // Pressing inside the list must not move focus away and close it.
        <div className="product-menu" onMouseDown={(event) => event.target.tagName !== 'INPUT' && event.preventDefault()}>
          <div className="input">
            <Icon path={mdiMagnify} />
            <input autoFocus placeholder={`Search ${label}...`} aria-label={`Search ${label}`} value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <ul>
            {found.map(([key, name]) => (
              <li key={key}>
                <button type="button" className={key === value ? 'active' : ''} onClick={() => pick(key)}>{name}{key === value && <Icon path={mdiCheck} size={16} />}</button>
              </li>
            ))}
            {!found.length && <li className="muted">Nothing found</li>}
          </ul>
          {onAdd && <button type="button" className="product-menu-add" onClick={() => { close(); onAdd() }}><Icon path={mdiPlus} size={18} />Add {addLabel}</button>}
        </div>
      )}
      {error && <p className="error-text">{error}</p>}
    </div>
  )
}
