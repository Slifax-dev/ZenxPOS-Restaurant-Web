// Every server call of the product screens.
import { api } from '../../../api/client.js'

const UPLOAD = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 }

const dataOf = ({ data }) => {
  if (!data?.success) throw data
  return data.data
}
const post = (url, body, config) => api.post(url, body, config).then(dataOf)

export const getProducts = (filters) => post('/api/getProducts', filters)
export const getProduct = (productId) => post('/api/getProductById', { productId })
export const getCodePreview = (productId) => post('/api/getProductCodePreview', productId ? { productId } : {})
export const addProduct = (formData) => post('/api/addProduct', formData, UPLOAD)
export const updateProduct = (formData) => post('/api/updateProduct', formData, UPLOAD)
export const updateControls = (controls) => post('/api/updateProductControls', controls)
export const addVariant = (variant) => post('/api/addVariant', variant)
export const updateVariant = (variant) => post('/api/updateProductVariant', variant)
export const getSampleFile = () => api.get('/api/getProductSampleFile').then(dataOf)
export const bulkUpload = (formData) => post('/api/productsBulkUpload', formData, UPLOAD)

// Whether another product already has this barcode. The list search also matches barcodes.
export const eanUsedElsewhere = async (eanCode, productId) => {
  const { products } = await getProducts({
    searchStr: eanCode, categoryId: null, subCategoryId: null, brandId: null, sizeId: null, colourId: null, taxId: null, status: null, page: 1,
  })
  return products.some((item) => item.productId !== productId && String(item.eanCode ?? '').toLowerCase() === eanCode.toLowerCase())
}

// A master list comes a page at a time, so read every page.
export const getAllActive = async (url, listKey, extra = {}) => {
  const items = []
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await post(url, { searchStr: '', status: 1, page, ...extra })
    items.push(...(data?.[listKey] || []))
    last = data?.pagination?.lastPage || 1
  }
  return items
}
