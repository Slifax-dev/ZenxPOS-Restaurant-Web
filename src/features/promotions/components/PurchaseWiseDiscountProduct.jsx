// Product search box: type two letters, pick from the list.
import { mdiClose, mdiMagnify } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Loader from '../../../components/Loader.jsx'
import { money } from '../../../utils/format.js'
import { errorText } from '../../../utils/masters.js'
import { searchProducts } from '../api/purchaseWiseDiscountApi.js'

export default function PurchaseWiseDiscountProduct({ product, error, onSelect, onClear }) {
  const [text, setText] = useState(product?.productFullName ?? '')
  const [result, setResult] = useState({})
  const term = product ? '' : text.trim()
  const open = term.length >= 2
  const loading = open && result.term !== term

  useEffect(() => {
    if (term.length < 2) return undefined
    let live = true
    const timer = setTimeout(() => {
      searchProducts(term)
        .then((rows) => live && setResult({ term, rows }))
        .catch((failure) => live && setResult({ term, error: errorText(failure) }))
    }, 300)
    return () => { live = false; clearTimeout(timer) }
  }, [term])

  return (
    <div className="field">
      <label className="field-label" htmlFor="pwdProduct">Product Name <span className="required">*</span></label>
      <div className={`input ${error ? 'invalid' : ''}`}>
        <Icon path={mdiMagnify} />
        <input id="pwdProduct" autoComplete="off" placeholder="Type at least 2 letters of name or code" value={text}
          onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault() }}
          onChange={(event) => { setText(event.target.value); onClear() }} />
        {text && <button type="button" className="icon-button" aria-label="Clear product" onClick={() => { setText(''); onClear() }}><Icon path={mdiClose} size={16} /></button>}
      </div>
      {error && <p className="error-text">{error}</p>}
      {open && (
        <div className="pwd-results">
          {loading ? <Loader small /> : result.error ? <p className="error-text">{result.error}</p> : !result.rows.length ? <p className="muted">No products match “{term}”</p>
            : result.rows.map((row, index) => (
              <button key={`${row.productId}-${row.variantId}-${index}`} type="button" onClick={() => { setText(row.productFullName || ''); onSelect(row) }}>
                <span>{row.productFullName}{row.packSize ? ` · ${row.packSize}` : ''}<small>{row.productCode}{row.eanCode ? ` | ${row.eanCode}` : ''}</small></span>
                <b>{money(row.salePrice)}</b>
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
