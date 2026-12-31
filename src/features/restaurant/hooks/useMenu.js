// The menu for the current search and category; waits a moment while typing.
import { useEffect, useState } from 'react'
import { errorText } from '../../../utils/masters.js'
import { getMenu } from '../api/orderApi.js'

export default function useMenu(search, category, enabled) {
  const [result, setResult] = useState({})
  const [attempt, setAttempt] = useState(0)
  const key = `${category}|${attempt}|${search.trim()}`

  useEffect(() => {
    if (!enabled) return undefined
    let live = true
    const timer = setTimeout(() => getMenu(search.trim(), category)
      .then((items) => live && setResult({ key, items }))
      .catch((failure) => live && setResult({ key, items: [], error: errorText(failure) })), 250)
    return () => { live = false; clearTimeout(timer) }
  }, [enabled, search, category, key])

  const loading = result.key !== key
  return { items: loading ? [] : result.items, loading, error: loading ? '' : result.error, retry: () => setAttempt(attempt + 1) }
}
