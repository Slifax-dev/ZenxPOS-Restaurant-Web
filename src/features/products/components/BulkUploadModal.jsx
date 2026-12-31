import { mdiClose, mdiDownload, mdiLoading, mdiPaperclip, mdiUpload } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import { bulkUpload, getSampleFile } from '../api/productApi.js'

// Uploads go through our own /uploads proxy, so a download works from this site.
const sameSite = (url) => {
  const { pathname, search } = new URL(url, window.location.href)
  return pathname.startsWith('/uploads/') ? pathname + search : url
}

export default function BulkUploadModal({ onClose, onUploaded }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)

  const download = async () => {
    try {
      const { fileUrl, fileName } = await getSampleFile()
      const link = document.createElement('a')
      link.href = sameSite(fileUrl)
      link.download = fileName || 'sample_product.csv'
      link.click()
    } catch (failure) {
      showToast('error', 'Could not download the sample', errorText(failure))
    }
  }

  const pick = (event) => {
    const [picked] = event.target.files
    event.target.value = ''
    if (!picked) return
    if (!picked.name.toLowerCase().endsWith('.csv') || picked.size > 5 * 1024 * 1024) {
      showToast('error', 'File not added', 'Choose a CSV file up to 5 MB.')
      return
    }
    setFile(picked)
    setResult(null)
  }

  const upload = async () => {
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      setResult(await bulkUpload(form))
      setFile(null)
      onUploaded()
    } catch (failure) {
      showToast('error', 'Upload failed', errorText(failure))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal label="Bulk upload" onClose={uploading ? undefined : onClose} className="master-modal product-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiUpload} size={22} /></span>
        <div>
          <h2>Bulk Upload</h2>
          <p>Add many products from a CSV file</p>
        </div>
        <button type="button" className="mm-close" onClick={onClose} disabled={uploading} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body product-section">
        <p className="muted">Download the sample file, fill it without changing the column headings, then upload it.</p>
        <div className="product-upload">
          <button type="button" className="secondary-button accent" onClick={download}><Icon path={mdiDownload} />Sample file</button>
          <label className="secondary-button">
            <Icon path={mdiPaperclip} />{file ? file.name : 'Choose CSV'}
            <input type="file" accept=".csv,text/csv" onChange={pick} hidden />
          </label>
        </div>

        {result && (
          <>
            <p><b>{result.totalRows}</b> rows read · <b>{result.productsInserted}</b> products added · <b>{result.variantsInserted}</b> variants added · <b>{result.variantsSkipped}</b> skipped</p>
            {result.errors?.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Row</th><th>Problem</th></tr></thead>
                  <tbody>{result.errors.map((item, index) => <tr key={index}><td>{item.row}</td><td>{item.message}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose} disabled={uploading}><Icon path={mdiClose} />Close</button>
        <button type="button" className="primary-button" onClick={upload} disabled={!file || uploading}>
          <Icon path={uploading ? mdiLoading : mdiUpload} className={uploading ? 'spin' : undefined} />{uploading ? 'Uploading…' : 'Upload'}
        </button>
      </footer>
    </Modal>
  )
}
