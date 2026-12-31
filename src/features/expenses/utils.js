// Small rules of Expenses Entry.
export const TYPES = { 1: 'In', 2: 'Out' }

export const statusName = (row) => (Number(row.status) === 1 ? 'Active' : 'Cancelled')

// Menu permissions such as "Expenses Entry" cover these actions, as on the server.
export const canExpense = (user, action) => (user?.permissions || []).some((group) =>
  (group.subFeatures || []).some((grant) =>
    Number(grant[action]) === 1 && String(grant.subFeature ?? group.feature).toLowerCase().includes('expense')))

export const nextDay = (date) => new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10)
