import { mdiCalendarClockOutline, mdiFoodOutline, mdiSale, mdiTagHeartOutline, mdiTicketPercentOutline } from '@mdi/js'
import { useRef, useState } from 'react'
import { money } from '../../../utils/format.js'
import Choices from '../../restaurant/components/Choices.jsx'
import PromoScreen from './PromoScreen.jsx'
import { STATUS_CHOICES } from '../../restaurant/utils/tableRules.js'
import { findProductWiseDiscount, saveProductWiseDiscount } from '../api/productWiseDiscountApi.js'
import { toDmy, toIso } from '../utils/couponRules.js'
import { Preview, Section, Tiles } from './DiscountSection.jsx'
import ProductWiseDiscountSearch from './ProductWiseDiscountSearch.jsx'

const SCHEME_TYPES = [
  ['free', <>Buy 1 Get 1 Free<small>Give a free item</small></>],
  ['percent', <>Percentage Off<small>e.g. 10% off</small></>],
  ['flat', <>Flat Amount Off<small>e.g. ₹50 off</small></>],
]
const TARGETS = [['purchase', 'Purchased Product'], ['reward', 'Reward Product']]

const digits = (value) => value.replace(/\D/g, '')
const decimal = (value) => {
  const [whole, ...rest] = value.replace(/[^0-9.]/g, '').split('.')
  return rest.length ? `${whole}.${rest.join('')}` : whole
}
const positive = (value) => (Number(value) > 0 ? String(value) : '')
const isId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0

const productOf = (row, prefix = '') => {
  const key = (name) => (prefix ? prefix + name[0].toUpperCase() + name.slice(1) : name)
  if (!isId(row?.[key('productId')])) return null
  return {
    productId: row[key('productId')],
    variantId: row[key('variantId')],
    name: row[key('productFullName')] ?? '',
    code: row[key('productCode')] ?? '',
    packSize: row[key('packSize')] ?? '',
    mrp: row[key('mrp')],
    salePrice: row[key('salePrice')],
  }
}

// The offer fields of a saved record (an empty record gives the blank form).
const offerOf = (record) => ({
  free: productOf(record, 'free'),
  purchaseQty: positive(record?.purchaseQty),
  freeQty: positive(record?.freeQty),
  percent: positive(record?.discountPercentage),
  flat: positive(record?.discountValue),
  scheme: Number(record?.discountPercentage) > 0 ? 'percent' : Number(record?.discountValue) > 0 ? 'flat' : Number(record?.freeQty) > 0 ? 'free' : 'percent',
  target: Number(record?.freeQty) > 0 ? 'reward' : 'purchase',
  fromDate: toIso(record?.fromDate),
  toDate: toIso(record?.toDate),
  active: record?.status === undefined ? true : Number(record.status) === 1,
})

const amount = (value) => (value === null || value === undefined || value === '' ? '-' : money(value))

function Facts({ product }) {
  return <Tiles items={[['Item Code', product.code], ['Pack Size', product.packSize], ['MRP', amount(product.mrp)], ['Unit Price', amount(product.salePrice)]]} />
}

export default function ProductWiseDiscountForm({ record, onClose, onSaved }) {
  const [values, setValues] = useState(() => ({ product: productOf(record), ...offerOf(record) }))
  const [existingId, setExistingId] = useState(null) // the picked product already has an offer
  const [checking, setChecking] = useState(false)
  const [errors, setErrors] = useState({})
  const lookup = useRef(0)
  const { product, free, scheme, target, purchaseQty, freeQty, percent, flat } = values
  const usesReward = scheme === 'free' || target === 'reward'
  const id = record?.id || existingId

  const change = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
  }

  // Picking a product loads the offer it already has, which is then updated instead of added.
  const pick = async (row) => {
    const request = ++lookup.current
    const picked = productOf(row)
    setExistingId(null)
    change({ product: picked, free: null, purchaseQty: '', freeQty: '', percent: '', flat: '' })
    if (!picked) return
    setChecking(true)
    try {
      const found = await findProductWiseDiscount(picked.productId, picked.variantId)
      if (request === lookup.current && found) {
        setExistingId(found.id)
        change(offerOf(found))
      }
    } catch {
      // No offer yet: the server answers with an error.
    }
    if (request === lookup.current) setChecking(false)
  }
  const clearProduct = () => {
    lookup.current += 1
    setChecking(false)
    setExistingId(null)
    change({ product: null })
  }

  const validate = () => {
    if (checking) return false
    const found = {}
    if (!isId(product?.productId) || !isId(product?.variantId)) found.product = 'Select a product from the search list.'
    if (!(Number(purchaseQty) > 0)) found.purchaseQty = 'Enter how many the customer must buy.'
    if (usesReward) {
      if (!isId(free?.productId) || !isId(free?.variantId)) found.free = 'Select a reward product from the search list.'
      if (!(Number(freeQty) > 0)) found.freeQty = 'Enter the reward quantity.'
    }
    if (scheme === 'percent') {
      if (!(Number(percent) > 0)) found.percent = 'Enter a discount percentage.'
      else if (Number(percent) > 100) found.percent = 'Discount can’t be more than 100%.'
    }
    if (scheme === 'flat') {
      const price = (usesReward ? free : product)?.salePrice
      if (!(Number(flat) > 0)) found.flat = 'Enter a discount amount.'
      else if (price != null && price !== '' && Number(flat) > Number(price)) found.flat = `Discount cannot exceed the sale price of ${money(price)}.`
    }
    if (!values.fromDate) found.fromDate = 'Pick a start date.'
    if (!values.toDate) found.toDate = 'Pick an end date.'
    else if (values.fromDate && values.toDate < values.fromDate) found.toDate = 'End date cannot be before the start date.'
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveProductWiseDiscount({
    ...(id ? { id } : {}),
    productId: Number(product.productId),
    variantId: Number(product.variantId),
    purchaseQty: Number(purchaseQty),
    freeProductId: usesReward ? Number(free.productId) : 0,
    freeVariantId: usesReward ? Number(free.variantId) : 0,
    freeQty: usesReward ? Number(freeQty) : 0,
    discountPercentage: scheme === 'percent' ? Number(percent) : 0,
    discountValue: scheme === 'flat' ? Number(flat) : 0,
    fromDate: toDmy(values.fromDate),
    toDate: toDmy(values.toDate),
    status: values.active ? 1 : 0,
  })

  const field = (name, label, control) => (
    <div className="field">
      <label className="field-label" htmlFor={`pw-${name}`}>{label} <span className="required">*</span></label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}>{control}</div>
      {errors[name] && <p className="error-text">{errors[name]}</p>}
    </div>
  )
  const number = (name, label, placeholder, clean, maxLength) => field(name, label,
    <input id={`pw-${name}`} inputMode="decimal" maxLength={maxLength} placeholder={placeholder} value={values[name]} onChange={(event) => change({ [name]: clean(event.target.value) })} />)
  const date = (name, label, min) => field(name, label,
    <input id={`pw-${name}`} type="date" min={min} value={values[name]} onChange={(event) => change({ [name]: event.target.value })} />)

  const off = scheme === 'percent' ? `${percent || '—'}%` : flat ? money(flat) : '₹—'
  const buy = product && `Buy ${purchaseQty || 'X'} × ${product.name}`
  const headline = !product ? 'Choose a product and offer type to see the offer.'
    : scheme === 'free' ? `${buy}, get ${freeQty || 'Y'} × ${free?.name || 'a free item'} free`
      : usesReward ? `${buy}, get ${off} off ${freeQty || 'Y'} × ${free?.name || 'the reward item'}`
        : `${buy}, get ${off} off`
  const unit = Number(product?.salePrice)
  const detail = !product ? ''
    : scheme === 'free' ? (free?.salePrice && Number(freeQty) > 0 ? `Customer saves ${money(Number(free.salePrice) * Number(freeQty))}` : '')
      : usesReward ? 'POS applies the discount when the reward item is in the cart.'
        : scheme === 'percent' && Number(percent) > 0 && Number(percent) <= 100 && unit ? `Unit price ${money(unit)} → ${money(unit * (1 - Number(percent) / 100))}` : ''

  return (
    <PromoScreen title={id ? 'Edit Product Offer' : 'New Product Offer'} editing={Boolean(id)} icon={mdiSale} className="wide-form dsc-modal" hint="Set a free item or discount on a menu product" validate={validate} save={save} savedMessage={id ? 'Offer updated' : 'Offer added'} submitLabel={checking ? 'Checking offer…' : id ? 'Update Offer' : 'Save Offer'} onClose={onClose} onSaved={onSaved}>
      <div className="dsc-layout">
        <div>
          <Section icon={mdiFoodOutline} title="Product" subtitle="Which menu item does this offer apply to?">
            <div className="dsc-row">
              <ProductWiseDiscountSearch id="pw-product" label="Product Name" placeholder="Type at least 2 letters of name or code" product={product} onSelect={pick} onClear={clearProduct} error={errors.product} />
              {number('purchaseQty', 'Buy Quantity', 'e.g. 2', digits, 3)}
            </div>
            {product && <Facts product={product} />}
            {checking && <p className="muted pw-facts">Checking for an existing offer…</p>}
            {existingId && !record && <p className="pw-preview pw-facts">This item already has an offer. Its details are loaded, and saving will update it.</p>}
          </Section>
          <Section icon={mdiTagHeartOutline} title="Offer" subtitle="Pick one offer type for this item">
            <Choices label="Offer Type" name="scheme" value={scheme} options={SCHEME_TYPES} onChange={(type) => change({ scheme: type, ...(type !== 'percent' && { percent: '' }), ...(type !== 'flat' && { flat: '' }) })} />
            {scheme !== 'free' && <Choices label="Apply Discount To" name="target" value={target} options={TARGETS} onChange={(next) => change({ target: next })} />}
            {usesReward && (
              <div className="dsc-row">
                <ProductWiseDiscountSearch id="pw-free" label="Reward Product" placeholder="Search reward product" product={free} onSelect={(row) => change({ free: productOf(row) })} onClear={() => change({ free: null })} error={errors.free} />
                {number('freeQty', 'Reward Quantity', 'e.g. 1', digits, 3)}
              </div>
            )}
            {scheme === 'percent' && number('percent', 'Discount Percentage', 'e.g. 10', decimal, 6)}
            {scheme === 'flat' && number('flat', usesReward ? 'Discount per Reward Unit' : 'Discount Amount', 'e.g. 50', decimal, 10)}
            {usesReward && free && <Facts product={free} />}
          </Section>
        </div>
        <div>
          <Section icon={mdiCalendarClockOutline} title="Validity & Status" subtitle="When the offer runs">
            {date('fromDate', 'Start Date')}
            {date('toDate', 'End Date', values.fromDate || undefined)}
            <Choices label="Status" name="status" value={values.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
          </Section>
          <Preview icon={mdiTicketPercentOutline} title="Offer preview" active={values.active} from={values.fromDate} to={values.toDate}>
            <p><b>{headline}</b>{detail}</p>
          </Preview>
        </div>
      </div>
    </PromoScreen>
  )
}
