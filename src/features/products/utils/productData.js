// Converts between the server's product and the values the form edits.
import { withoutUnit, withUnit } from './packSize.js'

export const CONTROLS = [
  ['kotRequired', 'Allow KOT', 'Send this item to the kitchen ticket'],
  ['dineInAvailable', 'Availability – Dine-In', 'Show this item on Dine-In orders'],
  ['takeAwayAvailable', 'Availability – Take-Away', 'Show this item on Take-Away orders'],
  ['allowDiscount', 'Allow Discount', 'Cashier can give a discount on this item'],
  ['allowPriceOverride', 'Allow Price Override', 'Cashier can change the price at billing'],
  ['isCombo', 'Is Combo', 'Item is sold as a combo'],
  ['isRawMaterial', 'Is Raw Material', 'Item is used in recipes'],
]

// Not on the form, but the server needs them, so they are sent back as saved.
const DEFAULT_CONTROLS = {
  allowWeighingScale: 0, allowDecimals: 0, allowDiscount: 0, allowPriceOverride: 0, kotRequired: 1, kit: 0,
  dineInAvailable: 1, takeAwayAvailable: 1, isCombo: 0, isRawMaterial: 0,
}

export const STATUS_CHOICES = [[true, 'Active', 'on'], [false, 'In-Active', 'off']]
export const DIETARY_TYPES = [['veg', 'Veg'], ['non_veg', 'Non-Veg'], ['not_applicable', 'Not Applicable']]

const text = (value) => String(value ?? '')
let nextKey = 0
export const newKey = () => `row-${(nextKey += 1)}`

export const toForm = (product) => {
  const details = product?.productDetails
  const unitName = details?.unitTypeName
  return {
    values: {
      productCode: details?.productCode ?? '',
      productFullName: details?.productFullName ?? '',
      dietaryType: details?.dietaryType ?? 'veg',
      categoryId: text(details?.categoryId),
      subCategoryId: text(details?.subCategoryId),
      brandId: text(details?.brandId),
      unitTypeId: text(details?.unitTypeId),
      hsnCode: details?.hsnCode ?? '',
      taxId: text(details?.taxId),
      active: details ? Number(details.status) === 1 : true,
    },
    variants: (product?.variants || []).map((variant) => ({
      ...variant,
      key: newKey(),
      variantId: variant.id,
      eanCode: variant.eanCode ?? '',
      packSize: withoutUnit(variant.packSize, unitName),
      costPrice: text(variant.costPrice),
      mrp: text(variant.mrp),
      dineInPrice: text(variant.dineInPrice),
      takeAwayPrice: text(variant.takeAwayPrice),
      vipPrice: text(variant.vipPrice),
      priority: text(variant.priority),
      active: Number(variant.status) === 1,
    })),
    addOns: (product?.addOns || []).map((addOn) => ({
      key: newKey(),
      name: addOn.name ?? '',
      price: text(addOn.price),
      priority: text(addOn.priority),
      active: Number(addOn.status) === 1,
    })),
    controls: Object.fromEntries(Object.entries(DEFAULT_CONTROLS).map(([key, value]) => [key, Number(product?.productControl?.[key] ?? value)])),
  }
}

const idOrNull = (value) => (value ? Number(value) : null)

export const toDetails = (values, productId) => {
  const name = values.productFullName.trim()
  return {
    ...(productId ? { productId } : {}),
    productCode: values.productCode || 'AUTO', // The server makes the real code for a new product.
    productShortName: name,
    productFullName: name,
    dietaryType: values.dietaryType,
    categoryId: Number(values.categoryId),
    subCategoryId: idOrNull(values.subCategoryId),
    brandId: idOrNull(values.brandId),
    unitTypeId: idOrNull(values.unitTypeId),
    hsnCode: values.hsnCode,
    taxId: Number(values.taxId),
    status: values.active ? 1 : 0,
  }
}

export const toVariant = (variant, unitName) => ({
  variantCode: variant.variantCode || null,
  eanCode: variant.eanCode.trim() || null,
  packSize: withUnit(variant.packSize, unitName),
  sizeId: variant.sizeId ?? null,
  colourId: variant.colourId ?? null,
  basicCost: variant.basicCost ?? null,
  costPrice: Number(variant.costPrice),
  mrp: Number(variant.mrp),
  salePrice: variant.salePrice ?? Number(variant.dineInPrice),
  wholeSalePrice: variant.wholeSalePrice ?? null,
  dineInPrice: Number(variant.dineInPrice),
  takeAwayPrice: Number(variant.takeAwayPrice),
  vipPrice: Number(variant.vipPrice),
  salonDuration: variant.salonDuration ?? null,
  priority: Number(variant.priority),
  status: variant.active ? 1 : 0,
})

export const toAddOns = (addOns) => addOns.map((addOn) => ({
  name: addOn.name.trim(),
  price: Number(addOn.price),
  priority: Number(addOn.priority),
  status: addOn.active ? 1 : 0,
}))

export const toFormData = (parts, image) => {
  const form = new FormData()
  for (const [name, value] of Object.entries(parts)) form.append(name, JSON.stringify(value))
  if (image) form.append('productImage', image)
  return form
}
