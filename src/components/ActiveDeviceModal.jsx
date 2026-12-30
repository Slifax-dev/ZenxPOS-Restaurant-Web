import { mdiAlertOutline, mdiCellphone, mdiCellphoneLock, mdiLogin, mdiMapMarkerOutline, mdiShieldAlertOutline } from '@mdi/js'
import { useState } from 'react'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'

const formatTime = (value) => {
  const date = new Date(value)
  return !value || Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// "Sign out on <device>" is for a device that is unavailable (switched off, lost, stolen).
// A caution step comes first; "Proceed anyway" retries the login with signOutOtherDevice.
export default function ActiveDeviceModal({ device, onClose, onSignOutThere }) {
  const [confirming, setConfirming] = useState(false)
  const name = device.deviceName || (device.platform ? `${device.platform} device` : 'Another device')
  const limit = Number(device.deviceLimit) || 1

  if (confirming) {
    return (
      <Modal onClose={() => setConfirming(false)} className="center" label={`Sign out on ${name}`}>
        <span className="round-icon big danger"><Icon path={mdiAlertOutline} size={24} /></span>
        <h2>Sign out on {name}?</h2>
        <p className="muted">
          {limit === 1
            ? `${name} and any earlier signed-in devices will be logged out right away, and this account will continue here.`
            : `${name} will be logged out right away so this account can continue here.`}
          {' '}Anything not yet saved on {name} may be lost.
        </p>
        <div className="caution">
          <Icon path={mdiShieldAlertOutline} size={16} />
          <span>Only do this if {name} is yours and unavailable. If you don&apos;t recognise it, change your password after signing in.</span>
        </div>
        <button type="button" className="danger-button" onClick={onSignOutThere}>Proceed anyway</button>
        <button type="button" className="secondary-button block" onClick={() => setConfirming(false)}>Go back</button>
      </Modal>
    )
  }

  return (
    <Modal onClose={onClose} className="center" label="Already logged in on another device">
      <span className="round-icon big"><Icon path={mdiCellphoneLock} size={24} /></span>
      <h2>Already logged in on another device</h2>
      <p className="muted">
        {limit === 1
          ? 'This account can be used on one device at a time and is currently active on:'
          : `This account can be used on ${limit} devices at a time and they are all in use, including:`}
      </p>
      <ul className="device-details">
        <li><Icon path={mdiCellphone} size={15} />{name}</li>
        <li><Icon path={mdiMapMarkerOutline} size={15} />{device.location || 'Unknown location'}</li>
        <li><Icon path={mdiLogin} size={15} />Logged in {formatTime(device.loggedInAt)}</li>
      </ul>
      {device.canSignOut && (
        <button type="button" className="secondary-button block" onClick={() => setConfirming(true)}>
          Sign out on {name}
          <small>My device is unavailable</small>
        </button>
      )}
      <button type="button" className="primary-button" onClick={onClose}>OK</button>
    </Modal>
  )
}
