// Who serves the table: the choice made now, else the one already assigned, else the signed-in user.
import { useCallback, useState } from 'react'
import { getSentOrder } from '../api/diningApi.js'
import { getWaiters } from '../api/orderApi.js'
import useLoad from './useLoad.js'

export default function useWaiter(user, sessionId) {
  const loadWaiters = useCallback(() => getWaiters(), [])
  const loadSession = useCallback(() => (sessionId ? getSentOrder(sessionId) : Promise.resolve(null)), [sessionId])
  const waiters = useLoad(loadWaiters).data ?? []
  const assigned = useLoad(loadSession).data
  const [chosen, setChosen] = useState({}) // per table session

  const key = sessionId ?? 'new'
  const self = { id: Number(user?.id ?? user?.userId), name: user?.name?.trim() }
  const signedIn = self.name && self.id > 0 ? self : null
  const known = [...waiters]
  for (const person of [assigned?.waiterId && { id: assigned.waiterId, name: assigned.waiterName }, signedIn]) {
    if (person && !known.some((waiter) => Number(waiter.id) === Number(person.id))) known.push(person)
  }
  const value = String(chosen[key] ?? assigned?.waiterId ?? signedIn?.id ?? '')

  return {
    waiters: known,
    value,
    choose: (id) => setChosen((current) => ({ ...current, [key]: id })),
    // What to send. An untouched table that already has a session keeps its waiter.
    field: () => {
      if (sessionId && chosen[key] === undefined) return {}
      if (value) return { waiterId: Number(value) }
      return sessionId ? { waiterId: null } : {}
    },
  }
}
