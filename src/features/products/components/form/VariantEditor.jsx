// The fields of one variant, always open below the cards like in the app.
import { mdiBarcodeScan, mdiCheck, mdiPencilOutline } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../../components/Icon.jsx'
import { showToast } from '../../../../components/toastStore.js'
import { eanUsedElsewhere } from '../../api/productApi.js'
import { STATUS_CHOICES } from '../../utils/productData.js'
import { checkVariant, decimal, onlyDigits } from '../../utils/validation.js'
import BarcodeScanner from '../BarcodeScanner.jsx'
import Field from './Field.jsx'
import Segmented from './Segmented.jsx'

export default function VariantEditor({ variant, others, unitName, hasUnit, hasTax, productId, onSave, onDirty, onNeedBasic }) {
  const [values, setValues] = useState(variant)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [scanning, setScanning] = useState(false)
  // Take-Away and VIP follow Dine-In until they are typed separately.
  const [own, setOwn] = useState({ takeAwayPrice: Boolean(variant.takeAwayPrice), vipPrice: Boolean(variant.vipPrice) })

  const change = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
    onDirty()
  }

  const price = (name, value) => {
    const amount = decimal(value)
    const patch = { [name]: amount }
    if (name === 'dineInPrice') {
      if (!own.takeAwayPrice) patch.takeAwayPrice = amount
      if (!own.vipPrice) patch.vipPrice = amount
    } else if (name in own) {
      setOwn({ ...own, [name]: true })
    }
    change(patch)
  }

  const save = async () => {
    if (!hasUnit || !hasTax) {
      showToast('error', 'Basic details needed', 'Select the Unit Type and Tax/GST first.')
      onNeedBasic()
      return
    }
    const found = checkVariant(values, others)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    const ean = values.eanCode.trim()
    // If this check can't run, the server still refuses a repeated barcode on save.
    if (ean && ean !== variant.eanCode && await eanUsedElsewhere(ean, productId).catch(() => false)) {
      setErrors({ eanCode: 'This EAN code already exists.' })
      setSaving(false)
      return
    }
    await onSave(values)
    setSaving(false)
  }

  const money = (name, label) => (
    <Field label={label} required error={errors[name]} prefix="₹">
      <input inputMode="decimal" placeholder="0.00" maxLength={10} readOnly={!hasTax} value={values[name]} onChange={(event) => price(name, event.target.value)} />
    </Field>
  )

  return (
    // Enter saves the variant, not the whole product.
    <div className="product-grid four" onKeyDown={(event) => { if (event.key === 'Enter' && event.target.tagName === 'INPUT') { event.preventDefault(); save() } }}>
      <Field label="Variant Code" required>
        <input readOnly placeholder="Generated when saved" value={values.variantCode ?? ''} />
      </Field>
      <Field
        label="Barcode / EAN"
        error={errors.eanCode}
        suffix={<button type="button" className="product-scan" onClick={() => setScanning(true)} aria-label="Scan barcode" title="Scan barcode"><Icon path={mdiBarcodeScan} /></button>}
      >
        {/* A USB scanner presses Enter after the number; that must not save the variant yet. */}
        <input maxLength={100} placeholder="Enter barcode or EAN" value={values.eanCode} onChange={(event) => change({ eanCode: event.target.value })} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation() } }} />
      </Field>
      <Field label="Variant Name" required error={errors.packSize} suffix={unitName}>
        <input maxLength={10} readOnly={!hasUnit} placeholder={hasUnit ? 'Enter Pack Size' : 'Select Unit Type first'} value={values.packSize} onChange={(event) => change({ packSize: event.target.value })} />
      </Field>
      {money('costPrice', 'Cost Price')}

      {money('mrp', 'MRP')}
      {money('dineInPrice', 'Dine-In Price')}
      {money('takeAwayPrice', 'Take-Away Price')}
      {money('vipPrice', 'VIP Price')}

      <Field label="Variant Qty">
        <input readOnly placeholder="Variant Qty" value={values.variantQty ?? ''} />
      </Field>
      <Field label="Priority" required error={errors.priority}>
        <input inputMode="numeric" placeholder="Priority" value={values.priority} onChange={(event) => change({ priority: onlyDigits(event.target.value) })} />
      </Field>
      <Segmented label="Variant Status" required name="variantStatus" value={values.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
      <button type="button" className="primary-button product-save-row" disabled={saving} onClick={save}>
        <Icon path={variant.key ? mdiPencilOutline : mdiCheck} />{saving ? 'Saving…' : variant.key ? 'Update Variant' : 'Save Variant'}
      </button>
      {scanning && <BarcodeScanner onClose={() => setScanning(false)} onRead={(eanCode) => { change({ eanCode }); setScanning(false) }} />}
    </div>
  )
}
