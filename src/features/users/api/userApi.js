// Server calls of Users and Access Levels (same endpoints as the mobile app).
import { api } from '../../../api/client.js'

const read = ({ data }) => {
  if (!data?.success) throw data
  return data.data
}
const post = async (url, body) => read(await api.post(url, body))

export const getUsers = (filters) => post('/api/getUsers', filters)
export const getUser = (id) => post('/api/getUserById', { id })
export const saveUser = (user) => post(user.id ? '/api/updateUser' : '/api/addUser', user)

export const getActiveRoles = async () => {
  const roles = []
  for (let page = 1, last = 1; page <= last; page += 1) {
    const data = await post('/api/getRoles', { searchStr: null, status: 1, page })
    roles.push(...data.roles)
    last = data.pagination?.lastPage || 1
  }
  return roles
}

// Requests from staff who forgot their password.
export const getResetRequests = async () => read(await api.get('/api/passwordResetRequests'))
export const resetRequestedPassword = (body) => post('/api/resetRequestedPassword', body)

export const getRoleAccess = (roleId) => post('/api/getRoleAccessLevels', { roleId })
export const saveRoleAccess = (body) => post('/api/saveRoleAccessLevels', body)
