import { useEffect, useState } from 'react'
import { errorText } from '../../../utils/masters.js'
import { getGroupNames } from '../api/groupWiseDiscountApi.js'

// Names of the chosen group type; answers for an earlier type are ignored.
export default function useGroupWiseDiscountNames(type) {
  const [result, setResult] = useState({})

  useEffect(() => {
    if (!type) return undefined
    let live = true
    getGroupNames(type)
      .then((names) => live && setResult({ type, names }))
      .catch((failure) => live && setResult({ type, error: errorText(failure) }))
    return () => { live = false }
  }, [type])

  const current = result.type === type ? result : {}
  return { names: current.names ?? [], error: current.error, loading: Boolean(type) && result.type !== type }
}
