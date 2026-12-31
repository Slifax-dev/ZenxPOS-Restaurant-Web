// Same fields in the same order as the app.
import { DIETARY_TYPES, STATUS_CHOICES } from '../../utils/productData.js'
import { onlyDigits } from '../../utils/validation.js'
import Field from './Field.jsx'
import ImageField from './ImageField.jsx'
import MasterSelect from './MasterSelect.jsx'
import Segmented from './Segmented.jsx'

export default function BasicSection({ form, options, savedImage, qoh, onQuickAdd }) {
  const { values, errors, change } = form
  const select = (name, label, slug, extra) => (
    <MasterSelect
      label={label}
      value={values[name]}
      options={options[slug]}
      error={errors[name]}
      onChange={(value) => change({ [name]: value })}
      onAdd={() => onQuickAdd(slug)}
      {...extra}
    />
  )

  return (
    <div className="product-grid four">
      <Field label="Product Code" required>
        <input readOnly placeholder="Generated when saved" value={values.productCode} />
      </Field>
      <Field label="Product Name" required error={errors.productFullName}>
        <input autoFocus maxLength={100} placeholder="Enter product name" value={values.productFullName} onChange={(event) => change({ productFullName: event.target.value })} />
      </Field>
      {select('categoryId', 'Category', 'category', { required: true, onChange: (value) => change({ categoryId: value, subCategoryId: '' }) })}
      {select('subCategoryId', 'Sub Category', 'subcategory', { disabled: !values.categoryId, addLabel: 'Subcategory' })}

      {select('brandId', 'Brand', 'brand')}
      {select('unitTypeId', 'Unit Type', 'units', { required: true })}
      <Field label="QOH (Qty on Hand)">
        <input readOnly placeholder="0" value={qoh ?? ''} />
      </Field>
      <Field label="HSN Code" required error={errors.hsnCode}>
        <input inputMode="numeric" maxLength={8} placeholder="Enter HSN" value={values.hsnCode} onChange={(event) => change({ hsnCode: onlyDigits(event.target.value) })} />
      </Field>

      {select('taxId', 'Tax/GST %', 'tax-gst', { required: true, addLabel: 'Tax / GST' })}
      <ImageField saved={savedImage} file={form.image} onChange={form.changeImage} />
      <Segmented label="Status" required name="productStatus" value={values.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
      <Segmented label="Dietary Type" required name="dietaryType" value={values.dietaryType} options={DIETARY_TYPES} onChange={(dietaryType) => change({ dietaryType })} />
    </div>
  )
}
