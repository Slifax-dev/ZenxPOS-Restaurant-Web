import { useState } from 'react'
import { menuIcon } from '../../utils/menu.js'
import { getTables } from './api/restaurantApi.js'
import SetupPage from './components/SetupPage.jsx'
import TableForm from './components/TableForm.jsx'
import ViewModal from './components/ViewModal.jsx'
import useLoad from './hooks/useLoad.js'
import { seatsLabel, sortTables } from './utils/tableRules.js'

const seatsOf = (table) => Number(table.capacity) || 0

export default function TablesPage() {
  const { data, loading, error, reload } = useLoad(getTables)
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [viewing, setViewing] = useState(null)
  const { floors = [], tableTypes = [], tables = [] } = data || {}

  const columns = [
    { label: 'Table Name', text: (row) => row.tableName },
    { label: 'Floor', text: (row) => row.floorName },
    { label: 'Table Type', text: (row) => row.tableType },
    { label: 'Seats', text: (row) => seatsLabel(seatsOf(row)) },
  ]

  return (
    <>
      <SetupPage title="Tables" what="Table" subtitle="Tables on each floor" rows={data && sortTables(tables, floors)} loading={loading} error={error} onRetry={reload} searchBy={['tableName']}
        filters={[
          { name: 'floorId', label: 'All floors', choices: floors.map((floor) => [String(floor.id), floor.floorName]) },
          { name: 'tableTypeId', label: 'All table types', choices: tableTypes.map((type) => [String(type.id), type.tableType]) },
        ]}
        columns={columns}
        summary={(found) => seatsLabel(found.reduce((sum, table) => sum + seatsOf(table), 0))}
        onAdd={() => setEditing({ record: null })} onView={setViewing} onEdit={(record) => setEditing({ record })} />
      {viewing && (
        <ViewModal title={viewing.tableName} icon={menuIcon('Tables')} row={viewing}
          facts={[['Floor', viewing.floorName], ['Table type', viewing.tableType], ['Seats', seatsLabel(seatsOf(viewing))], ['AC / Non-AC', viewing.acNonAc === 1 ? 'AC' : 'Non-AC']]}
          onClose={() => setViewing(null)} onEdit={() => { setEditing({ record: viewing }); setViewing(null) }} />
      )}
      {editing && <TableForm record={editing.record} floors={floors} tableTypes={tableTypes} tables={tables} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </>
  )
}
