const listeners = new Set()

export const showToast = (type, title, message) =>
  listeners.forEach((listener) => listener({ id: Date.now() + Math.random(), type, title, message }))

export const subscribeToast = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
