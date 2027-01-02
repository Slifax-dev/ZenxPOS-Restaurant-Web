// Server calls of Purchase Wise Discounts (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const request = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data
}
const post = async (url, body) => (await request(url, body)).data

export const getSchemes = (query) => post('/api/getPurchaseWiseDiscounts', query)
export const getScheme = (id) => post('/api/getPurchaseWiseDiscountById', { id })
export const findSchemes = (productId, variantId) => post('/api/searchPurchaseWiseDiscount', { productId, variantId })
export const saveScheme = (values) => post(values.id ? '/api/updatePurchaseWiseDiscount' : '/api/addPurchaseWiseDiscount', values)
export const deleteSchemeTier = (id) => request('/api/deleteChildPurchaseWiseDiscount', { id })
export const searchProducts = async (searchStr) => {
  const data = await post('/api/searchProducts', { searchStr })
  return (Array.isArray(data) ? data : data?.products ?? data?.data) || []
}
