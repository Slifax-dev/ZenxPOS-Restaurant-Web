// rows is a list of lists; the first one holds the headings.

// A leading = + - @ would be run as a formula by spreadsheet apps.
const csvCell = (value) => {
  const text = String(value ?? '')
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
}

export const downloadCsv = (title, rows) => {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

// Opens the print dialog, where "Save as PDF" makes the file.
export const printTable = (title, rows) => {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  document.body.append(frame)

  const page = frame.contentDocument
  page.title = title
  const style = page.createElement('style')
  style.textContent = 'body{font-family:sans-serif}h1{font-size:18px;color:#F26B21}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left;font-size:12px}th{background:#FFF4ED}'
  page.head.append(style)

  const heading = page.createElement('h1')
  heading.textContent = `ZenxPOS – ${title}`
  const table = page.createElement('table')
  rows.forEach((row, index) => {
    const line = table.insertRow()
    row.forEach((value) => {
      const cell = page.createElement(index ? 'td' : 'th')
      cell.textContent = value ?? ''
      line.append(cell)
    })
  })
  page.body.append(heading, table)

  frame.contentWindow.addEventListener('afterprint', () => frame.remove())
  frame.contentWindow.print()
}
