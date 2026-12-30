import {
  mdiAccount, mdiChefHat, mdiEyeOffOutline, mdiEyeOutline, mdiLock, mdiReceiptTextOutline, mdiSilverwareForkKnife,
  mdiTableChair,
} from '@mdi/js'
import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import ActiveDeviceModal from '../components/ActiveDeviceModal.jsx'
import AuthLayout from '../components/AuthLayout.jsx'
import ForgotPasswordModal from '../components/ForgotPasswordModal.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import TermsRow from '../components/TermsRow.jsx'
import { showToast } from '../components/toastStore.js'
import { setUser } from '../store/authSlice.js'
import { getDeviceDetails } from '../utils/device.js'
import { saveSession, SESSION_MESSAGE_KEY } from '../utils/session.js'

const validateEmailOrMobile = (value) => {
  if (!value.trim()) return 'Mobile number or email is required'
  if (/^\d+$/.test(value)) {
    if (value.length !== 10) return 'Mobile number must be exactly 10 digits'
    if (!/^[6-9]/.test(value)) return 'Please enter a valid mobile number starting with 6, 7, 8, or 9'
  } else if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)) {
    return 'Please enter a valid email address'
  }
  return ''
}

const expiryOf = (source) =>
  source?.endDate || source?.expiryDate || source?.licenseExpiryDate || source?.subscriptionEndDate

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [emailOrMobile, setEmailOrMobile] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [forgotOpen, setForgotOpen] = useState(false)
  const [activeDevice, setActiveDevice] = useState(null)

  useEffect(() => {
    const message = sessionStorage.getItem(SESSION_MESSAGE_KEY)
    if (!message) return
    sessionStorage.removeItem(SESSION_MESSAGE_KEY)
    showToast('info', 'Signed out', message)
  }, [])

  const showLoginError = (error) => {
    const message = Array.isArray(error)
      ? error.join(' ')
      : typeof error === 'string'
        ? error
        : error && typeof error === 'object' ? Object.values(error).flat().join(' ') : ''
    const text = message || 'Invalid email/mobile number or password'
    const fields = error && typeof error === 'object' && !Array.isArray(error) ? Object.keys(error).join(' ') : ''

    // A combined "invalid credentials" message goes under Password.
    if (
      /(email|mobile|phone|username).*(not found|does not exist|invalid|incorrect|registered)/i.test(text) ||
      /(email|mobile|phone|username)/i.test(fields)
    ) {
      setErrors({ emailOrMobile: text })
    } else {
      setErrors({ password: text })
    }
  }

  const changeEmailOrMobile = (value) => {
    if (/^\d/.test(value)) {
      const digits = value.replace(/\D/g, '')
      if (digits.length <= 10) setEmailOrMobile(digits)
    } else {
      setEmailOrMobile(value.slice(0, 50))
    }
    setErrors((current) => ({ ...current, emailOrMobile: '' }))
  }

  const login = async (signOutOtherDevice = false) => {
    const found = {
      emailOrMobile: validateEmailOrMobile(emailOrMobile),
      password: password.trim() ? '' : 'Password is required',
    }
    setErrors(found)
    if (found.emailOrMobile || found.password) return
    if (!acceptTerms) {
      showToast('error', 'Terms & Conditions', 'Please accept Terms & Conditions')
      return
    }

    setLoading(true)
    try {
      const { data: response } = await api.post(endpoints.login, {
        mobileEmail: emailOrMobile,
        password,
        ...getDeviceDetails(),
        appType: 'restaurant',
        ...(signOutOtherDevice ? { signOutOtherDevice: true } : {}),
      })
      if (!response?.success) {
        showLoginError(response?.errors || response?.message)
        return
      }

      const userData = response.data.user
      const user = { ...userData, permissions: userData.permissions || [] }
      saveSession(user.token, user)

      let expiryDate = userData.contract?.endDate || expiryOf(userData)
      if (!expiryDate) {
        try {
          const profile = await api.get(endpoints.getProfile)
          expiryDate = expiryOf(profile.data?.data)
        } catch (error) {
          console.warn('Unable to load license expiry after login:', error.message)
        }
      }
      const userWithExpiry = { ...user, licenseExpiryDate: expiryDate }
      saveSession(user.token, userWithExpiry)

      if (user.renewalRequired) {
        showToast('info', 'Subscription renewal required', 'Complete the Cashfree payment to resume service.')
      } else {
        showToast('success', 'Success', response.message)
      }
      // Updating the store moves a signed-in user from /login to /home.
      dispatch(setUser({ user: userWithExpiry, token: user.token, permissions: user.permissions }))
      navigate('/home', { replace: true })
    } catch (error) {
      const body = error.response?.data
      if (body?.data?.code === 'SESSION_ACTIVE_ELSEWHERE') {
        const { activeDevice: device, deviceLimit, canSignOutOtherDevice } = body.data
        setActiveDevice({ ...device, deviceLimit, canSignOut: canSignOutOtherDevice === true })
        return
      }
      const apiError = body?.errors || body?.message || 'Something went wrong'
      const status = error.response?.status
      if (status === 401 || status === 403 || /invalid|incorrect|credential|password|email|mobile/i.test(String(apiError))) {
        showLoginError(apiError)
      } else {
        showToast('error', 'Login Failed', String(apiError))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form
        className="login-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          login()
        }}
      >
        <Logo className="form-logo" />
        <span className="welcome-chip"><Icon path={mdiSilverwareForkKnife} size={16} />Restaurant Login</span>
        <h1>Welcome Back</h1>
        <p className="subtitle">Sign in to access your restaurant dashboard</p>

        <div className="field">
          <label className="field-label" htmlFor="login-id">Email or Mobile Number</label>
          <div className={`input ${errors.emailOrMobile ? 'invalid' : ''}`}>
            <Icon path={mdiAccount} size={20} className="grey" />
            <input
              id="login-id"
              placeholder="Enter email or mobile number"
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              value={emailOrMobile}
              onChange={(event) => changeEmailOrMobile(event.target.value)}
            />
          </div>
          {errors.emailOrMobile && <p className="error-text">{errors.emailOrMobile}</p>}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="login-password">Password</label>
          <div className={`input ${errors.password ? 'invalid' : ''}`}>
            <Icon path={mdiLock} className="grey" />
            <input
              id="login-password"
              placeholder="Enter your password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors((current) => ({ ...current, password: '' }))
              }}
            />
            <button
              type="button"
              className="eye-button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              <Icon path={showPassword ? mdiEyeOutline : mdiEyeOffOutline} />
            </button>
          </div>
          {errors.password && <p className="error-text">{errors.password}</p>}
        </div>

        <TermsRow accepted={acceptTerms} onChange={setAcceptTerms} onForgot={() => setForgotOpen(true)} />
        <button type="submit" className="primary-button" disabled={loading}>
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
        <p className="switch-row">New to ZenxPOS? <Link to="/register">Register your business</Link></p>
        <ul className="module-row">
          <li><Icon path={mdiReceiptTextOutline} size={22} />Billing</li>
          <li><Icon path={mdiTableChair} size={22} />Tables</li>
          <li><Icon path={mdiChefHat} size={22} />Kitchen</li>
        </ul>
      </form>

      {forgotOpen && <ForgotPasswordModal initialMobile={emailOrMobile} onClose={() => setForgotOpen(false)} />}
      {activeDevice && (
        <ActiveDeviceModal
          device={activeDevice}
          onClose={() => setActiveDevice(null)}
          onSignOutThere={() => {
            setActiveDevice(null)
            login(true)
          }}
        />
      )}
    </AuthLayout>
  )
}
