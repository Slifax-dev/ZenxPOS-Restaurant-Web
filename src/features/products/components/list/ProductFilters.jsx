import { mdiDownload, mdiMagnify, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import useOptions from '../../hooks/useOptions.js'

const GROUPS = [['categoryId', 'Category', 'category'], ['subCategoryId', 'Sub Category', 'subcategory'], ['brandId', 'Brand', 'brand'], ['colourId', 'Colour', 'colour'], ['sizeId', 'Size', 'size']]

export default function ProductFilters({ query, filter, onReset, canExport, onCsv, onPdf }) {
  const group = GROUPS.find(([key]) => key === query.groupBy)
  const options = useOptions(group?.[2] ?? null)
  const select = (label, value, patch, choices) => (
    <div className="input">
      <select aria-label={label} value={value} onChange={(event) => filter(patch(event.target.value))}>
        {choices.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </div>
  )

  return (
    <div className="master-filters">
      <div className="input master-search">
        <Icon path={mdiMagnify} />
        <input placeholder="Search name, code or barcode" aria-label="Search" maxLength={100} value={query.search} onChange={(event) => filter({ search: event.target.value })} />
      </div>
      {select('Product type', query.type, (type) => ({ type }), [['', 'All product types'], ['isCombo', 'Combo'], ['isRawMaterial', 'Raw Material']])}
      {select('Group by', query.groupBy, (groupBy) => ({ groupBy, groupId: '' }), [['', 'Group by'], ...GROUPS.map(([key, label]) => [key, label])])}
      {group && select(group[1], query.groupId, (groupId) => ({ groupId }), [['', `All ${group[1].toLowerCase()}`], ...options])}
      {select('Status', query.status, (status) => ({ status }), [['', 'All statuses'], ['1', 'Active'], ['0', 'In-Active']])}
      <button type="button" className="secondary-button" onClick={onReset} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
      <span className="master-export">
        <button type="button" className="secondary-button" disabled={!canExport} onClick={onCsv}><Icon path={mdiDownload} />CSV</button>
        <button type="button" className="secondary-button" disabled={!canExport} onClick={onPdf}><Icon path={mdiPrinterOutline} />PDF</button>
      </span>
    </div>
  )
}
