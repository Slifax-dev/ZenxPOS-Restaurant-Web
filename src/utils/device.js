const DEVICE_ID_KEY = 'deviceId'

const createId = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

// The backend uses deviceId to enforce the device limit, so it must stay the
// same for this browser across logins.
export const getDeviceDetails = () => {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY)
  if (!deviceId) {
    deviceId = createId()
    localStorage.setItem(DEVICE_ID_KEY, deviceId)
  }

  const agent = navigator.userAgent
  const browser = [['Edg/', 'Edge'], ['OPR/', 'Opera'], ['Firefox/', 'Firefox'], ['Chrome/', 'Chrome'], ['Safari/', 'Safari']]
    .find(([token]) => agent.includes(token))?.[1] ?? 'Browser'
  const os = [['Windows', 'Windows'], ['Android', 'Android'], ['iPhone', 'iPhone'], ['iPad', 'iPad'], ['Mac OS', 'Mac'], ['Linux', 'Linux']]
    .find(([token]) => agent.includes(token))?.[1]

  return { deviceId, deviceName: os ? `${browser} on ${os}` : browser, platform: 'web' }
}
