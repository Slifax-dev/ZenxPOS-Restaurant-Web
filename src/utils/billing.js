export const apiError = (error, fallback) => {
  const value = error?.response?.data?.errors || error?.response?.data?.message || (!error?.response && error?.message)
  if (!value) return fallback
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return Object.values(value).flat().join(', ')
  return String(value)
}

let cashfree
// Cashfree's checkout script is loaded only when someone actually pays.
export const loadCashfree = () => {
  cashfree ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js'
    script.onload = () => resolve(window.Cashfree)
    script.onerror = () => {
      cashfree = undefined
      script.remove()
      reject(new Error('Unable to load Cashfree. Check your connection.'))
    }
    document.head.appendChild(script)
  })
  return cashfree
}
