// The same rules as the mobile app (and the checks the server makes).
export const onlyDigits = (value) => value.replace(/\D/g, '')
export const decimal = (value) => {
  const [whole, ...rest] = value.replace(/[^0-9.]/g, '').split('.')
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole
}

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()

export const checkBasic = (values) => {
  const errors = {}
  const name = values.productFullName.trim()
  if (!name) errors.productFullName = 'Product name is required'
  else if (name.length > 100) errors.productFullName = 'Product name must be 100 characters or fewer'
  if (!values.categoryId) errors.categoryId = 'Please select a category'
  if (!values.unitTypeId) errors.unitTypeId = 'Please select a unit type'
  if (!/^\d{2,8}$/.test(values.hsnCode)) errors.hsnCode = 'HSN code must be 2 to 8 digits'
  if (!values.taxId) errors.taxId = 'Please select Tax/GST'
  return errors
}

const PRICES = [['dineInPrice', 'Dine-In price'], ['takeAwayPrice', 'Take-Away price'], ['vipPrice', 'VIP price']]

// `others` are the product's other variants.
export const checkVariant = (variant, others) => {
  const errors = {}
  const name = variant.packSize.trim()
  if (!name) errors.packSize = 'Variant name is required'
  else if (!/^(?=.*[A-Za-z0-9])[A-Za-z0-9. ]+$/.test(name)) errors.packSize = 'Only letters, numbers, spaces and periods allowed'
  else if (others.some((other) => same(other.packSize, name))) errors.packSize = 'This variant name already exists for this product'

  const ean = variant.eanCode.trim()
  if (ean && others.some((other) => same(other.eanCode, ean))) errors.eanCode = 'This EAN code is used by another variant'

  if (variant.costPrice === '') errors.costPrice = 'Cost price is required'
  if (variant.mrp === '') errors.mrp = 'MRP is required'
  else if (Number(variant.mrp) < Number(variant.costPrice)) errors.mrp = 'MRP cannot be less than cost price'

  for (const [key, label] of PRICES) {
    if (variant[key] === '') errors[key] = `${label} is required`
    else if (Number(variant[key]) > Number(variant.mrp)) errors[key] = `${label} cannot be more than MRP`
    else if (Number(variant[key]) < Number(variant.costPrice)) errors[key] = `${label} cannot be less than cost price`
  }

  if (!Number(variant.priority)) errors.priority = 'Priority must be 1 or more'
  else if (others.some((other) => Number(other.priority) === Number(variant.priority))) errors.priority = 'Another variant has this priority'
  return errors
}

export const checkAddOn = (addOn) => {
  const errors = {}
  if (!addOn.name.trim()) errors.name = 'Add-on name is required'
  if (addOn.price === '') errors.price = 'Price is required'
  if (!Number(addOn.priority)) errors.priority = 'Priority must be 1 or more'
  return errors
}
