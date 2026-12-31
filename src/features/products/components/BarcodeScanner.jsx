// Reads a barcode with the camera. The scanning library loads only when this opens.
import { mdiBarcodeScan, mdiClose } from '@mdi/js'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'

const FORMATS = ['EAN_13', 'EAN_8', 'CODE_128', 'CODE_39', 'CODE_93', 'UPC_A', 'UPC_E']

const cameraError = (error) => {
  if (error.name === 'NotAllowedError') return 'Camera permission was not allowed.'
  if (error.name === 'NotFoundError') return 'No camera was found on this device.'
  return error.message || 'Unable to start the camera.'
}

export default function BarcodeScanner({ onClose, onRead }) {
  const video = useRef(null)
  const [error, setError] = useState('')
  const accept = useEffectEvent((value) => onRead(value))

  useEffect(() => {
    let stopped = false
    let stream
    let controls
    let previous = ''
    let count = 0
    const release = () => {
      controls?.stop()
      stream?.getTracks().forEach((track) => track.stop())
    }
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera scanning needs a secure (https) connection.')
        const { BrowserMultiFormatOneDReader, BarcodeFormat } = await import('@zxing/browser')
        const formats = new Set(FORMATS.map((name) => BarcodeFormat[name]))
        const reader = new BrowserMultiFormatOneDReader(undefined, { delayBetweenScanSuccess: 140 })
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
        if (stopped) return release()
        controls = await reader.decodeFromStream(stream, video.current, (result) => {
          if (stopped || !result || !formats.has(result.getBarcodeFormat())) return
          const value = result.getText().trim()
          if (!value) return
          // Three same reads in a row, so a blurred frame can't give a wrong number.
          count = previous === value ? count + 1 : 1
          previous = value
          if (count >= 3) {
            stopped = true
            accept(value)
          }
        })
        if (stopped) release()
      } catch (failure) {
        release()
        if (!stopped) setError(cameraError(failure))
      }
    }
    start()
    return () => {
      stopped = true
      release()
    }
  }, [])

  return (
    <Modal label="Scan barcode" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiBarcodeScan} size={22} /></span>
        <div>
          <h2>Scan Barcode / EAN</h2>
          <p>Keep the barcode steady in front of the camera</p>
        </div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        {error
          ? <p className="error-box" role="alert">{error} Type the number or use a USB scanner.</p>
          : <video className="product-camera" ref={video} muted playsInline />}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
      </footer>
    </Modal>
  )
}
