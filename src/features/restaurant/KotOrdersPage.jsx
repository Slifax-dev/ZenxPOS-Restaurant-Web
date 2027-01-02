// KOT Orders: pick a table, add dishes, send the KOT to the kitchen.
import {
  mdiCalendarCheck, mdiClipboardListOutline, mdiClose, mdiDeleteSweepOutline, mdiReceiptTextCheckOutline, mdiTableChair,
} from '@mdi/js'
import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import ChefLoader from './components/orders/ChefLoader.jsx'
import { showToast } from '../../components/toastStore.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import { addToTable, checkInTable, getCategories, getOrderTables, getVariants, startTable } from './api/orderApi.js'
import BillModal from './components/bill/BillModal.jsx'
import SentOrder from './components/layout/SentOrder.jsx'
import CartPanel from './components/orders/CartPanel.jsx'
import ComboModal from './components/orders/ComboModal.jsx'
import ConfirmDialog from './components/orders/ConfirmDialog.jsx'
import MenuGrid from './components/orders/MenuGrid.jsx'
import NoteModal from './components/orders/NoteModal.jsx'
import OrderDetails from './components/orders/OrderDetails.jsx'
import SoundControl from './components/orders/SoundControl.jsx'
import TablePicker from './components/orders/TablePicker.jsx'
import VariantModal from './components/orders/VariantModal.jsx'
import SearchBox from './components/kot/SearchBox.jsx'
import useLive from './hooks/useLive.js'
import useLoad from './hooks/useLoad.js'
import useMenu from './hooks/useMenu.js'
import useOrderSound from './hooks/useOrderSound.js'
import useWaiter from './hooks/useWaiter.js'
import { canDo } from './utils/diningRules.js'
import { cartLine, canOrder, canWalkIn, changeCart, kitchenTicket, orderItems, replaceLine } from './utils/orderRules.js'
import printKot from './utils/printKot.js'
import { momentLabel } from './utils/storeTime.js'
import './restaurant.css'
import './kot.css'
import './orders.css'

export default function KotOrdersPage() {
  const user = useSelector((state) => state.auth.user)
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload } = useLive(getOrderTables, 15000)
  const categories = useLoad(getCategories).data ?? []
  const [tableId, setTableId] = useState(() => Number(params.get('table')) || null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(null)
  const [carts, setCarts] = useState({})
  const [guests, setGuests] = useState(1)
  const [popup, setPopup] = useState(null) // { type, ... }
  const [sending, setSending] = useState(false)
  const attempt = useRef({})
  const sound = useOrderSound()

  const tables = data?.tables ?? []
  const picked = tables.find((table) => table.id === tableId)
  const table = picked && canOrder(picked) ? picked : null
  const menu = useMenu(search, category, Boolean(table))
  const waiter = useWaiter(user, table?.sessionId ?? null)
  // A new session on the same table gets its own, empty cart.
  const cartKey = table ? `${table.id}:${table.sessionId ?? 'new'}` : ''
  const cart = carts[cartKey] ?? []
  const change = (line, amount) => {
    if (amount > 0) sound.play()
    setCarts((all) => ({ ...all, [cartKey]: changeCart(all[cartKey] ?? [], line, amount) }))
  }
  const setCart = (rows) => setCarts((all) => ({ ...all, [cartKey]: rows }))
  const closePopup = () => setPopup(null)

  const open = (next) => {
    setTableId(next?.id ?? null)
    setSearch('')
    setCategory(null)
    setGuests(1)
    closePopup()
    if (params.has('table')) setParams({}, { replace: true })
  }

  const pick = (next) => {
    if (next.sessionId) return open(next)
    if (next.occupancy) return showToast('info', `Table ${next.name}`, 'This table is being billed or cleaned.')
    const due = next.booking && Date.parse(next.booking.checkInFrom) <= data.now && canDo(user, 'tablereservation', 'add')
    if (due) return setPopup({ type: 'checkin', table: next })
    if (canWalkIn(next)) return open(next)
    return showToast('info', 'Table reserved', next.booking?.at ? `Next reservation: ${momentLabel(next.booking.at, user?.timeZone)}` : 'Walk-in orders are unavailable for this table.')
  }

  const checkIn = async (target) => {
    closePopup()
    try {
      const session = await checkInTable(target.booking.id)
      if (session.sessionStatus !== 1) throw new Error('This reservation already has a completed order.')
      reload()
      open({ id: session.tableId })
    } catch (failure) {
      showToast('error', 'Reservation check-in', errorText(failure))
    }
  }

  const addDish = async (item) => {
    try {
      const variants = item.variants?.length ? item.variants : await getVariants(item.id)
      if (!variants.length) return showToast('error', item.name, 'No variants are available for this product.')
      if (variants[0].combo) return setPopup({ type: 'combo', item, variants })
      if (variants.length > 1) return setPopup({ type: 'variant', item, variants })
      change(cartLine(item, variants[0]), 1)
    } catch (failure) {
      showToast('error', item.name, errorText(failure))
    }
  }

  const closeBill = () => {
    if (cart.length) return showToast('info', `Table ${table.name}`, 'Send or clear the new items before closing the bill.')
    return setPopup({ type: 'bill' })
  }

  const send = async () => {
    const order = { remarks: null, items: orderItems(cart), ...waiter.field() }
    setSending(true)
    try {
      let sent
      if (table.sessionId) {
        sent = await addToTable({ tableSessionId: table.sessionId, ...order })
      } else {
        // The same order sent again keeps its key, so the server never creates it twice.
        const signature = JSON.stringify([table.id, guests, order])
        if (attempt.current.signature !== signature) {
          attempt.current = { signature, key: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}` }
        }
        sent = await startTable({ requestKey: attempt.current.key, tableId: table.id, customerName: null, customerMobile: null, noOfPersons: guests, ...order })
      }
      attempt.current = {}
      setCart([])
      open(null)
      showToast('success', 'Success', 'KOT sent to kitchen')
      reload()
      const ticket = kitchenTicket(sent?.printEvent)
      if (ticket) printKot(user?.businessName, ticket.title, [ticket.kot])
    } catch (failure) {
      showToast('error', 'Could not send the KOT', errorText(failure))
    }
    setSending(false)
  }

  return (
    <div className="master ko-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('KOT Orders')} size={26} /></span>
        <div>
          <h1>KOT Orders</h1>
          <p>{table ? 'Add dishes and send them to the kitchen' : 'Select a table to start a KOT'}</p>
        </div>
        <SoundControl sound={sound} />
        <SearchBox value={search} onChange={setSearch} placeholder={table ? 'Search item name, code or hot key' : 'Search table name, code or floor'} />
        {table?.sessionId && <button type="button" className="secondary-button ko-head-button" onClick={() => setPopup({ type: 'history' })}><Icon path={mdiClipboardListOutline} />View KOTs</button>}
        {table?.sessionId && canDo(user, 'kot', 'add') && <button type="button" className="secondary-button ko-head-button" onClick={closeBill}><Icon path={mdiReceiptTextCheckOutline} />Close Bill</button>}
        {table && (
          <button type="button" className="primary-button ko-head-button" onClick={() => open(null)}>
            <Icon path={mdiTableChair} />{table.name}{table.ac ? ' (AC)' : ''}<Icon path={mdiClose} size={16} />
          </button>
        )}
      </div>

      <div className="ko-body">
        <section className="panel">
          {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}
          {loading && <ChefLoader text="Loading tables…" />}
          {table && <MenuGrid menu={menu} categories={categories} category={category} onCategory={setCategory} cart={cart} onAdd={addDish} />}
          {!table && data && <TablePicker tables={tables} carts={carts} search={search} timeZone={user?.timeZone} onPick={pick} />}
        </section>

        <CartPanel
          table={table}
          cart={cart}
          sending={sending}
          details={table && (
            <OrderDetails
              waiters={waiter.waiters} waiterId={waiter.value} onWaiter={waiter.choose} disabled={sending}
              guests={guests} capacity={table.capacity} onGuests={table.sessionId ? undefined : setGuests}
            />
          )}
          onChange={change}
          onNote={(row) => setPopup({ type: 'note', row })}
          onEdit={(row) => setPopup({ type: 'combo', item: row.source.item, variants: row.source.variants, row })}
          onRemove={(key) => setCart(cart.filter((row) => row.key !== key))}
          onClear={() => setPopup({ type: 'clear' })}
          onSend={send}
        />
      </div>

      {popup?.type === 'variant' && <VariantModal item={popup.item} variants={popup.variants} cart={cart} onChange={change} onClose={closePopup} />}
      {popup?.type === 'combo' && (
        <ComboModal
          item={popup.item} variants={popup.variants} row={popup.row} onClose={closePopup}
          onAdd={(line, quantity) => {
            if (popup.row) setCart(replaceLine(cart, popup.row.key, line, quantity))
            else change(line, quantity)
            closePopup()
          }}
        />
      )}
      {popup?.type === 'bill' && table?.sessionId && <BillModal table={table} onClose={closePopup} onSaved={() => { open(null); reload() }} />}
      {popup?.type === 'note' && <NoteModal row={popup.row} onClose={closePopup} onSave={(note) => { setCart(cart.map((row) => (row.key === popup.row.key ? { ...row, note } : row))); closePopup() }} />}
      {popup?.type === 'history' && table?.sessionId && <SentOrder table={{ tableName: table.name, live: { tableSessionId: table.sessionId } }} timeZone={user?.timeZone} onClose={closePopup} />}
      {popup?.type === 'clear' && <ConfirmDialog icon={mdiDeleteSweepOutline} title="Clear items?" text="Remove all items from this KOT?" yes="Clear" onYes={() => { setCart([]); closePopup() }} onClose={closePopup} />}
      {popup?.type === 'checkin' && (
        <ConfirmDialog
          icon={mdiCalendarCheck}
          title="Check in reservation?"
          text={`Confirm the reserved customer has arrived for ${momentLabel(popup.table.booking.at, user?.timeZone)}.`}
          yes="Check In"
          onYes={() => checkIn(popup.table)}
          extra={canWalkIn(popup.table) ? 'Start Walk-In' : undefined}
          onExtra={() => open(popup.table)}
          onClose={closePopup}
        />
      )}
    </div>
  )
}
