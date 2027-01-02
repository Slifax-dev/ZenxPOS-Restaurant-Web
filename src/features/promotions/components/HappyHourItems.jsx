// Items that keep their normal price during the happy hour.
import { mdiClose, mdiDeleteOutline } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Loader from '../../../components/Loader.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import { searchProducts } from '../api/happyHourApi.js'

export default function HappyHourItems({ items, onAdd, onRemove }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState({})
  const search = text.trim()

  useEffect(() => {
    if (search.length < 2) return undefined
    let live = true
    const timer = setTimeout(() => {
      searchProducts(search)
        .then((rows) => live && setResult({ search, rows }))
        .catch((failure) => live && setResult({ search, error: errorText(failure) }))
    }, 300)
    return () => { live = false; clearTimeout(timer) }
  }, [search])

  const pick = (product) => {
    if (items.some((item) => item.productId === product.productId)) {
      showToast('error', 'Duplicate Item', `${product.productFullName} is already added to the exempted list.`)
      return
    }
    const { productId, variantId, productCode, packSize, mrp, productFullName } = product
    onAdd({ id: '', productId, variantId, productCode, packSize, mrp, productFullName })
    setText('')
  }

  return (
    <div className="field full">
      <label className="field-label" htmlFor="hhSearch">Exempted Items ({items.length})</label>
      <div className="input">
        <input id="hhSearch" placeholder="Search an item to exclude (2+ letters)" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()} />
        {text && <button type="button" className="hh-clear" onClick={() => setText('')} aria-label="Clear search"><Icon path={mdiClose} size={16} /></button>}
      </div>
      {search.length >= 2 && (
        <div className="hh-results">
          {result.search !== search ? <Loader small /> : result.error ? <p className="error-text">Couldn’t load products. Check the connection.</p> : !result.rows.length ? <p className="muted">No products match “{search}”</p> : result.rows.map((product) => (
            <button key={`${product.productId}-${product.variantId}`} type="button" onClick={() => pick(product)}>
              <span>{product.productFullName}<small>{[product.productCode, product.packSize, product.eanCode].filter(Boolean).join(' · ')}</small></span>
              <em>{items.some((item) => item.productId === product.productId) ? 'Added' : 'Add'}</em>
            </button>
          ))}
        </div>
      )}
      {!items.length && <p className="muted pr-hint">No items excluded. The discount applies to the whole menu.</p>}
      {items.length > 0 && (
        <ul className="hh-list">
          {items.map((item) => (
            <li key={`${item.productId}-${item.variantId}`}>
              <span>{item.productFullName || '-'}<small>{[item.productCode, item.packSize].filter(Boolean).join(' · ')}</small></span>
              <b>{item.mrp === undefined || item.mrp === null || item.mrp === '' ? '-' : `₹${Number(item.mrp).toFixed(2)}`}</b>
              <button type="button" className="icon-button row-edit" onClick={() => onRemove(item)} aria-label={`Remove ${item.productFullName}`}><Icon path={mdiDeleteOutline} size={18} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
