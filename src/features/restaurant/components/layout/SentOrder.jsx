// The KOTs already sent to the kitchen for a table (read only).
import { mdiClipboardListOutline, mdiClose } from '@mdi/js'
import { useCallback } from 'react'
import Icon from '../../../../components/Icon.jsx'
import Loader from '../../../../components/Loader.jsx'
import Modal from '../../../../components/Modal.jsx'
import { getSentOrder } from '../../api/diningApi.js'
import useLoad from '../../hooks/useLoad.js'
import { momentLabel } from '../../utils/storeTime.js'

export default function SentOrder({ table, timeZone, onClose }) {
  const sessionId = table.live.tableSessionId
  const load = useCallback(() => getSentOrder(sessionId), [sessionId])
  const { data, loading, error, reload } = useLoad(load)
  const tickets = data?.kots ?? []

  return (
    <Modal label="Sent order" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiClipboardListOutline} size={22} /></span>
        <div><h2>Order · Table {table.tableName}</h2></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        {loading && <Loader />}
        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}
        {!loading && !error && !tickets.length && <p className="muted">No KOT has been sent yet.</p>}
        {tickets.map((kot) => (
          <section className="tl-kot" key={kot.kotId}>
            <h3>KOT #{kot.kotNo}<small>{momentLabel(kot.createdAt, timeZone)}</small><em>{kot.kotStatusName}</em></h3>
            {kot.remarks && <p>{kot.remarks}</p>}
            <ul>
              {kot.items.map((item) => (
                <li key={item.kotTranId}>
                  <b>{item.qty} ×</b>
                  <span>{item.productFullName || `Item #${item.productId}`}{item.remarks && <small>{item.remarks}</small>}</span>
                  <em>{item.itemStatusName}</em>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
      </footer>
    </Modal>
  )
}
