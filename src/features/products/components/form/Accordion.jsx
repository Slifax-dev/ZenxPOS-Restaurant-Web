import { mdiCheck, mdiChevronDown, mdiChevronUp } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'

const PILLS = { done: 'Completed', pending: 'Pending', error: 'Fix errors', optional: 'Optional' }

export default function Accordion({ step, index, subtitle, open, onToggle, next, onNext, children }) {
  return (
    <section className={`panel product-accordion ${step.status} ${open ? 'open' : ''}`} id={`product-${step.key}`}>
      <button type="button" className="product-accordion-head" onClick={onToggle} aria-expanded={open}>
        <span className="product-badge">{step.status === 'done' ? <Icon path={mdiCheck} size={16} /> : index}</span>
        <span className="product-accordion-title"><b>{step.title}</b><small>{subtitle}</small></span>
        <span className={`product-pill ${step.status}`}>{PILLS[step.status]}</span>
        <Icon path={open ? mdiChevronUp : mdiChevronDown} />
      </button>
      {/* Hidden rather than removed, so half typed rows stay when a section is closed. */}
      <div className="product-accordion-body" hidden={!open}>
        {children}
        {next && <button type="button" className="product-link product-next" onClick={onNext}>Continue to {next} →</button>}
      </div>
    </section>
  )
}
