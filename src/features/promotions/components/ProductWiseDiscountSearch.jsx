// Type two letters, pick a product from the list.
import { mdiClose, mdiMagnify } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Loader from '../../../components/Loader.jsx'
import { errorText } from '../../../utils/masters.js'
import { money } from '../../../utils/format.js'
import { searchDiscountProducts } from '../api/productWiseDiscountApi.js'

export default function ProductWiseDiscountSearch({ id, label, placeholder, product, onSelect, onClear, error }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState({})
  const search = product ? '' : text.trim()

  useEffect(() => {
    if (search.length < 2) return undefined
    let live = true
    const timer = setTimeout(() => {
      searchDiscountProducts(search)
        .then((rows) => live && setResult({ search, rows }))
        .catch((failure) => live && setResult({ search, error: errorText(failure) }))
    }, 300)
    return () => { live = false; clearTimeout(timer) }
  }, [search])

  const loading = result.search !== search

  return (
    <div className="field full">
      <label className="field-label" htmlFor={id}>{label} <span className="required">*</span></label>
      <div className={`input ${error ? 'invalid' : ''}`}>
        <Icon path={mdiMagnify} />
        <input id={id} autoComplete="off" placeholder={placeholder} value={product ? product.name : text}
          onChange={(event) => { setText(event.target.value); if (product) onClear() }}
          onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault() }} />
        {(product || text) && <button type="button" className="pw-clear" aria-label={`Clear ${label}`} onClick={() => { setText(''); onClear() }}><Icon path={mdiClose} size={18} /></button>}
      </div>
      {search.length >= 2 && (
        <div className="pw-results">
          {loading ? <Loader small /> : result.error ? <p className="error-text">{result.error}</p> : !result.rows.length ? <p className="muted">No products match “{search}”</p> : result.rows.map((row, index) => (
            <button key={`${row.productId}-${row.variantId}-${index}`} type="button" onClick={() => { setText(''); onSelect(row) }}>
              <span>{row.productFullName}{row.packSize ? ` · ${row.packSize}` : ''}<small>{row.productCode}{row.eanCode ? ` | ${row.eanCode}` : ''}</small></span>
              <b>{money(row.salePrice)}</b>
            </button>
          ))}
        </div>
      )}
      {error && <p className="error-text">{error}</p>}
    </div>
  )
}
