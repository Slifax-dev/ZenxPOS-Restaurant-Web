// Numbered page buttons with first / last, as on the mobile app.
import { mdiChevronLeft, mdiChevronRight, mdiPageFirst, mdiPageLast } from '@mdi/js'
import Icon from '../../../components/Icon.jsx'

const numbers = (page, last) => {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  if (page <= 3) return [1, 2, 3, 4, '…', last]
  if (page >= last - 2) return [1, '…', last - 3, last - 2, last - 1, last]
  return [1, '…', page - 1, page, page + 1, '…', last]
}

export default function PromoPager({ page, lastPage, disabled, onPage }) {
  const arrow = (label, icon, target, off) => (
    <button type="button" className="secondary-button" aria-label={label} title={label} disabled={disabled || off} onClick={() => onPage(target)}><Icon path={icon} size={18} /></button>
  )
  return (
    <span className="pr-pager">
      {arrow('First page', mdiPageFirst, 1, page <= 1)}
      {arrow('Previous page', mdiChevronLeft, page - 1, page <= 1)}
      {numbers(page, lastPage).map((entry, index) => (entry === '…'
        ? <span key={`gap${index}`}>…</span>
        : entry === page
          ? <span key={entry} className="page-number" aria-current="page">{entry}</span>
          : <button key={entry} type="button" className="secondary-button" disabled={disabled} onClick={() => onPage(entry)}>{entry}</button>))}
      {arrow('Next page', mdiChevronRight, page + 1, page >= lastPage)}
      {arrow('Last page', mdiPageLast, lastPage, page >= lastPage)}
    </span>
  )
}
