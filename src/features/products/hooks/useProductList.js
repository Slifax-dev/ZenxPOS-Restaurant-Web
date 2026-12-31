import { useEffect, useState } from 'react'
import { errorText } from '../../../utils/masters.js'
import { getProducts } from '../api/productApi.js'

export const NO_FILTERS = { search: '', type: '', groupBy: '', groupId: '', status: '', page: 1 }

const payload = (query) => ({
  searchStr: query.search.trim(),
  categoryId: null, subCategoryId: null, brandId: null, sizeId: null, colourId: null, taxId: null,
  ...(query.groupBy && query.groupId ? { [query.groupBy]: Number(query.groupId) } : {}),
  status: query.status === '' ? null : Number(query.status),
})

// The server can't filter by Combo / Raw Material, so read every page and filter here.
const loadByType = async (query) => {
  const matches = []
  let perPage = 10
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await getProducts({ ...payload(query), page })
    last = data.pagination?.lastPage || 1
    perPage = data.pagination?.perPage || perPage
    matches.push(...data.products.filter((product) => Number(product.productControl?.[query.type]) === 1))
  }
  const lastPage = Math.max(1, Math.ceil(matches.length / perPage))
  const page = Math.min(query.page, lastPage)
  return {
    products: matches.slice((page - 1) * perPage, page * perPage),
    pagination: { currentPage: page, lastPage, perPage, totalRecords: matches.length },
  }
}

export default function useProductList() {
  const [query, setQuery] = useState(NO_FILTERS)
  const [result, setResult] = useState({})

  useEffect(() => {
    let live = true
    // A short wait so that typing in the search box doesn't send a request per letter.
    const timer = setTimeout(async () => {
      try {
        const data = query.type ? await loadByType(query) : await getProducts({ ...payload(query), page: query.page })
        if (live) setResult({ query, rows: data.products, pagination: data.pagination })
      } catch (failure) {
        if (live) setResult({ query, rows: [], error: errorText(failure, 'Could not load products.') })
      }
    }, 250)
    return () => { live = false; clearTimeout(timer) }
  }, [query])

  const loading = result.query !== query
  return {
    query,
    loading,
    error: loading ? '' : result.error,
    rows: loading ? [] : result.rows,
    pagination: result.pagination || {},
    filter: (patch) => setQuery({ ...query, page: 1, ...patch }),
    goTo: (page) => setQuery({ ...query, page }),
    reset: () => setQuery({ ...NO_FILTERS }),
    reload: () => setQuery({ ...query }),
  }
}
