import noExpensesHead from '../assets/empty/NoExpensesHeadSmall.png'

// The master screens. Endpoints, field names and rules are the same as the mobile app's.
const LETTERS_AND_DIGITS = /^(?=.*[A-Za-z])[A-Za-z0-9]+$/
const alphanumeric = (value) => value.replace(/[^A-Za-z0-9]/g, '')
const digits = (value) => value.replace(/\D/g, '')

const codeField = (name, what) => ({
  name,
  label: `${what} Code`,
  required: true,
  clean: alphanumeric,
  check: (value) => (LETTERS_AND_DIGITS.test(value) ? '' : `${what} code must contain at least one letter and only letters/numbers are allowed`),
})
const nameField = (name, label) => ({ name, label, required: true })
const column = (key, label) => ({ key, label: label ?? key })

// "code + name" screens differ only in their names.
const coded = ({ title, what, listKey, entity, prefix, plural = `${entity}s` }) => ({
  title,
  what,
  listKey,
  list: `/api/get${plural}`,
  byId: `/api/get${entity}ById`,
  add: `/api/add${entity}`,
  update: `/api/update${entity}`,
  fields: [codeField(`${prefix}Code`, what), nameField(`${prefix}Name`, `${what} Name`)],
  columns: [column(`${prefix}Code`, `${what} Code`), column(`${prefix}Name`, `${what} Name`)],
})

const category = coded({ title: 'Category', what: 'Category', listKey: 'categories', entity: 'Category', prefix: 'category', plural: 'Categories' })
const subCategory = coded({ title: 'SubCategory', what: 'Subcategory', listKey: 'subCategories', entity: 'SubCategory', prefix: 'subCategory', plural: 'SubCategories' })
const categoryOptions = { list: category.list, listKey: 'categories', label: 'categoryName' }
const team = coded({ title: 'Teams', what: 'Team', listKey: 'teams', entity: 'Team', prefix: 'team' })

// 01021990 -> 01-02-1990 while typing.
const dateText = (value) => {
  const typed = digits(value).slice(0, 8)
  return [typed.slice(0, 2), typed.slice(2, 4), typed.slice(4)].filter(Boolean).join('-')
}
const isDate = (value) => {
  const [, day, month, year] = value.match(/^(\d{2})-(\d{2})-(\d{4})$/)?.map(Number) || []
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCDate() === day && date.getUTCMonth() === month - 1
}
// businessTypes: 1 and 2 are the ones that record dates; 2 is restaurant.
const dateField = (name, label) => ({
  name,
  label,
  businessTypes: [1, 2],
  placeholder: 'DD-MM-YYYY',
  clean: dateText,
  check: (value) => (isDate(value) ? '' : 'Enter a valid date as DD-MM-YYYY'),
  toPayload: (value) => value || null,
})

const CUSTOMER_TYPES = [['1', 'Regular'], ['2', 'VIP']]

const customer = {
  title: 'Customer',
  what: 'Customer',
  listKey: 'customers',
  list: '/api/getCustomers',
  byId: '/api/getCustomerById',
  add: '/api/addCustomer',
  update: '/api/updateCustomer',
  listParams: { customerType: null },
  filter: { name: 'customerType', label: 'All types', choices: CUSTOMER_TYPES },
  // Not on the app's form, so an edit sends back what is already saved.
  keep: ['creditLimit', 'creditDays', 'outstandingAmount'],
  fields: [
    {
      name: 'mobile',
      label: 'Mobile Number',
      required: true,
      clean: (value) => digits(value).slice(0, 10),
      check: (value) => (/^[6-9]\d{9}$/.test(value) ? '' : 'Mobile number must be 10 digits and start with 6, 7, 8, or 9.'),
    },
    nameField('customerName', 'Customer Name'),
    { name: 'city', label: 'City' },
    {
      name: 'gst',
      label: 'GST No',
      clean: (value) => alphanumeric(value).toUpperCase().slice(0, 15),
      check: (value) => (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value) ? '' : 'Enter a valid 15 character GST number'),
    },
    { name: 'discount', label: 'Discount %', required: true, initial: '0', clean: (value) => digits(value).slice(0, 2), toPayload: Number },
    { name: 'customerType', label: 'Customer Type', required: true, initial: '1', choices: CUSTOMER_TYPES, toPayload: Number },
    dateField('birthday', 'Birthday'),
    dateField('anniversary', 'Anniversary'),
    { name: 'address', label: 'Address' },
    // Never shown; listed so the saved value is sent back (the server needs the key).
    { name: 'preferredTable', label: 'Preferred Table', businessTypes: [], choices: [['1', 'T1'], ['2', 'T2']] },
  ],
  columns: [
    column('customerName', 'Customer Name'),
    column('mobile', 'Mobile'),
    { key: 'customerType', label: 'Type', show: (value) => CUSTOMER_TYPES.find(([id]) => id === String(value))?.[1] ?? '—' },
    column('discount', 'Discount %'),
  ],
}

export const MASTERS = {
  customer,
  roles: {
    title: 'Roles',
    what: 'Role',
    listKey: 'roles',
    list: '/api/getRoles',
    byId: '/api/getRoleById',
    add: '/api/addRole',
    update: '/api/updateRole',
    fields: [nameField('roleTitle', 'Role Title')],
    columns: [column('roleTitle', 'Role Title')],
  },
  category: { ...category, printer: true },
  subcategory: {
    ...subCategory,
    // The server rejects the list request unless this key is sent, even when empty.
    listParams: { categoryId: null },
    filter: { name: 'categoryId', label: 'All categories', options: categoryOptions },
    fields: [{ name: 'categoryId', label: 'Category', required: true, options: categoryOptions }, ...subCategory.fields],
    columns: [column('categoryName', 'Category Name'), ...subCategory.columns],
  },
  units: coded({ title: 'Units', what: 'Unit', listKey: 'unitTypes', entity: 'UnitType', prefix: 'unitType' }),
  brand: coded({ title: 'Brand', what: 'Brand', listKey: 'brands', entity: 'Brand', prefix: 'brand' }),
  colour: coded({ title: 'Colour', what: 'Colour', listKey: 'colours', entity: 'Colour', prefix: 'colour' }),
  size: coded({ title: 'Size', what: 'Size', listKey: 'sizes', entity: 'Size', prefix: 'size' }),
  teams: team,
  'tax-gst': {
    title: 'Tax/GST',
    what: 'Tax',
    listKey: 'taxes',
    list: '/api/getTaxes',
    byId: '/api/getTaxById',
    add: '/api/addTax',
    update: '/api/updateTax',
    fields: [
      { name: 'taxCode', label: 'Tax Code', required: true, clean: digits },
      nameField('taxName', 'Tax Name'),
      {
        name: 'taxPercent',
        label: 'GST %',
        required: true,
        clean: (value) => digits(value).slice(0, 3),
        check: (value) => (Number(value) <= 100 ? '' : 'Enter a GST percentage from 0 to 100. Each percentage must be unique.'),
        toPayload: Number,
      },
    ],
    columns: [column('taxCode', 'Tax Code'), column('taxName', 'Tax Name'), column('taxPercent', 'GST%')],
  },
  'payment-modes': {
    title: 'Payment Modes',
    what: 'Payment Mode',
    listKey: 'paymentModes',
    list: '/api/getPaymentModes',
    byId: '/api/getPaymentModeById',
    add: '/api/addPaymentMode',
    update: '/api/updatePaymentMode',
    fields: [
      nameField('paymentMode', 'Payment Type'),
      { name: 'allowChange', label: 'Allow Change', required: true, choices: [['1', 'Yes'], ['0', 'No']], toPayload: Number },
    ],
    columns: [column('paymentMode', 'Payment Type'), { key: 'allowChange', label: 'Allow Change', show: (value) => (Number(value) === 1 ? 'Yes' : 'No') }],
  },
  'expenses-heads': {
    title: 'Expenses Heads',
    what: 'Expenses Head',
    listKey: 'expenseHeads',
    list: '/api/getExpenseHeads',
    byId: '/api/getExpenseHeadById',
    add: '/api/addExpenseHead',
    update: '/api/updateExpenseHead',
    fields: [nameField('expenseHead', 'Expenses Head')],
    columns: [column('expenseHead', 'Expenses Head')],
  },
  'sales-man': {
    title: 'Sales Man',
    what: 'Sales Man',
    listKey: 'salesMans',
    list: '/api/getSalesMans',
    byId: '/api/getSalesManById',
    listParams: { teamId: null },
    filter: { name: 'teamId', label: 'All teams' },
    add: '/api/addSalesMan',
    update: '/api/updateSalesMan',
    fields: [
      codeField('smCode', 'Sales Man'),
      nameField('smName', 'Sales Man Name'),
      { name: 'teamId', label: 'Team', options: { list: team.list, listKey: 'teams', label: 'teamName' } },
      { name: 'commissionPercent', label: 'Commission %', clean: (value) => value.replace(/[^0-9.]/g, '') },
    ],
    columns: [column('smCode', 'SM Code'), column('smName', 'SM Name'), column('teamName', 'Team'), column('commissionPercent', 'Commission %')],
  },
}

// Wording and picture for an empty list, as in the app.
const PLURALS = { 'customer': 'Customers', 'roles': 'Roles', 'category': 'Categories', 'subcategory': 'SubCategories', 'units': 'Units', 'brand': 'Brands', 'colour': 'Colours', 'size': 'Sizes', 'teams': 'Teams', 'tax-gst': 'Taxes', 'payment-modes': 'Payment Modes', 'expenses-heads': 'Expenses Heads', 'sales-man': 'Salespeople' }
for (const [slug, plural] of Object.entries(PLURALS)) MASTERS[slug].plural = plural
MASTERS['expenses-heads'].emptyImage = noExpensesHead

// The API reports failures as a string, a list or a { field: message } object.
export const errorText = (failure, fallback = 'Something went wrong. Please try again.') => {
  const detail = failure?.response?.data?.errors || failure?.response?.data?.message || failure?.errors || failure?.message
  const text = typeof detail === 'object' && detail ? Object.values(detail).flat().join(', ') : detail
  return text || fallback
}
