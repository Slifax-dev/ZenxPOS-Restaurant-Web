import { useState } from 'react'
import { menuIcon } from '../../utils/menu.js'
import { getTableTypes } from './api/restaurantApi.js'
import SetupPage from './components/SetupPage.jsx'
import TableTypeForm from './components/TableTypeForm.jsx'
import ViewModal from './components/ViewModal.jsx'
import useLoad from './hooks/useLoad.js'
import { seatsLabel } from './utils/tableRules.js'

const airText = (row) => (row.airConditioning ? 'AC' : 'Non-AC')
const COLUMNS = [
  { label: 'Type Name', text: (row) => row.tableType },
  { label: 'Seats', text: (row) => seatsLabel(row.seats) },
  { label: 'Air Conditioning', text: airText },
]

export default function TableTypesPage() {
  const { data, loading, error, reload } = useLoad(getTableTypes)
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [viewing, setViewing] = useState(null)

  return (
    <>
      <SetupPage title="Table Types" what="Type" subtitle="Kinds of tables and their seats" rows={data} loading={loading} error={error} onRetry={reload} searchBy={['tableType']} columns={COLUMNS}
        onAdd={() => setEditing({ record: null })} onView={setViewing} onEdit={(record) => setEditing({ record })} />
      {viewing && (
        <ViewModal title={viewing.tableType} icon={menuIcon('Table Types')} row={viewing}
          facts={[['Seats', seatsLabel(viewing.seats)], ['Air conditioning', airText(viewing)], ['Description', viewing.description]]}
          onClose={() => setViewing(null)} onEdit={() => { setEditing({ record: viewing }); setViewing(null) }} />
      )}
      {editing && <TableTypeForm record={editing.record} existing={data} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </>
  )
}
