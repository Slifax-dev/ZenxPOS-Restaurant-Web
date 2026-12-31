// Step 2: categories and dishes; tap a dish to add it.
import { mdiPlus } from '@mdi/js'
import noResult from '../../../../assets/empty/SearchingNoItemsSmall.png'
import Thumb from '../../../../components/combos/Thumb.jsx'
import EmptyState from '../../../../components/EmptyState.jsx'
import Icon from '../../../../components/Icon.jsx'
import Loader from '../../../../components/Loader.jsx'
import { money } from '../../../../utils/combos.js'

export default function MenuGrid({ menu, categories, category, onCategory, cart, onAdd }) {
  return (
    <>
      <div className="ko-categories">
        {categories.map((entry) => (
          <button key={entry.id ?? 'all'} type="button" className={entry.id === category ? 'active' : ''} onClick={() => onCategory(entry.id)}>
            {entry.categoryName}{Number.isSafeInteger(entry.productCount) && ` (${entry.productCount})`}
          </button>
        ))}
      </div>
      {menu.error && <p className="error-box" role="alert">{menu.error}<button type="button" className="retry" onClick={menu.retry}>Retry</button></p>}
      {menu.loading && <Loader text="Loading menu…" />}
      <div className="ko-scroll ko-menu">
        {menu.items.map((item) => {
          const quantity = cart.reduce((sum, row) => (row.productId === item.id ? sum + row.qty : sum), 0)
          return (
            <button key={item.id} type="button" className={`ko-dish${quantity ? ' picked' : ''}`} onClick={() => onAdd(item)}>
              <Thumb src={item.image} size={72} />
              <span className="ko-dish-name">{item.type && <i className={`ko-food ${item.type}`} />}{item.name}</span>
              <span className="ko-dish-price">{money(item.price)}<em><Icon path={mdiPlus} size={16} /></em></span>
              {quantity > 0 && <b>{quantity}</b>}
            </button>
          )
        })}
      </div>
      {!menu.loading && !menu.error && !menu.items.length && <EmptyState image={noResult} title="No items found" />}
    </>
  )
}
