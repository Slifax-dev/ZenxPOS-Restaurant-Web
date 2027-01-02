import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api/client.js'
import { endpoints } from './api/endpoints.js'
import AppLayout from './components/layout/AppLayout.jsx'
import BillBusterPage from './features/promotions/BillBusterPage.jsx'
import ComplimentaryPage from './features/promotions/ComplimentaryPage.jsx'
import CouponsPage from './features/promotions/CouponsPage.jsx'
import HappyHoursPage from './features/promotions/HappyHoursPage.jsx'
import GroupWiseDiscountsPage from './features/promotions/GroupWiseDiscountsPage.jsx'
import ProductWiseDiscountsPage from './features/promotions/ProductWiseDiscountsPage.jsx'
import PurchaseWiseDiscountsPage from './features/promotions/PurchaseWiseDiscountsPage.jsx'
import FloorsPage from './features/restaurant/FloorsPage.jsx'
import KitchenDisplayPage from './features/restaurant/KitchenDisplayPage.jsx'
import KotOrdersPage from './features/restaurant/KotOrdersPage.jsx'
import KotSystemPage from './features/restaurant/KotSystemPage.jsx'
import ReservationsPage from './features/restaurant/ReservationsPage.jsx'
import TableLayoutPage from './features/restaurant/TableLayoutPage.jsx'
import TablesPage from './features/restaurant/TablesPage.jsx'
import TableTypesPage from './features/restaurant/TableTypesPage.jsx'
import AccessLevelsPage from './features/users/AccessLevelsPage.jsx'
import UsersPage from './features/users/UsersPage.jsx'
import Combos from './pages/Combos.jsx'
import ExpensesPage from './features/expenses/ExpensesPage.jsx'
import ProductFormPage from './features/products/ProductFormPage.jsx'
import ProductsPage from './features/products/ProductsPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Login from './pages/Login.jsx'
import Master from './pages/Master.jsx'
import Register from './pages/Register.jsx'
import Splash from './pages/Splash.jsx'
import Subscription from './pages/Subscription.jsx'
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
      <Route element={isLoggedIn ? <AppLayout /> : <Navigate to="/login" replace />}>
        <Route path="/home" element={<Dashboard />} />
        <Route path="/m/subscription" element={<Subscription />} />
        <Route path="/m/combos" element={<Combos />} />
        <Route path="/m/coupons" element={<CouponsPage />} />
        <Route path="/m/bill-buster" element={<BillBusterPage />} />
        <Route path="/m/happy-hours" element={<HappyHoursPage />} />
        <Route path="/m/complimentary" element={<ComplimentaryPage />} />
        <Route path="/m/group-wise-discounts" element={<GroupWiseDiscountsPage />} />
        <Route path="/m/product-wise-discounts" element={<ProductWiseDiscountsPage />} />
        <Route path="/m/purchase-wise-discounts" element={<PurchaseWiseDiscountsPage />} />
        <Route path="/m/products" element={<ProductsPage />} />
        <Route path="/m/products/new" element={<ProductFormPage />} />
        <Route path="/m/products/:productId/edit" element={<ProductFormPage />} />
        <Route path="/m/table-types" element={<TableTypesPage />} />
        <Route path="/m/floors" element={<FloorsPage />} />
        <Route path="/m/tables" element={<TablesPage />} />
        <Route path="/m/table-layout" element={<TableLayoutPage />} />
        <Route path="/m/table-reservation" element={<ReservationsPage />} />
        <Route path="/m/kot-system" element={<KotSystemPage />} />
        <Route path="/m/kot-orders" element={<KotOrdersPage />} />
        <Route path="/m/kitchen-display-system" element={<KitchenDisplayPage />} />
        <Route path="/m/expenses-entry" element={<ExpensesPage />} />
        <Route path="/m/users" element={<UsersPage />} />
        <Route path="/m/access-levels" element={<AccessLevelsPage />} />
        <Route path="/m/:slug" element={<Master />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
