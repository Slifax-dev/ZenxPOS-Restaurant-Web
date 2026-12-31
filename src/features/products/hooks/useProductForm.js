import { useEffect, useState } from 'react'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import { addProduct, addVariant, getCodePreview, updateControls, updateProduct, updateVariant } from '../api/productApi.js'
import { newKey, toAddOns, toDetails, toForm, toFormData, toVariant } from '../utils/productData.js'
import { checkBasic } from '../utils/validation.js'

// State and saving of the add / edit form. `product` is null for a new product.
export default function useProductForm(product, unitName, onSaved) {
  const productId = product?.productDetails.id
  const [initial] = useState(() => toForm(product))
  const [values, setValues] = useState(initial.values)
  const [variants, setVariants] = useState(initial.variants)
  const [addOns, setAddOns] = useState(initial.addOns)
  const [controls, setControls] = useState(initial.controls)
  const [image, setImage] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (productId) return
    getCodePreview()
      .then(({ productCode }) => setValues((current) => ({ ...current, productCode })))
      .catch((failure) => console.warn('Product code preview unavailable:', failure?.message))
  }, [productId])

  const change = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
    setTouched(true)
  }

  // A new product keeps its variants here; a saved product saves each one right away.
  const saveVariant = async (variant) => {
    let saved = variant.key ? variant : { ...variant, key: newKey() }
    if (productId) {
      try {
        if (saved.variantId) {
          await updateVariant({ ...toVariant(saved, unitName), variantId: saved.variantId })
        } else {
          const preview = await getCodePreview(productId).catch(() => null)
          const added = await addVariant({ ...toVariant({ ...saved, variantCode: preview?.variantCode }, unitName), productId })
          saved = { ...saved, ...added }
        }
        showToast('success', 'Success', 'Variant saved')
      } catch (failure) {
        showToast('error', 'Variant not saved', errorText(failure))
        return false
      }
    } else {
      setTouched(true)
    }
    setVariants((current) => {
      const exists = current.some((item) => item.key === saved.key)
      const list = exists ? current.map((item) => (item.key === saved.key ? saved : item)) : [...current, saved]
      return list.sort((a, b) => Number(a.priority) - Number(b.priority))
    })
    return true
  }

  // Only possible before the product is saved; the server has no way to delete a variant.
  const removeVariant = (key) => setVariants((current) => current.filter((item) => item.key !== key))

  const changeAddOns = (list) => { setAddOns(list); setTouched(true) }
  const changeControls = (patch) => { setControls((current) => ({ ...current, ...patch })); setTouched(true) }
  const changeImage = (file) => { setImage(file); setTouched(true) }

  // Returns the tab that needs attention, or null once saved.
  const submit = async () => {
    const found = checkBasic(values)
    setErrors(found)
    if (Object.keys(found).length) return 'basic'
    if (!variants.length) {
      showToast('error', 'Add a variant', 'Save at least one variant before saving the product.')
      return 'variants'
    }
    setSaving(true)
    try {
      if (productId) {
        await updateProduct(toFormData({ productDetails: toDetails(values, productId), addOns: toAddOns(addOns) }, image))
        await updateControls({ ...controls, productId })
      } else {
        await addProduct(toFormData({
          productDetails: toDetails(values),
          productControl: controls,
          variants: variants.map((variant) => toVariant(variant, unitName)),
          addOns: toAddOns(addOns),
        }, image))
      }
      showToast('success', 'Success', productId ? 'Product updated' : 'Product added')
      onSaved()
    } catch (failure) {
      showToast('error', 'Product not saved', errorText(failure))
      setSaving(false)
    }
    return null
  }

  return {
    isEdit: Boolean(productId), productId, values, variants, addOns, controls, image, errors, saving, touched,
    change, saveVariant, removeVariant, changeAddOns, changeControls, changeImage, submit,
  }
}
