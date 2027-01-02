// Server calls of the Coupons screen (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const unwrap = ({ data }) => {
  if (!data?.success) throw data
  return data.data
}
const post = async (url, body) => unwrap(await api.post(url, body))

export const getCoupons = (query) => post('/api/getCoupons', query)
export const getCoupon = (id) => post('/api/getCouponById', { id })
export const saveCoupon = (values) => post(values.id ? '/api/updateCoupon' : '/api/addCoupon', values)
export const getUsageTypes = async () => unwrap(await api.get('/api/getCouponUsageTypes')) || []
export const getCustomers = (searchStr, page) => post('/api/getCustomers', { searchStr, status: null, customerType: null, page })
