import { mdiCalendarClockOutline, mdiFoodOutline, mdiLayersTripleOutline, mdiLoading, mdiPlus, mdiStairsUp, mdiTrashCanOutline } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import { showToast } from '../../../components/toastStore.js'
import { money } from '../../../utils/format.js'
import { errorText } from '../../../utils/masters.js'
import Choices from '../../restaurant/components/Choices.jsx'
import PromoScreen from './PromoScreen.jsx'
import { STATUS_CHOICES } from '../../restaurant/utils/tableRules.js'
import { deleteSchemeTier, findSchemes, saveScheme } from '../api/purchaseWiseDiscountApi.js'
import { toDmy, toIso } from '../utils/couponRules.js'
import { Preview, Section, Tiles } from './DiscountSection.jsx'
import PurchaseWiseDiscountProduct from './PurchaseWiseDiscountProduct.jsx'

let rowCounter = 0
const newRow = (tier = {}) => ({ key: (rowCounter += 1), id: tier.id ?? '', purchaseQty: String(tier.purchaseQty ?? ''), salePrice: String(tier.salePrice ?? '') })
const digits = (value) => value.replace(/\D/g, '')
const decimal = (value) => value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')

export default function PurchaseWiseDiscountForm({ record, onEditExisting, onClose, onSaved }) {
  const [product, setProduct] = useState(record ?? null)
  const [fromDate, setFromDate] = useState(toIso(record?.fromDate))
  const [toDate, setToDate] = useState(toIso(record?.toDate))
  const [active, setActive] = useState(record ? Number(record.status) !== 0 : true)
  const [rows, setRows] = useState(() => (record?.discounts?.length ? record.discounts.map(newRow) : [newRow()]))
  const [existing, setExisting] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [errors, setErrors] = useState({})
  const unit = Number(product?.salePrice) || 0

  // A product should have one scheme only, so offer to edit the one it has.
  const select = async (item) => {
    setProduct(item)
    setExisting(null)
    setErrors({})
    if (record) return
    try {
      const found = await findSchemes(item.productId, item.variantId)
      if (found?.length) setExisting(found[0])
    } catch {
      // The server still checks for a duplicate on save.
    }
  }
  const clear = () => { setProduct(null); setExisting(null); setErrors({}) }

  const update = (key, patch) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)))
    setErrors({})
  }
  const remove = async (row) => {
    // Saved tiers are deleted on the server straight away, so confirm first.
    if (row.id !== '') {
      if (!window.confirm(`Delete the tier "Buy ${row.purchaseQty || '-'} @ ₹${row.salePrice || '-'}" from the saved scheme?`)) return
      setDeleting(row.key)
      try {
        const response = await deleteSchemeTier(row.id)
        showToast('success', 'Success', response.message || 'Tier deleted')
      } catch (failure) {
        showToast('error', 'Could not delete tier', errorText(failure))
        setDeleting(null)
        return
      }
      setDeleting(null)
    }
    setRows((current) => current.filter((entry) => entry.key !== row.key))
    setErrors({})
  }

  const validate = () => {
    const found = {}
    const tiers = {}
    if (!(Number(product?.productId) > 0 && Number(product?.variantId) > 0)) found.product = 'Select a product from the search list.'
    if (!fromDate) found.fromDate = 'Pick a start date.'
    if (!toDate) found.toDate = 'Pick an end date.'
    else if (fromDate && toDate < fromDate) found.toDate = 'End date cannot be before the start date.'
    const seen = new Set()
    rows.forEach((row) => {
      const qty = Number(row.purchaseQty) || 0
      const price = Number(row.salePrice) || 0
      const error = {}
      if (qty <= 0) error.purchaseQty = 'Enter a quantity'
      if (price <= 0) error.salePrice = 'Enter a price'
      else if (unit > 0 && price > unit) {
        const each = qty > 1 ? Math.round((price / qty) * 100) / 100 : price
        error.salePrice = qty > 1 && each <= unit
          ? `Enter ${money(each)} per unit. ${qty} units at that price total ${money(each * qty)}.`
          : `Price per unit cannot exceed ${money(unit)}.`
      } else if (Math.abs(price * 100 - Math.round(price * 100)) > 0.000001) error.salePrice = 'Enter a price with up to two decimal places.'
      if (qty > 0) {
        if (seen.has(qty)) error.purchaseQty = 'Quantity used twice'
        seen.add(qty)
      }
      if (error.purchaseQty || error.salePrice) tiers[row.key] = error
    })
    if (!rows.length) found.scheme = 'Add at least one tier.'
    else if (Object.keys(tiers).length) found.scheme = 'Fix the highlighted tiers.'
    setErrors({ ...found, tiers })
    return !Object.keys(found).length
  }

  const save = () => saveScheme({
    ...(record ? { id: record.id } : {}),
    productId: Number(product.productId),
    variantId: Number(product.variantId),
    fromDate: toDmy(fromDate),
    toDate: toDmy(toDate),
    status: active ? 1 : 0,
    discounts: rows.map((row) => ({ ...(record ? { id: row.id || null } : {}), purchaseQty: Number(row.purchaseQty), salePrice: Number(row.salePrice) })),
  })

  const date = (name, label, value, set, min) => (
    <div className="field">
      <label className="field-label" htmlFor={name}>{label} <span className="required">*</span></label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}><input id={name} type="date" min={min} value={value} onChange={(event) => { set(event.target.value); setErrors({}) }} /></div>
      {errors[name] && <p className="error-text">{errors[name]}</p>}
    </div>
  )

  // The preview's price ladder: complete tiers, smallest quantity first.
  const ladder = rows.filter((row) => Number(row.purchaseQty) > 0 && Number(row.salePrice) > 0)
    .sort((a, b) => Number(a.purchaseQty) - Number(b.purchaseQty))

  return (
    <PromoScreen title={record ? 'Edit Purchase Scheme' : 'New Purchase Scheme'} editing={Boolean(record)} icon={mdiLayersTripleOutline} className="wide-form dsc-modal" hint="Lower the unit price when customers buy more" validate={validate} save={save} savedMessage={record ? 'Scheme updated' : 'Scheme added'} submitLabel={record ? 'Update Scheme' : 'Save Scheme'} onClose={onClose} onSaved={onSaved}>
      <div className="dsc-layout">
        <div>
      <Section icon={mdiFoodOutline} title="Product" subtitle="Which menu item gets the bulk price?">
      <PurchaseWiseDiscountProduct product={product} error={errors.product} onSelect={select} onClear={clear} />
      {product && <Tiles items={[['Product Code', product.productCode], ['Pack Size', product.packSize], ['MRP', money(product.mrp)], ['Sale Price', money(product.salePrice)]]} />}
      {existing && (
        <p className="error-box">This item already has a purchase scheme.<button type="button" className="retry" onClick={() => onEditExisting(existing)}>Load &amp; edit it</button></p>
      )}
      </Section>

      <Section icon={mdiLayersTripleOutline} title="Price Tiers" subtitle="Price per unit when the customer buys at least this many"
        action={<button type="button" className="secondary-button pwd-add" onClick={() => { setRows([...rows, newRow()]); setErrors({}) }}><Icon path={mdiPlus} size={16} />Add Tier</button>}>
      {rows.map((row, index) => {
        const error = errors.tiers?.[row.key] ?? {}
        const qty = Number(row.purchaseQty)
        const price = Number(row.salePrice)
        return (
          <div key={row.key} className="pwd-tier">
            {[['purchaseQty', 'Buy Quantity', digits, 5, 'numeric', 'e.g. 5'], ['salePrice', 'Price per Unit', decimal, 10, 'decimal', unit ? `Below ${unit}` : 'e.g. 90']].map(([name, label, clean, max, mode, placeholder]) => (
              <div key={name} className="field">
                <label className="field-label" htmlFor={`${name}-${row.key}`}>{label} <span className="required">*</span></label>
                <div className={`input ${error[name] ? 'invalid' : ''}`}>
                  <input id={`${name}-${row.key}`} inputMode={mode} maxLength={max} placeholder={placeholder} value={row[name]} onChange={(event) => update(row.key, { [name]: clean(event.target.value) })} />
                </div>
                {error[name] && <p className="error-text">{error[name]}</p>}
              </div>
            ))}
            {rows.length > 1 && (
              <button type="button" className="icon-button" aria-label={`Remove tier ${index + 1}`} disabled={deleting !== null} onClick={() => remove(row)}>
                <Icon path={deleting === row.key ? mdiLoading : mdiTrashCanOutline} className={deleting === row.key ? 'spin' : undefined} />
              </button>
            )}
            {qty > 0 && price > 0 && (
              <p className={unit && price > unit ? 'pr-soon' : 'muted'}>
                {unit && price > unit ? `Regular price is ${money(unit)} per unit` : `${qty} for ${money(price * qty)}${unit ? ` · Save ${money((unit - price) * qty)}` : ''}`}
              </p>
            )}
          </div>
        )
      })}
      {errors.scheme && <p className="error-text">{errors.scheme}</p>}
      </Section>
        </div>
        <div>
          <Section icon={mdiCalendarClockOutline} title="Validity & Status" subtitle="When the scheme runs">
            {date('fromDate', 'From Date', fromDate, setFromDate)}
            {date('toDate', 'To Date', toDate, setToDate, fromDate || undefined)}
            <Choices label="Status" name="status" value={active} options={STATUS_CHOICES} onChange={setActive} />
          </Section>
          <Preview icon={mdiStairsUp} title="Price ladder" active={active} from={fromDate} to={toDate}>
            {product && <p><b>{product.productFullName}</b></p>}
            {unit > 0 && <p className="dsc-ladder"><span>Regular</span><span>{money(unit)} / unit</span></p>}
            {ladder.length ? ladder.map((row) => {
              const price = Number(row.salePrice)
              return (
                <p key={row.key} className="dsc-ladder">
                  <span>Buy {row.purchaseQty}+</span>
                  <span>{money(price * Number(row.purchaseQty))} at {money(price)} / unit{unit && price < unit ? ` · ${Math.round(((unit - price) / unit) * 100)}% off` : ''}</span>
                </p>
              )
            }) : <p className="muted">Add a quantity and price to build the ladder.</p>}
          </Preview>
        </div>
      </div>
    </PromoScreen>
  )
}
