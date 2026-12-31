import { useEffect, useState } from 'react'
import { showToast } from '../../../components/toastStore.js'
import { errorText, MASTERS } from '../../../utils/masters.js'
import { getAllActive } from '../api/productApi.js'

// The field of each master that names a record.
const LABELS = {
  category: 'categoryName', subcategory: 'subCategoryName', brand: 'brandName',
  units: 'unitTypeName', 'tax-gst': 'taxName', colour: 'colourName', size: 'sizeName',
}

// Active records of one master as [id, name] pairs. Change `version` to load them again.
export default function useOptions(slug, { version = 0, params } = {}) {
  const [result, setResult] = useState({})
  const extra = JSON.stringify(params ?? MASTERS[slug]?.listParams ?? {})
  const list = `${slug}|${extra}` // Which list the loaded options belong to.

  useEffect(() => {
    if (!slug) return
    let live = true
    const { list: url, listKey } = MASTERS[slug]
    getAllActive(url, listKey, JSON.parse(extra))
      .then((items) => live && setResult({ list: `${slug}|${extra}`, options: items.map((item) => [String(item.id), item[LABELS[slug]]]) }))
      .catch((failure) => showToast('error', 'Could not load the list', errorText(failure)))
    return () => { live = false }
  }, [slug, extra, version])

  return result.list === list ? result.options : []
}
