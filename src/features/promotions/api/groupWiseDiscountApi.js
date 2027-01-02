// Server calls of the Group Wise Discounts screen (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

export const GROUP_TYPES = {
  1: { label: 'Category', url: '/api/getCategories', list: 'categories', name: 'categoryName' },
  2: { label: 'Sub-Category', url: '/api/getSubCategories', list: 'subCategories', name: 'subCategoryName', extra: { categoryId: '' } },
  3: { label: 'Brand', url: '/api/getBrands', list: 'brands', name: 'brandName' },
}

// The active categories, sub-categories or brands as [id, name] pairs.
export const getGroupNames = async (type) => {
  const config = GROUP_TYPES[type]
  const data = await post(config.url, { searchStr: '', status: 1, page: '', ...config.extra })
  return (data?.[config.list] ?? []).map((row) => [String(row.id), row[config.name]])
}

export const getGroupWiseDiscounts = (query) => post('/api/getGroupWiseDiscounts', query)
export const getGroupWiseDiscount = (id) => post('/api/getGroupWiseDiscountById', { id })
export const saveGroupWiseDiscount = (values) => post(values.id ? '/api/updateGroupWiseDiscount' : '/api/addGroupWiseDiscount', values)
