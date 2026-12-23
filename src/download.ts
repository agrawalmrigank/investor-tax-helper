export type CsvRow = (string | number)[]

// Makes CSV text. Quotes go around any text with a comma or a quote in it.
export function toCsv(rows: CsvRow[]): string {
  const cell = (value: string | number) => {
    const text = String(value)
    return /[",\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
  }
  return rows.map((row) => row.map(cell).join(',')).join('\n') + '\n'
}

// Asks the browser to save the text as a file.
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
