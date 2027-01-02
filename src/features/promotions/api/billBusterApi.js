// Server calls of the Bill Buster screen (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

export const getBillBusters = (query) => post('/api/getBillBusters', query)
export const getBillBuster = (id) => post('/api/getBillBusterById', { id })
export const saveBillBuster = (values) => post(values.id ? '/api/updateBillBuster' : '/api/addBillBuster', values)
export const deleteBillBusterItem = (id) => post('/api/deleteBillBusterChild', { id })

// Only active dishes with an active variant can be given away.
export const searchItems = async (search) => {
  const data = search
    ? await post('/api/searchProducts', { searchStr: search })
    : await post('/api/getProducts', { searchStr: null, categoryId: null, subCategoryId: null, brandId: null, sizeId: null, colourId: null, taxId: null, status: 1, page: 1 })
  const products = (search ? data : data?.products) ?? []
  return products.filter((item) => Number(item.productStatus ?? item.status) === 1 && Number(item.variantStatus) === 1 && item.variantId)
}
