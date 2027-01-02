// Server calls of the Complimentary screen (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const post = async (url, body) => {
  const { data } = await api.post(url, body)
  if (!data?.success) throw data
  return data.data
}

// These lists come in batches: ask again with nextAfterId until it is null.
const everyBatch = async (url, keys) => {
  const result = Object.fromEntries(keys.map((key) => [key, []]))
  let afterId = null
  do {
    const batch = await post(url, { afterId })
    keys.forEach((key) => result[key].push(...batch[key]))
    afterId = batch.nextAfterId
  } while (afterId != null) // also stops if the server leaves the field out
  return result
}

export const getComplimentary = async () => {
  const [rules, catalog] = await Promise.all([
    everyBatch('/api/getComplimentaryRules', ['rows']),
    everyBatch('/api/getComplimentaryCatalog', ['categories', 'menuItems']),
  ])
  return { rows: rules.rows.reverse(), categories: catalog.categories, menuItems: catalog.menuItems }
}
export const saveComplimentary = (values) => post(values.id != null ? '/api/updateComplimentaryRule' : '/api/createComplimentaryRule', values)
