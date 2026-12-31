import {
  mdiAlertCircleOutline, mdiCameraPlusOutline, mdiCheck, mdiClose, mdiCurrencyInr, mdiFoodOutline, mdiFormatListChecks, mdiImageAutoAdjust,
  mdiLockOutline, mdiMinus, mdiPackageVariantClosed, mdiPencil, mdiPlus, mdiPlusCircle, mdiSale, mdiTrashCanOutline, mdiTuneVariant,
} from '@mdi/js'
import { useEffect, useState } from 'react'
import { api } from '../../api/client.js'
import {
  AUTO_IMAGE_PREFIX, drawCover, isMoney, itemName, money, onlyDigits, photoPosition, same, toDecimal,
} from '../../utils/combos.js'
import { errorText } from '../../utils/masters.js'
import Icon from '../Icon.jsx'
import Modal from '../Modal.jsx'
import { showToast } from '../toastStore.js'
import ProductPicker from './ProductPicker.jsx'
import Thumb from './Thumb.jsx'

const newGroup = () => ({ key: Math.random().toString(36).slice(2), name: '', min: '1', max: '1', itemIds: [], charges: {} })

const readGroup = (group) => ({
  key: String(group.id ?? Math.random().toString(36).slice(2)),
  name: group.name || '',
  min: String(group.min ?? 1),
  max: String(group.max ?? 1),
  charges: Object.fromEntries((group.options || []).map((option) => [option.variantId, String(option.extraPrice ?? 0)])),
  itemIds: group.itemIds || (group.options || []).map((option) => option.variantId),
})

const startImage = (combo) => {
  const url = combo?.image
  const auto = !url || url === combo?.parent?.image || url.includes(AUTO_IMAGE_PREFIX)
  return auto ? { mode: 'auto' } : { mode: 'manual', url }
}

export default function ComboFormModal({ combo, onClose, onSaved }) {
  const [parent, setParent] = useState(combo?.parent || null)
  const [description, setDescription] = useState(combo?.description || '')
  const [comboType, setComboType] = useState(String(combo?.comboType).toLowerCase() === 'customizable' ? 'customizable' : 'fixed')
  const [image, setImage] = useState(() => startImage(combo))
  const [known, setKnown] = useState(combo?.menuItems || []) // details of every picked product
  const [items, setItems] = useState(() => (combo?.items || []).map((row) => ({ itemId: row.itemId, quantity: Number(row.quantity || 1) })))
  const [groups, setGroups] = useState(() => (combo?.groups || []).map(readGroup))
  const [active, setActive] = useState(combo ? Number(combo.status) === 1 : true)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // Release the preview of a chosen file when it is replaced or the form closes.
  useEffect(() => {
    const url = image.file && image.url
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [image])

  const find = (id) => known.find((item) => same(item.id, id))
  const remember = (item) => setKnown((current) => (current.some((row) => same(row.id, item.id)) ? current : [...current, item]))
  const clear = (...keys) => setErrors((current) => ({ ...current, save: '', ...Object.fromEntries(keys.map((key) => [key, ''])) }))

  const itemsCount = items.reduce((sum, row) => sum + row.quantity, 0)
  const itemsTotal = Math.round(items.reduce((sum, row) => sum + Number(find(row.itemId)?.salePrice || 0) * row.quantity, 0) * 100) / 100
  const selling = Number(parent?.salePrice)
  const validPrice = Number.isFinite(selling) && selling > 0
  const saved = comboType === 'fixed' && validPrice && itemsTotal > selling ? itemsTotal - selling : 0

  const photoIds = comboType === 'fixed' ? items.map((row) => row.itemId) : groups.flatMap((group) => group.itemIds)
  const photos = [...new Set([parent?.image, ...photoIds.map((id) => find(id)?.image)].filter(Boolean))]

  const addItem = (item) => {
    remember(item)
    setItems((current) => (current.some((row) => same(row.itemId, item.id))
      ? current.map((row) => (same(row.itemId, item.id) ? { ...row, quantity: Math.min(1000, row.quantity + 1) } : row))
      : [...current, { itemId: item.id, quantity: 1 }]))
    clear('items')
  }
  const changeQuantity = (id, delta) => setItems((current) => current.map((row) => (same(row.itemId, id) ? { ...row, quantity: Math.min(1000, Math.max(1, row.quantity + delta)) } : row)))

  const updateGroup = (key, patch) => {
    setGroups((current) => current.map((group) => (group.key === key ? { ...group, ...patch(group) } : group)))
    setErrors((current) => ({ ...current, save: '', groupErrors: { ...current.groupErrors, [key]: '' } }))
  }

  const chooseFile = (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      showToast('error', 'Image too large', 'Upload one combo image up to 2 MB.')
      return
    }
    setImage({ mode: 'manual', file, url: URL.createObjectURL(file) })
  }

  const validate = () => {
    const found = {}
    if (!parent) found.parent = 'Select a product marked as a combo.'
    if (comboType === 'fixed') {
      if (!items.length) found.items = 'Select at least one product.'
      else if (items.some((row) => !(Number(find(row.itemId)?.salePrice) > 0))) found.items = 'Selected items need valid menu prices.'
    } else if (!groups.length) {
      found.groups = 'Add at least one selection group.'
    } else {
      const groupErrors = {}
      for (const group of groups) {
        const min = Number(group.min)
        const max = Number(group.max)
        let problem = ''
        if (!group.name.trim()) problem = 'Enter a group name.'
        else if (group.min === '' || group.max === '') problem = 'Enter the minimum and maximum.'
        else if (max < 1) problem = 'Enter valid whole-number limits (minimum 0, maximum 1 or more).'
        else if (max < min) problem = 'Maximum cannot be less than minimum.'
        else if (!group.itemIds.length) problem = 'Choose menu items for this group.'
        else if (group.itemIds.some((id) => !isMoney(group.charges[id] || '0'))) problem = 'Enter valid extra charges.'
        else if (group.itemIds.length < max) problem = 'Maximum cannot be more than the items in this group.'
        if (problem) groupErrors[group.key] = problem
      }
      if (Object.keys(groupErrors).length) found.groupErrors = groupErrors
    }
    if (parent && !validPrice) found.price = 'Set a positive selling price in Product Management.'
    setErrors(found)
    return Object.keys(found).length === 0
  }

  const submit = async (event) => {
    event.preventDefault()
    if (saving || !validate()) return
    setSaving(true)
    const definition = {
      ...(combo ? { id: combo.id } : {}),
      comboName: parent.productName || parent.label,
      parentVariantId: parent.id,
      comboType,
      description: description.trim(),
      sellingPrice: selling,
      status: active ? 1 : 0,
      items: comboType === 'fixed' ? items.map((row) => ({ variantId: row.itemId, quantity: row.quantity })) : [],
      groups: comboType === 'customizable'
        ? groups.map((group) => ({
          name: group.name.trim(),
          min: Number(group.min),
          max: Number(group.max),
          options: group.itemIds.map((variantId) => ({ variantId, extraPrice: group.charges[variantId] || '0' })),
        }))
        : [],
    }
    try {
      const file = image.mode === 'manual' ? image.file : photos.length ? await drawCover(photos) : null
      let body = definition
      if (file) {
        body = new FormData()
        body.append('definition', JSON.stringify(definition))
        body.append('comboImage', file, file.name)
      }
      const { data } = await api.post(combo ? '/api/updateCombo' : '/api/addCombo', body, file ? { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 } : undefined)
      if (!data?.success) throw data
      showToast('success', combo ? 'Combo updated' : 'Combo added')
      onSaved()
    } catch (failure) {
      const message = errorText(failure, 'Could not save the combo. Please try again.')
      setErrors({
        save: /already has a combo definition/i.test(message)
          ? 'The product selected under Combo Name already belongs to another combo. Choose a different combo product. You can reuse the same included products.'
          : message,
      })
      setSaving(false)
    }
  }

  const archive = async () => {
    if (!window.confirm(`Delete "${combo.comboName}"? This cannot be undone.`)) return
    setSaving(true)
    try {
      const { data } = await api.post('/api/archiveCombo', { id: combo.id })
      if (!data?.success) throw data
      showToast('success', 'Combo archived')
      onSaved()
    } catch (failure) {
      setErrors({ save: errorText(failure, 'Could not delete the combo.') })
      setSaving(false)
    }
  }

  const problem = errors.save || (Object.values(errors).some((value) => (typeof value === 'string' ? value : Object.values(value || {}).some(Boolean))) ? 'Please fix the highlighted fields.' : '')
  const close = () => { if (!saving) onClose() }

  return (
    <Modal label={combo ? 'Edit Combo' : 'New Combo'} className="master-modal combo-modal">
      <header className="cm-header">
        <span className="cm-icon"><Icon path={mdiFoodOutline} size={20} /></span>
        <div>
          <h2>{combo ? 'Edit Combo' : 'New Combo'}</h2>
          <p>Menu items sold together at one price</p>
        </div>
        <label className={`switch ${active ? 'on' : ''}`}>
          {active ? 'Active' : 'Inactive'}
          <input type="checkbox" role="switch" checked={active} onChange={(event) => setActive(event.target.checked)} />
          <i />
        </label>
        <button type="button" className="cm-close" onClick={close} aria-label="Close"><Icon path={mdiClose} size={20} /></button>
      </header>

      <form onSubmit={submit} noValidate>
        <div className="mm-body">
        <fieldset disabled={saving}>
          <div className="combo-top">
            <div className="combo-image">
              {image.mode === 'manual' ? (
                <label className="cover upload">
                  {image.url ? <><img src={image.url} alt="Combo" /><b className="cover-edit"><Icon path={mdiPencil} size={13} /></b></> : <span><Icon path={mdiCameraPlusOutline} size={24} />Upload photo</span>}
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseFile} />
                </label>
              ) : (
                <div className="cover">
                  {photos.length
                    ? photos.map((url, index) => <img key={url} src={url} alt="" style={{ ...photoPosition(index, photos.length), position: 'absolute', zIndex: index ? 0 : 1 }} />)
                    : <span className="faint"><Icon path={mdiImageAutoAdjust} size={24} />Auto image from<br />combo items</span>}
                </div>
              )}
              <div className="segmented">
                <button type="button" aria-pressed={image.mode === 'auto'} onClick={() => setImage({ mode: 'auto' })}>Auto</button>
                <button type="button" aria-pressed={image.mode === 'manual'} onClick={() => image.mode === 'auto' && setImage({ mode: 'manual' })}>Upload</button>
              </div>
              <small className="hint">Photo optional</small>
            </div>

            <div>
              <div className="field">
                <span className="field-label">Combo Name <span className="required">*</span></span>
                {parent ? (
                  <div className="picked">
                    <Thumb src={parent.image} />
                    <span>{itemName(parent)}</span>
                    <button type="button" className="link" onClick={() => setParent(null)}>Change</button>
                  </div>
                ) : (
                  <ProductPicker endpoint="/api/getComboParents" label="Combo product" placeholder="Search combo products" onPick={(item) => { setParent(item); clear('parent', 'price') }} />
                )}
                {errors.parent && <p className="error-text">{errors.parent}</p>}
              </div>
              {parent && (
                <div className="parent-info">
                  <span>Tax <b>{parent.taxName || 'None'}{parent.taxPercent != null ? ` (${parent.taxPercent}%)` : ''}</b></span>
                  <span>Allow Discount <b>{Number(parent.allowDiscount) === 1 ? 'Yes' : 'No'}</b></span>
                </div>
              )}
              <div className="field">
                <label className="field-label" htmlFor="combo-description">Description</label>
                <div className="input"><textarea id="combo-description" rows="2" maxLength={200} placeholder="Describe what is included" value={description} onChange={(event) => setDescription(event.target.value)} /></div>
              </div>
            </div>
          </div>

          <h3 className="cm-section"><Icon path={mdiFormatListChecks} size={16} />What&apos;s in this combo</h3>
          <div className="type-switch">
            {[['fixed', 'Fixed', mdiPackageVariantClosed], ['customizable', 'Customizable', mdiTuneVariant]].map(([key, label, icon]) => (
              <button type="button" key={key} aria-pressed={comboType === key} onClick={() => { setComboType(key); clear('items', 'groups', 'groupErrors') }}><Icon path={icon} size={16} />{label}</button>
            ))}
          </div>
          <p className="hint">{comboType === 'fixed' ? 'You decide the exact items and quantities.' : 'Guests pick their items from groups you create (e.g. "Choose 1 drink").'}</p>

          {comboType === 'fixed' ? (
            <div className="combo-block">
              <div className="sub-head">
                <span>Combo Items <span className="required">*</span></span>
                {itemsCount > 0 && <span className="count-pill">{itemsCount} item{itemsCount === 1 ? '' : 's'} · {money(itemsTotal)}</span>}
              </div>
              <ProductPicker endpoint="/api/getComboComponents" label="Add item" placeholder="Add Item" icon={mdiPlusCircle} onPick={addItem} />
              {items.map((row) => {
                const item = find(row.itemId)
                return (
                  <div className="combo-row" key={row.itemId}>
                    <Thumb src={item?.image} />
                    <div>
                      <strong>{itemName(item)}</strong>
                      <small>{money(item?.salePrice)} × {row.quantity} = {money(Number(item?.salePrice || 0) * row.quantity)}</small>
                    </div>
                    <div className="stepper">
                      <button type="button" onClick={() => changeQuantity(row.itemId, -1)} disabled={row.quantity <= 1} aria-label={`Decrease ${itemName(item)}`}><Icon path={mdiMinus} /></button>
                      <span>{row.quantity}</span>
                      <button type="button" onClick={() => changeQuantity(row.itemId, 1)} aria-label={`Increase ${itemName(item)}`}><Icon path={mdiPlus} /></button>
                    </div>
                    <button type="button" className="remove" onClick={() => setItems((current) => current.filter((other) => other !== row))} aria-label={`Remove ${itemName(item)}`}><Icon path={mdiTrashCanOutline} /></button>
                  </div>
                )
              })}
              {items.length > 0 && <p className="hint">Tip: picking the same product again adds +1 quantity.</p>}
              {errors.items && <p className="error-text">{errors.items}</p>}
            </div>
          ) : (
            <div className="combo-block">
              <div className="sub-head">
                <span>Selection Groups <span className="required">*</span></span>
                {groups.length > 0 && <button type="button" className="add-group" onClick={() => { setGroups((current) => [...current, newGroup()]); clear('groups') }}><Icon path={mdiPlus} size={15} />Add group</button>}
              </div>
              {!groups.length && (
                <button type="button" className="empty-group" onClick={() => { setGroups([newGroup()]); clear('groups') }}>
                  <span><Icon path={mdiPlus} size={22} /></span>
                  <strong>Add your first group</strong>
                  <small>Example: “Choose 1 Burger”, then add the burgers guests can pick.</small>
                </button>
              )}
              {groups.map((group, index) => (
                <div className="combo-group" key={group.key}>
                  <div className="combo-group-head">
                    <strong className="group-index">GROUP {index + 1}</strong>
                    <button type="button" className="remove" onClick={() => setGroups((current) => current.filter((other) => other.key !== group.key))} aria-label={`Remove group ${index + 1}`}><Icon path={mdiTrashCanOutline} /></button>
                  </div>
                  <div className="group-fields">
                    <label><span className="field-label">Group Name *</span>
                      <span className="input"><input placeholder="e.g. Choose 1 Burger" maxLength={40} value={group.name} onChange={(event) => updateGroup(group.key, () => ({ name: event.target.value }))} /></span>
                    </label>
                    {[['min', 'Min picks *'], ['max', 'Max picks *']].map(([key, label]) => (
                      <label key={key}><span className="field-label">{label}</span>
                        <span className="input"><input inputMode="numeric" maxLength={2} value={group[key]} onChange={(event) => updateGroup(group.key, () => ({ [key]: onlyDigits(event.target.value) }))} /></span>
                      </label>
                    ))}
                  </div>
                  <p className="field-label">Items guests can choose ({group.itemIds.length}) <span className="required">*</span></p>
                  {group.itemIds.length > 0 && <p className="charge-head">Extra charge</p>}
                  {group.itemIds.map((id) => {
                    const item = find(id)
                    return (
                      <div className="combo-row" key={id}>
                        <Thumb src={item?.image} />
                        <div><strong>{itemName(item)}</strong></div>
                        <span className="input charge"><input aria-label={`Extra charge for ${itemName(item)}`} inputMode="decimal" placeholder="0.00" maxLength={12} value={group.charges[id] ?? ''} onChange={(event) => updateGroup(group.key, (current) => ({ charges: { ...current.charges, [id]: toDecimal(event.target.value) } }))} /></span>
                        <button type="button" className="remove" onClick={() => updateGroup(group.key, (current) => ({ itemIds: current.itemIds.filter((other) => !same(other, id)), charges: { ...current.charges, [id]: '' } }))} aria-label={`Remove ${itemName(item)}`}><Icon path={mdiClose} /></button>
                      </div>
                    )
                  })}
                  <ProductPicker
                    endpoint="/api/getComboComponents"
                    label="Add item to group"
                    placeholder="Add Item"
                    icon={mdiPlusCircle}
                    exclude={group.itemIds}
                    onPick={(item) => { remember(item); updateGroup(group.key, (current) => ({ itemIds: [...current.itemIds, item.id] })) }}
                  />
                  {errors.groupErrors?.[group.key] && <p className="error-text">{errors.groupErrors[group.key]}</p>}
                </div>
              ))}
              {errors.groups && <p className="error-text">{errors.groups}</p>}
            </div>
          )}

          <h3 className="cm-section"><Icon path={mdiCurrencyInr} size={16} />Pricing</h3>
          <dl className="combo-prices">
            <div><dt>Original Price{comboType === 'fixed' ? ' (Auto Calculated)' : ''}</dt><dd>{comboType === 'fixed' ? money(itemsTotal) : 'Varies by customer selection'}</dd></div>
            <div><dt>Selling Price (Parent Product)</dt><dd><Icon path={mdiLockOutline} size={16} />{validPrice ? money(selling) : 'Select a priced product'}</dd></div>
          </dl>
          {errors.price && <p className="error-text">{errors.price}</p>}
          <p className={`combo-saving ${saved ? '' : 'none'}`}>
            <Icon path={mdiSale} />
            {saved
              ? `Guests save ${money(saved)} (${Math.round((saved / itemsTotal) * 100)}% off)`
              : comboType === 'customizable'
                ? 'Selected extras are added to the base price.'
                : validPrice && selling > itemsTotal && itemsTotal > 0
                  ? 'Parent price exceeds the total of the included items.'
                  : 'Savings appear when combo price is below the items total.'}
          </p>
        </fieldset>
        </div>

        <footer className="cm-footer">
          {problem && <p className="error-box" role="alert"><Icon path={mdiAlertCircleOutline} />{problem}</p>}
          {combo && <button type="button" className="secondary-button delete" onClick={archive} disabled={saving}><Icon path={mdiTrashCanOutline} />Delete</button>}
          <button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
          <button type="submit" className="primary-button" disabled={saving}>
            <Icon path={mdiCheck} />
            {saving ? 'Working…' : combo ? 'Update Combo' : 'Save Combo'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
