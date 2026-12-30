import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api/client.js'
import { endpoints } from './api/endpoints.js'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Splash from './pages/Splash.jsx'
import { updateUser } from './store/authSlice.js'
import { saveUser } from './utils/session.js'

export default function App() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const isLoggedIn = Boolean(token)

  // Open with the cached permissions first, then refresh them in the background.
  useEffect(() => {
    if (!token) return
    api.get(endpoints.getPermissions)
      .then(({ data }) => {
        const user = data?.data?.user
        if (!data?.success || !user) return
        saveUser(user)
        dispatch(updateUser({ ...user, permissions: user.permissions || [] }))
      })
      .catch((error) => console.warn('Permission refresh failed:', error.message))
  }, [token, dispatch])

  return (
    <Routes>
      <Route path="/" element={<Splash />} />
      <Route path="/login" element={isLoggedIn ? <Navigate to="/home" replace /> : <Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/home" element={isLoggedIn ? <Home /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
