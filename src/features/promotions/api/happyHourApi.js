// Server calls of the Happy Hours screen (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

// The two kinds of happy hour live behind their own endpoints.
export const KINDS = {
  happyHours: { list: '/api/getHappyHours', key: 'happyHours', one: '/api/getHappyHourById', add: '/api/addHappyHour', update: '/api/updateHappyHour', removeChild: '/api/deleteHappyHourChild' },
  groupWise: { list: '/api/getGroupWiseHappyHours', key: 'groupWiseHappyHours', one: '/api/getGroupWiseHappyHourById', add: '/api/addGroupWiseHappyHour', update: '/api/updateGroupWiseHappyHour', removeChild: '/api/deleteGroupWiseHappyHourChild' },
}

export const getHappyHours = (kind, query) => post(KINDS[kind].list, query)
export const getHappyHour = (kind, id) => post(KINDS[kind].one, { id })
export const saveHappyHour = (kind, values) => post(values.id ? KINDS[kind].update : KINDS[kind].add, values)
export const removeHappyHourChild = (kind, id) => post(KINDS[kind].removeChild, { id })

export const searchProducts = async (searchStr) => {
  const data = await post('/api/searchProducts', { searchStr })
  return Array.isArray(data) ? data : data?.products ?? data?.data ?? []
}

const GROUPS = {
  1: ['/api/getCategories', 'categories', 'categoryName'],
  2: ['/api/getSubCategories', 'subCategories', 'subCategoryName', { categoryId: '' }],
  3: ['/api/getBrands', 'brands', 'brandName'],
}
export const getGroupOptions = async (type) => {
  const [url, key, label, extra] = GROUPS[type]
  const data = await post(url, { searchStr: '', status: 1, page: '', ...extra })
  return (data?.[key] ?? []).map((item) => [String(item.id), item[label]])
}
