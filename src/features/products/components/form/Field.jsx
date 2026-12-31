// Label, box and error message, shared by every product form field. `children` is one input or select.
import { cloneElement, useId } from 'react'

export default function Field({ label, required, error, full, prefix, suffix, children }) {
  const id = useId()
  return (
    <div className={`field ${full ? 'full' : ''}`}>
      <label className="field-label" htmlFor={id}>{label} {required && <span className="required">*</span>}</label>
      <div className="product-control">
        <div className={`input ${error ? 'invalid' : ''}`}>
          {prefix && <span className="muted">{prefix}</span>}
          {cloneElement(children, { id })}
          {suffix && <span className="muted">{suffix}</span>}
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  )
}
