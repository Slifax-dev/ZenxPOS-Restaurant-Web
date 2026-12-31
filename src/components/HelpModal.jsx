import {
  mdiCheckCircleOutline, mdiChevronDown, mdiClose, mdiEmailOutline, mdiHeadset, mdiHelpCircleOutline,
  mdiMessageTextOutline, mdiPhone, mdiPhoneInTalkOutline, mdiPhoneOutgoing,
  mdiSend,
} from '@mdi/js'
import { useState } from 'react'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'

// Contacts, questions and the request fields are the same as in the mobile app.
const CONTACTS = [
  { label: 'Support line 1', value: '+91 9876543210', href: 'tel:+919876543210', icon: mdiPhone, action: 'Call', actionIcon: mdiPhoneOutgoing },
  { label: 'Support line 2', value: '+91 9876543210', href: 'tel:+919876543210', icon: mdiPhone, action: 'Call', actionIcon: mdiPhoneOutgoing },
  { label: 'Email', value: 'support@zenxpos.com', href: 'mailto:support@zenxpos.com', icon: mdiEmailOutline, action: 'Email', actionIcon: mdiSend },
]

const FAQS = [
  ['How do I raise a support request?', 'Open "Raise a request" from the menu, choose a priority, fill in the title and description, then click Submit request.'],
  ['What do the priorities mean?', 'P1 is for critical issues that stop billing, P2 is for warnings or UI problems, and P3 is for general questions.'],
  ['How soon will I get a response?', 'Critical requests are handled first. You can also call or email us from the "Contact us" section.'],
  ['Payment failed but the amount was deducted. What now?', 'Raise a P1 request and add the bill number and transaction details in the description.'],
]

const PRIORITIES = [
  ['P1', 'Critical', 'Billing stopped'],
  ['P2', 'Problem', 'Something is wrong'],
  ['P3', 'Question', 'General help'],
]

// key, menu title, menu subtitle, icon, panel subtitle
const TABS = [
  ['contact', 'Contact us', 'Call or email us', mdiPhoneInTalkOutline, 'Tap Call or Email to reach our support team.'],
  ['faq', 'Help & FAQs', 'Quick answers', mdiHelpCircleOutline, 'Find quick answers to common questions.'],
  ['request', 'Raise a request', 'Report an issue', mdiMessageTextOutline, 'Tell us what went wrong and we will look into it.'],
]

const EMPTY = { priority: 'P3', contactNumber: '', title: '', description: '' }

const errorText = (value) => {
  if (Array.isArray(value)) return value.join(', ')
  if (value && typeof value === 'object') return Object.values(value).flat().join(', ')
  return value ? String(value) : 'Unable to submit the support request.'
}

export default function HelpModal({ onClose }) {
  const [tab, setTab] = useState('contact')
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const [, panelTitle, , , panelSubtitle] = TABS.find(([key]) => key === tab)

  const change = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setFeedback(null)
  }

  const submit = async (event) => {
    event.preventDefault()
    const title = form.title.trim()
    const description = form.description.trim()
    if (title.length < 3 || description.length < 5) {
      setFeedback({ type: 'error', text: 'Enter a short title and a clear description of the issue.' })
      return
    }
    setSaving(true)
    try {
      const { data } = await api.post(endpoints.supportIncidents, {
        priority: form.priority,
        category: 'other',
        title,
        description,
        contactNumber: form.contactNumber.trim() || undefined,
      })
      if (data?.success === false) throw new Error(errorText(data.errors))
      setForm(EMPTY)
      setFeedback({ type: 'success', text: data?.message || 'Support request submitted.' })
    } catch (error) {
      setFeedback({ type: 'error', text: errorText(error.response?.data?.errors || error.message) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal className="help-modal" label="Help and support" onClose={onClose}>
      <div className="modal-header help-header">
        <span className="help-badge"><Icon path={mdiHeadset} size={20} /></span>
        <div>
          <h2>Help & Support</h2>
          <small>We're here to help you</small>
        </div>
        <button type="button" className="close-button" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </div>

      <div className="help-layout">
        <div className="help-tabs" role="tablist">
          {TABS.map(([key, title, subtitle, icon]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              <span><Icon path={icon} /></span>
              <span><strong>{title}</strong><small>{subtitle}</small></span>
            </button>
          ))}
        </div>

        <div className="help-body">
          <h3>{panelTitle}</h3>
          <p className="help-sub">{panelSubtitle}</p>

        {tab === 'contact' && (
          <ul className="contact-list">
            {CONTACTS.map((contact) => (
              <li key={contact.label}>
                <a href={contact.href} aria-label={`${contact.action} ${contact.value}`}>
                  <span className="round-icon"><Icon path={contact.icon} /></span>
                  <span><small>{contact.label}</small>{contact.value}</span>
                  <b><Icon path={contact.actionIcon} size={15} />{contact.action}</b>
                </a>
              </li>
            ))}
          </ul>
        )}

        {tab === 'faq' && (
          <div className="faq-list">
            {FAQS.map(([question, answer], index) => (
              <details key={question} name="faq" open={index === 0}>
                <summary>{question}<Icon path={mdiChevronDown} /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        )}

        {tab === 'request' && (
          <form onSubmit={submit} noValidate>
            <span className="field-label">How urgent is it?</span>
            <div className="priority-row" role="radiogroup">
              {PRIORITIES.map(([value, label, hint]) => (
                <button key={value} type="button" role="radio" className={value} aria-checked={form.priority === value} onClick={() => change('priority', value)}>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </button>
              ))}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="help-phone">Contact number <span className="optional">(optional)</span></label>
              <div className="input">
                <input id="help-phone" type="tel" maxLength={15} value={form.contactNumber} onChange={(event) => change('contactNumber', event.target.value)} />
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="help-title">Issue title <span className="required">*</span></label>
              <div className="input">
                <input id="help-title" maxLength={100} placeholder="e.g. Payment could not be completed" value={form.title} onChange={(event) => change('title', event.target.value)} />
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="help-description">Description <span className="required">*</span></label>
              <div className="input">
                <textarea id="help-description" rows={3} placeholder="What happened, and what were you doing when it happened?" value={form.description} onChange={(event) => change('description', event.target.value)} />
              </div>
            </div>
            {feedback && (
              <p className={`feedback ${feedback.type}`} role="alert">
                {feedback.type === 'success' && <Icon path={mdiCheckCircleOutline} />}{feedback.text}
              </p>
            )}
            <button type="submit" className="primary-button help-submit" disabled={saving}>
              <Icon path={mdiSend} />{saving ? 'Submitting…' : 'Submit request'}
            </button>
          </form>
        )}
        </div>
      </div>
    </Modal>
  )
}
