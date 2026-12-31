// Prints kitchen tickets through the browser's print dialog, one page per KOT.
const STYLE = `
  body { margin: 0; font-family: monospace; font-size: 13px; }
  section { width: 72mm; margin: 0 auto; padding: 4mm 0; break-after: page; }
  h1, h2 { margin: 0; text-align: center; font-size: 15px; }
  p { margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; }
  td, th { padding: 4px 0; border-top: 1px dashed #000; text-align: left; vertical-align: top; }
  td:last-child, th:last-child { width: 36px; text-align: right; }
  small { display: block; white-space: pre-line; }
`

export default function printKot(restaurantName, title, kots) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  document.body.append(frame)
  const page = frame.contentDocument
  page.title = `KOT ${title}`
  const add = (parent, tag, text) => {
    const element = page.createElement(tag)
    if (text != null) element.textContent = text
    parent.append(element)
    return element
  }
  add(page.head, 'style', STYLE)

  for (const kot of kots) {
    const ticket = add(page.body, 'section')
    add(ticket, 'h1', restaurantName || 'KITCHEN ORDER TICKET')
    add(ticket, 'h2', `KOT #${kot.kotNo} · ${title}`)
    add(ticket, 'p', [new Date(kot.createdAt).toLocaleString('en-IN'), kot.waiter].filter(Boolean).join(' · '))
    if (kot.note) add(ticket, 'p', `Note: ${kot.note}`)
    const table = add(ticket, 'table')
    const head = add(table, 'tr')
    add(head, 'th', 'Item')
    add(head, 'th', 'Qty')
    for (const item of kot.items.filter((line) => line.status !== 'cancelled')) {
      const row = add(table, 'tr')
      const name = add(row, 'td', item.name)
      if (item.note) add(name, 'small', item.note)
      add(row, 'td', item.qty)
    }
  }

  frame.contentWindow.addEventListener('afterprint', () => frame.remove())
  frame.contentWindow.print()
}
