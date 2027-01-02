// Server calls of the Product Wise Discounts screen (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

export const getProductWiseDiscounts = (query) => post('/api/getItemWiseDiscounts', query)
export const getProductWiseDiscount = (id) => post('/api/getItemWiseDiscountById', { id })
export const findProductWiseDiscount = async (productId, variantId) => (await post('/api/searchItemWiseDiscount', { productId, variantId }))?.[0]
export const saveProductWiseDiscount = (values) => post(values.id ? '/api/updateItemWiseDiscount' : '/api/addItemWiseDiscount', values)
export const searchDiscountProducts = async (searchStr) => {
  const data = await post('/api/searchProducts', { searchStr })
  return Array.isArray(data) ? data : data?.products ?? data?.data ?? []
}
