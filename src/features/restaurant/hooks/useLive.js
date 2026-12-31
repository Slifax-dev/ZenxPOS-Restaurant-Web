// Like useLoad, but keeps the old data on screen and refreshes every 30 seconds.
import { useEffect, useState } from 'react'
import { errorText } from '../../../utils/masters.js'

export default function useLive(load, interval = 30000) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState({})

  useEffect(() => {
    let live = true
    const run = () => load()
      .then((data) => live && setResult({ data }))
      .catch((failure) => live && setResult((old) => ({ data: old.data, error: errorText(failure) })))
    run()
    const timer = setInterval(run, interval)
    return () => { live = false; clearInterval(timer) }
  }, [load, interval, version])

  return { data: result.data, error: result.error, loading: !result.data && !result.error, reload: () => setVersion((value) => value + 1) }
}
