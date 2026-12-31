import { mdiCheck } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'

export default function Stepper({ steps, current, onStep, allOpen, onToggleAll }) {
  return (
    <div className="product-stepper">
      <ol>
        {steps.map((step, index) => (
          <li key={step.key} className={`${step.status} ${current === step.key ? 'current' : ''}`}>
            <button type="button" onClick={() => onStep(step.key)}>
              <span>{step.status === 'done' && current !== step.key ? <Icon path={mdiCheck} size={14} /> : step.status === 'error' ? '!' : index + 1}</span>
              {step.title}
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="product-link" onClick={onToggleAll}>{allOpen ? 'Collapse all' : 'Expand all'}</button>
    </div>
  )
}
