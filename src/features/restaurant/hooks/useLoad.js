import { useEffect, useState } from 'react'
import { errorText } from '../../../utils/masters.js'

// Runs `load` (a function that doesn't change between renders) and again on reload().
export default function useLoad(load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState({})

  useEffect(() => {
    let live = true
    load()
      .then((data) => live && setResult({ version, data }))
      .catch((failure) => live && setResult({ version, error: errorText(failure) }))
    return () => { live = false }
  }, [load, version])

  const loading = result.version !== version
  return { data: result.data, loading, error: loading ? '' : result.error, reload: () => setVersion((value) => value + 1) }
}
