// Prints the customer's receipt through the browser's print dialog.
const STYLE = `
  body { margin: 0; font-family: monospace; font-size: 12px; }
  section { width: 72mm; margin: 0 auto; padding: 4mm 0; }
  h1 { margin: 0; text-align: center; font-size: 15px; }
  p { margin: 3px 0; text-align: center; }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; }
  td { padding: 2px 0; vertical-align: top; }
  td:not(:first-child) { text-align: right; white-space: nowrap; padding-left: 6px; }
  .lines { border-top: 1px dashed #000; border-bottom: 1px dashed #000; }
  .total td { font-weight: bold; font-size: 14px; }
`
const rupees = (value) => Number(value).toFixed(2)

// bill = { title, number, date, items: [{name, qty, amount}], summary: [[label, value]], total, payments: [[label, value]] }
export default function printBill(businessName, bill) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  document.body.append(frame)
  const page = frame.contentDocument
  page.title = `Bill ${bill.number}`
  const add = (parent, tag, text) => {
    const element = page.createElement(tag)
    if (text != null) element.textContent = text
    parent.append(element)
    return element
  }
  const table = (parent, rows, className = '') => {
    const element = add(parent, 'table')
    element.className = className
    for (const cells of rows) {
      const row = add(element, 'tr')
      for (const cell of cells) add(row, 'td', cell)
    }
    return element
  }
  add(page.head, 'style', STYLE)

  const receipt = add(page.body, 'section')
  add(receipt, 'h1', businessName || 'Receipt')
  add(receipt, 'p', `Bill ${bill.number} · ${bill.title}`)
  add(receipt, 'p', new Date(bill.date).toLocaleString('en-IN'))
  table(receipt, bill.items.map((item) => [item.name, `x${item.qty}`, rupees(item.amount)]), 'lines')
  table(receipt, bill.summary.map(([label, value]) => [label, rupees(value)]))
  table(receipt, [['TOTAL', rupees(bill.total)]], 'total')
  table(receipt, bill.payments.map(([label, value]) => [label, rupees(value)]))
  add(receipt, 'p', 'Thank you! Visit again.')

  frame.contentWindow.addEventListener('afterprint', () => frame.remove())
  frame.contentWindow.print()
}
