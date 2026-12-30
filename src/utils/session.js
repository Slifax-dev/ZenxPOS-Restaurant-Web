// Same storage keys as the mobile app.
const TOKEN_KEY = 'userToken'
const USER_KEY = 'userData'
export const SESSION_MESSAGE_KEY = 'sessionMessage'

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export const saveUser = (user) => localStorage.setItem(USER_KEY, JSON.stringify(user))

export const saveSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token)
  saveUser(user)
}

export const loadSession = () => {
  try {
    const token = getToken()
    const user = JSON.parse(localStorage.getItem(USER_KEY))
    return token && user ? { token, user } : null
  } catch {
    return null
  }
}

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
