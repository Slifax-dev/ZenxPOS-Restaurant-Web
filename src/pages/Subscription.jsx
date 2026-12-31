import {
  mdiAlertCircleOutline, mdiCalendarClockOutline, mdiCashMultiple, mdiCreditCardCheckOutline, mdiDownload,
  mdiEmailFastOutline, mdiFilePdfBox, mdiRefresh, mdiSilverwareForkKnife,
} from '@mdi/js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import Icon from '../components/Icon.jsx'
import RenewalModal from '../components/RenewalModal.jsx'
import { showToast } from '../components/toastStore.js'
import { updateUser } from '../store/authSlice.js'
import { apiError } from '../utils/billing.js'
import { money } from '../utils/format.js'
import { saveUser } from '../utils/session.js'

const STATUS = {
  active: ['Active', 'completed'],
  expiring: ['Expiring soon', 'active'],
  grace: ['Expired · grace period', 'cancelled'],
  expired: ['Expired', 'cancelled'],
}
const FILTERS = [['all', 'All'], ['subscription', 'Subscription'], ['installation', 'Installation']]

const validityNote = (data) => {
  const days = (count) => `${count} ${count === 1 ? 'day' : 'days'}`
  if (data.status === 'grace') {
    return `Renew by ${data.graceEndsOn} (${data.graceDaysLeft === 0 ? 'last day today' : `${days(data.graceDaysLeft)} left`}) to keep using ZenxPOS.`
  }
  if (data.status === 'expired') return 'Your plan has ended. Renew to continue billing.'
  return data.daysLeft === 0 ? 'Your plan ends today.' : `${days(data.daysLeft)} left`
}

export default function Subscription() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const { state } = useLocation()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState(null)
  const [renewing, setRenewing] = useState(Boolean(state?.renew))
  const allowed = user?.isAdmin === 1 || Boolean(user?.renewalRequired)

  const load = useCallback(() => api.get(endpoints.subscriptionDetails)
    .then(({ data: response }) => {
      if (!response?.data) throw new Error(response?.errors || 'No subscription details')
      setData(response.data)
      setError('')
    })
    .catch((failure) => setError(apiError(failure, 'Unable to load subscription details. Check your connection and try again.'))), [])

  useEffect(() => {
    if (allowed) load()
  }, [allowed, load])

  if (!allowed) return <Navigate to="/home" replace />

  // After payment, lift the renewal lock and pick up the new expiry date.
  const renewed = async (invoice) => {
    let latest = { ...user, renewalRequired: false, licenseExpiryDate: invoice?.renewedUntil }
    try {
      const { data: response } = await api.get(endpoints.getPermissions)
      if (response?.data?.user) latest = { ...latest, ...response.data.user, renewalRequired: false }
    } catch (failure) {
      console.warn('Profile refresh failed:', failure.message)
    }
    saveUser(latest)
    dispatch(updateUser(latest))
    await load()
  }

  const download = async (invoice) => {
    setBusy(`download:${invoice.id}`)
    try {
      const { data: file } = await api.get(endpoints.invoicePdf(invoice.id), { responseType: 'blob', headers: { Accept: 'application/pdf' } })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `ZenxPOS-Invoice-${invoice.invoiceNumber}.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
    } catch (failure) {
      console.warn('Invoice download failed:', failure.message)
      showToast('error', 'Download failed', 'Unable to download the invoice.')
    } finally {
      setBusy(null)
    }
  }

  const email = async (invoice) => {
    setBusy(`email:${invoice.id}`)
    try {
      const { data: response } = await api.post(endpoints.emailInvoice(invoice.id), {})
      showToast('success', 'Invoice sent', `${invoice.invoiceNumber} was emailed to ${response?.data?.sentTo || 'your email'}.`)
    } catch (failure) {
      showToast('error', 'Email not sent', apiError(failure, 'Unable to email the invoice. Try again or download it.'))
    } finally {
      setBusy(null)
    }
  }

  const invoices = (data?.invoices || []).filter((row) => filter === 'all' || row.type === filter)
  const [statusLabel, statusClass] = STATUS[data?.status] || STATUS.active
  const progress = data?.plan?.months && data.daysLeft != null
    ? Math.min(100, Math.max(2, (data.daysLeft / (data.plan.months * 30.4)) * 100))
    : 0

  return (
    <div className="dashboard">
      <div className="page-title">
        <span className="round-icon big"><Icon path={mdiCreditCardCheckOutline} size={28} /></span>
        <div>
          <h1>Subscription</h1>
          <p>Your ZenxPOS plan, validity and invoices</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setRenewing(true)}>
          <Icon path={mdiRefresh} />Renew Plan
        </button>
      </div>

      {error && (
        <div className="error-box" role="alert">
          <Icon path={mdiAlertCircleOutline} />{error}
          <button type="button" className="retry" onClick={load}><Icon path={mdiRefresh} />Retry</button>
        </div>
      )}
      {!data && !error && <p className="empty">Loading subscription…</p>}

      {data && (
        <>
          <div className="plan-grid">
            <section className="panel">
              <header className="card-title"><Icon path={mdiSilverwareForkKnife} />Current plan</header>
              <strong className="plan-name">{data.plan?.label}</strong>
              <p className="muted">
                <b>{money(data.plan?.amount)}</b>{data.plan?.months ? ` / ${data.plan.months} months` : ''} · incl. {data.plan?.gstPercent}% GST
              </p>
              <span className={`status ${statusClass} plan-status`}>{statusLabel}</span>
            </section>

            <section className="panel">
              <header className="card-title"><Icon path={mdiCalendarClockOutline} />Validity</header>
              <div className="date-row">
                <div><small>Started</small><strong>{data.startDate || '—'}</strong></div>
                <div><small>Valid till</small><strong>{data.endDate || '—'}</strong></div>
              </div>
              <div className={`share validity ${statusClass}`}><i style={{ width: `${progress}%` }} /></div>
              <p className="muted">{validityNote(data)}</p>
            </section>

            <section className="panel">
              <header className="card-title"><Icon path={mdiCashMultiple} />Payments</header>
              <dl className="review-list">
                <div><dt>Subscription paid</dt><dd>{money(data.subscriptionPaid)}</dd></div>
                <div><dt>Installation</dt><dd>{money(data.installation?.amount)}</dd></div>
                <div><dt>Installation paid</dt><dd>{money(data.installation?.paid)}</dd></div>
                <div><dt>Installation balance</dt><dd className={data.installation?.balance > 0 ? 'due' : ''}>{money(data.installation?.balance)}</dd></div>
              </dl>
            </section>
          </div>

          <section className="panel">
            <header className="panel-header">
              <div>
                <h2>Invoices</h2>
                <p>
                  {data.invoices?.length || 0} {data.invoices?.length === 1 ? 'invoice' : 'invoices'}
                  {data.email?.available ? ` · Email sends to ${data.email.to}` : ' · Email is not set up yet, use Download'}
                </p>
              </div>
              <div className="segmented">
                {FILTERS.map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
                ))}
              </div>
            </header>

            {invoices.length === 0 ? (
              <p className="empty">{filter === 'all' ? 'No invoices yet. They appear here after each payment.' : 'No invoices of this type yet.'}</p>
            ) : (
              <ul className="invoice-list">
                {invoices.map((invoice) => (
                  <li key={invoice.id}>
                    <Icon path={mdiFilePdfBox} size={28} className="pdf" />
                    <div>
                      <strong>{invoice.invoiceNumber}</strong>
                      <small>{invoice.title} · {invoice.date || '—'} · {invoice.paymentMode}</small>
                    </div>
                    <b>{money(invoice.amount)}</b>
                    <button type="button" className="secondary-button" onClick={() => download(invoice)} disabled={Boolean(busy)}>
                      <Icon path={mdiDownload} />{busy === `download:${invoice.id}` ? 'Downloading…' : 'Download'}
                    </button>
                    <button type="button" className="primary-button" onClick={() => email(invoice)} disabled={Boolean(busy) || !data.email?.available}>
                      <Icon path={mdiEmailFastOutline} />{busy === `email:${invoice.id}` ? 'Sending…' : 'Email me'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {renewing && <RenewalModal onClose={() => setRenewing(false)} onRenewed={renewed} />}
    </div>
  )
}
