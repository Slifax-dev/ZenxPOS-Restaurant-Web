import { mdiAlertCircleOutline, mdiCheckDecagram, mdiClose, mdiInformationOutline, mdiLockOutline, mdiRefresh } from '@mdi/js'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import { apiError, loadCashfree } from '../utils/billing.js'
import { money } from '../utils/format.js'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import { showToast } from './toastStore.js'

// Same steps as the app: review the amount, pay with Cashfree, verify on the server.
export default function RenewalModal({ onClose, onRenewed }) {
  const [quote, setQuote] = useState(null)
  const [orderId, setOrderId] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadQuote = useCallback(() => api.get(endpoints.renewalQuote)
    .then(({ data }) => setQuote(data?.data ?? null))
    .catch((failure) => setError(apiError(failure, 'Unable to load the renewal amount.')))
    .finally(() => setBusy(false)), [])

  useEffect(() => { loadQuote() }, [loadQuote])

  const verify = async (id) => {
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post(endpoints.renewalVerify, { orderId: id })
      if (!data?.data?.paid) {
        setNotice(`Payment is ${String(data?.data?.status || 'pending').toLowerCase()}. Complete the payment, then click Verify Payment.`)
        return
      }
      setNotice('')
      setInvoice(data.data.invoice)
      showToast('success', 'Subscription renewed', 'Payment verified and service resumed.')
      await onRenewed(data.data.invoice)
    } catch (failure) {
      setError(apiError(failure, 'Unable to verify Cashfree payment.'))
    } finally {
      setBusy(false)
    }
  }

  const pay = async () => {
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post(endpoints.renewalCheckout, {})
      const checkout = data?.data
      if (!checkout?.paymentSessionId) throw new Error('Unable to initialize Cashfree.')
      const Cashfree = await loadCashfree()
      setOrderId(checkout.orderId)
      await Cashfree({ mode: checkout.environment === 'production' ? 'production' : 'sandbox' })
        .checkout({ paymentSessionId: checkout.paymentSessionId, redirectTarget: '_modal' })
      await verify(checkout.orderId)
    } catch (failure) {
      setError(apiError(failure, 'Unable to initialize Cashfree.'))
      setBusy(false)
    }
  }

  const retry = () => {
    setBusy(true)
    setError('')
    loadQuote()
  }

  const notConfigured = quote && !quote.cashfreeConfigured

  return (
    <Modal label="Renew subscription" onClose={onClose}>
      <div className="modal-header">
        <span className="round-icon"><Icon path={invoice ? mdiCheckDecagram : mdiRefresh} /></span>
        <h2>{invoice ? 'Renewal completed' : 'Renew Subscription'}</h2>
        <button type="button" className="close-button" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </div>

      {error && <div className="error-box" role="alert"><Icon path={mdiAlertCircleOutline} />{error}</div>}
      {notice && <p className="caution renewal-notice"><Icon path={mdiInformationOutline} />{notice}</p>}
      {notConfigured && !invoice && (
        <div className="error-box">ZenxPOS Cashfree renewal is not configured on the server. Contact the technical team.</div>
      )}

      {invoice ? (
        <div className="renewal-amount">
          <strong>{money(invoice.amount)}</strong>
          <span>{invoice.invoiceNumber}</span>
          <small>Renewed until {new Date(invoice.renewedUntil).toLocaleDateString('en-IN')}. The invoice is in your list.</small>
        </div>
      ) : quote ? (
        <>
          <dl className="review-list">
            <div><dt>Plan</dt><dd>{quote.durationLabel}</dd></div>
            <div><dt>Current expiry</dt><dd>{quote.currentExpiry ? new Date(quote.currentExpiry).toLocaleDateString('en-IN') : '—'}</dd></div>
          </dl>
          <div className="renewal-amount">
            <small>Amount payable</small>
            <strong>{money(quote.amount)}</strong>
          </div>
        </>
      ) : busy && <p className="empty">Loading the renewal amount…</p>}

      <div className="modal-actions">
        {invoice ? (
          <button type="button" className="primary-button" onClick={onClose}>Done</button>
        ) : (
          <>
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            {!quote && !busy && <button type="button" className="primary-button" onClick={retry}>Try again</button>}
            {quote && orderId && (
              <button type="button" className="secondary-button" onClick={() => verify(orderId)} disabled={busy}>Verify Payment</button>
            )}
            {quote && (
              <button type="button" className="primary-button" onClick={pay} disabled={busy || notConfigured}>
                <Icon path={mdiLockOutline} size={16} /> {busy ? 'Please wait…' : 'Pay securely'}
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
