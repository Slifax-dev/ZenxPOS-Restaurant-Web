// Server calls of the KOT System screen.
import { api } from '../../../api/client.js'
import { endpoints } from '../../../api/endpoints.js'
import { toKots } from '../utils/kotRules.js'

const post = async (url, body) => {
  const response = await api.post(url, body)
  if (!response.data?.success) throw response.data
  return response
}

// `now` is the server's clock (from the reply), so "late" doesn't depend on this computer.
export const getKots = async () => {
  const { data, headers } = await post(endpoints.kotDetails, { status: null })
  return { kots: toKots(data.data?.rows ?? []), now: Date.parse(headers.date) || Date.now() }
}

const ITEM_URLS = {
  preparing: '/api/updateKotItemPreparing',
  ready: '/api/updateKotItemReady',
  served: '/api/updateKotItemServed',
  cancelled: '/api/cancelKotItem',
}
export const setKotItemStatus = (status, kotId, kotTranId) => post(ITEM_URLS[status], { kotId, kotTranId })
