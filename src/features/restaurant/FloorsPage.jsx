import { useState } from 'react'
import { menuIcon } from '../../utils/menu.js'
import { getFloors } from './api/restaurantApi.js'
import FloorForm from './components/FloorForm.jsx'
import SetupPage from './components/SetupPage.jsx'
import ViewModal from './components/ViewModal.jsx'
import useLoad from './hooks/useLoad.js'
import { FLOOR_TYPES, floorTypeLabel } from './utils/tableRules.js'

const airText = (row) => (row.isAc ? 'AC' : 'Non-AC')
const COLUMNS = [
  { label: 'Floor Name', text: (row) => row.floorName },
  { label: 'Short Code', text: (row) => row.floorCode },
  { label: 'Floor Type', text: (row) => floorTypeLabel(row.type) },
  { label: 'AC / Non-AC', text: airText },
]

export default function FloorsPage() {
  const { data, loading, error, reload } = useLoad(getFloors)
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [viewing, setViewing] = useState(null)

  return (
    <>
      <SetupPage title="Floors" what="Floor" subtitle="Dining areas of your restaurant" rows={data} loading={loading} error={error} onRetry={reload} searchBy={['floorName', 'floorCode']}
        filters={[{ name: 'type', label: 'All types', choices: FLOOR_TYPES }]} columns={COLUMNS}
        onAdd={() => setEditing({ record: null })} onView={setViewing} onEdit={(record) => setEditing({ record })} />
      {viewing && (
        <ViewModal title={viewing.floorName} icon={menuIcon('Floors')} row={viewing}
          facts={[['Short code', viewing.floorCode], ['Floor type', floorTypeLabel(viewing.type)], ['AC / Non-AC', airText(viewing)]]}
          onClose={() => setViewing(null)} onEdit={() => { setEditing({ record: viewing }); setViewing(null) }} />
      )}
      {editing && <FloorForm record={editing.record} existing={data} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </>
  )
}
