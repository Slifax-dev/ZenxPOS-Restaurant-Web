// The add / edit form, laid out like the app: steps, four sections and a progress bar with Save.
import { mdiCheck, mdiContentSaveOutline, mdiFormatListBulleted, mdiLoading, mdiPackageVariantClosed, mdiPencilOutline } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../../components/Icon.jsx'
import MasterFormModal from '../../../../components/MasterFormModal.jsx'
import { showToast } from '../../../../components/toastStore.js'
import { MASTERS } from '../../../../utils/masters.js'
import useOptions from '../../hooks/useOptions.js'
import useProductForm from '../../hooks/useProductForm.js'
import { CONTROLS } from '../../utils/productData.js'
import Accordion from './Accordion.jsx'
import AddOnSection from './AddOnSection.jsx'
import BasicSection from './BasicSection.jsx'
import ControlsSection from './ControlsSection.jsx'
import Stepper from './Stepper.jsx'
import VariantSection from './VariantSection.jsx'

export default function ProductForm({ product, onDone }) {
  const [selected, setSelected] = useState(null) // the variant being edited, null for a new one
  const [dirty, setDirty] = useState(false) // typed in the variant form but not saved
  const [open, setOpen] = useState({ basic: true })
  const [current, setCurrent] = useState('basic')
  const [quickAdd, setQuickAdd] = useState(null) // { slug }
  const [versions, setVersions] = useState({})
  const [unitTypeId, setUnitTypeId] = useState(String(product?.productDetails.unitTypeId ?? ''))
  const [categoryId, setCategoryId] = useState(String(product?.productDetails.categoryId ?? ''))

  const options = {
    category: useOptions('category', { version: versions.category }),
    subcategory: useOptions(categoryId ? 'subcategory' : null, { version: versions.subcategory, params: { categoryId: Number(categoryId) } }),
    brand: useOptions('brand', { version: versions.brand }),
    units: useOptions('units', { version: versions.units }),
    'tax-gst': useOptions('tax-gst', { version: versions['tax-gst'] }),
  }
  const unitName = options.units.find(([id]) => id === unitTypeId)?.[1] ?? product?.productDetails.unitTypeName ?? ''
  const form = useProductForm(product, unitName, onDone)
  // The option lists depend on these two fields of the form.
  if (form.values.unitTypeId !== unitTypeId) setUnitTypeId(form.values.unitTypeId)
  if (form.values.categoryId !== categoryId) setCategoryId(form.values.categoryId)

  const unsaved = form.touched || dirty

  // The browser asks before a refresh or tab close throws the typing away.
  useEffect(() => {
    if (!unsaved) return
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  const leave = () => {
    if (unsaved && !window.confirm('Discard unsaved changes?')) return
    onDone()
  }

  const selectVariant = (variant) => {
    setSelected(variant)
    setDirty(false)
  }

  const show = (key) => {
    setOpen((now) => ({ ...now, [key]: true }))
    setCurrent(key)
    // After the section has opened.
    setTimeout(() => document.getElementById(`product-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (dirty) {
      show('variants')
      showToast('error', 'Variant not saved', 'Press Save Variant first, or choose New Variant to clear it.')
      return
    }
    const attention = await form.submit()
    if (attention) show(attention)
  }

  const basicDone = Boolean(form.values.productFullName.trim() && form.values.categoryId && form.values.hsnCode && form.values.taxId)
  const variantDone = form.variants.length > 0
  const steps = [
    { key: 'basic', title: 'Basic Details', status: Object.keys(form.errors).length ? 'error' : basicDone ? 'done' : 'pending' },
    { key: 'variants', title: 'Variant & Pricing', status: variantDone ? 'done' : 'pending' },
    { key: 'addons', title: 'Add-Ons', status: form.addOns.length ? 'done' : 'optional' },
    { key: 'billing', title: 'Product Controls', status: form.isEdit ? 'done' : 'optional' },
  ]
  const completed = Number(basicDone) + Number(variantDone)
  const allOpen = steps.every((step) => open[step.key])
  const count = (number, word) => `${number} ${word}${number > 1 ? 's' : ''} added`
  const subtitles = {
    basic: [form.values.productFullName.trim(), options.category.find(([id]) => id === form.values.categoryId)?.[1]].filter(Boolean).join(' · ') || 'Name, category, unit and tax',
    variants: variantDone ? count(form.variants.length, 'variant') : 'Add at least one variant with pack size and prices',
    addons: form.addOns.length ? count(form.addOns.length, 'add-on') : 'Optional extras offered with this product',
    billing: `${CONTROLS.filter(([key]) => form.controls[key] === 1).length} of ${CONTROLS.length} controls turned on`,
  }
  const section = (index) => {
    const step = steps[index]
    return {
      step,
      index: index + 1,
      subtitle: subtitles[step.key],
      open: Boolean(open[step.key]),
      onToggle: () => { setOpen((now) => ({ ...now, [step.key]: !now[step.key] })); setCurrent(step.key) },
      next: steps[index + 1]?.title,
      onNext: () => show(steps[index + 1].key),
    }
  }

  return (
    <>
      {/* Heading and steps stay on top while the sections scroll, like in the app. */}
      <div className="panel product-top">
        <div className="page-title">
          <span className="round-icon big"><Icon path={product ? mdiPencilOutline : mdiPackageVariantClosed} size={26} /></span>
          <div>
            <h1>{product ? 'Edit Product' : 'Add Product'}</h1>
            <p>{product ? 'Update product details, variants and controls' : 'Create or Manage Products'}</p>
          </div>
          <button type="button" className="secondary-button accent product-manage" onClick={leave}><Icon path={mdiFormatListBulleted} />Manage Products</button>
        </div>

        <Stepper steps={steps} current={current} onStep={show} allOpen={allOpen} onToggleAll={() => setOpen(Object.fromEntries(steps.map((step) => [step.key, !allOpen])))} />
      </div>

      <form className="product-form" onSubmit={submit} noValidate>
        <Accordion {...section(0)}>
          <BasicSection form={form} options={options} savedImage={product?.productDetails.productImage} qoh={product?.productDetails.qoh} onQuickAdd={(slug) => setQuickAdd({ slug })} />
        </Accordion>
        <Accordion {...section(1)}>
          <VariantSection form={form} unitName={unitName} hasUnit={Boolean(form.values.unitTypeId)} hasTax={Boolean(form.values.taxId)} onNeedBasic={() => show('basic')} selected={selected} onSelect={selectVariant} onDirty={() => setDirty(true)} />
        </Accordion>
        <Accordion {...section(2)}>
          <AddOnSection addOns={form.addOns} onChange={form.changeAddOns} />
        </Accordion>
        <Accordion {...section(3)}>
          <ControlsSection controls={form.controls} onChange={form.changeControls} />
        </Accordion>

        <footer className="panel product-actions">
          <div className="product-progress">
            <progress max={2} value={completed} />
            <span className="muted">{completed} of 2 required steps completed</span>
          </div>
          <button type="submit" className="primary-button" disabled={form.saving}>
            <Icon path={form.saving ? mdiLoading : product ? mdiCheck : mdiContentSaveOutline} className={form.saving ? 'spin' : undefined} />
            {form.saving ? 'Saving…' : product ? 'Update Product' : 'Save Product'}
          </button>
        </footer>
      </form>

      {/* Outside the product form, so its Save doesn't submit the product too. */}
      {quickAdd && (
        <MasterFormModal
          master={MASTERS[quickAdd.slug]}
          record={null}
          options={{ categoryId: options.category }}
          onClose={() => setQuickAdd(null)}
          onSaved={() => {
            setVersions((current) => ({ ...current, [quickAdd.slug]: (current[quickAdd.slug] || 0) + 1 }))
            setQuickAdd(null)
          }}
        />
      )}
    </>
  )
}
