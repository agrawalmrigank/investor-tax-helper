export type BrokerTrade = {
  symbol: string
  currency: string
  date: string
  type: 'buy' | 'sell'
  shares: number
  price: number
  fee: number
}

// Splits one CSV line, keeping commas that are inside quotes.
function splitLine(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false

  for (const char of line) {
    if (char === '"') quoted = !quoted
    else if (char === ',' && !quoted) {
      cells.push(cell)
      cell = ''
    } else cell += char
  }

  return [...cells, cell]
}

function toNumber(text: string): number {
  const value = Number(text.replaceAll(',', ''))
  if (text.trim() === '' || Number.isNaN(value)) {
    throw new Error('Expected a number but found "' + text + '"')
  }
  return value
}

export function readIbkr(csv: string): BrokerTrade[] {
  const found: { time: string; trade: BrokerTrade }[] = []
  let header: string[] = []

  for (const line of csv.split(/\r?\n/)) {
    const cells = splitLine(line)
    if (cells[0] !== 'Trades') continue
    if (cells[1] === 'Header') header = cells

    const get = (name: string) => {
      const index = header.indexOf(name)
      if (index === -1) throw new Error('Missing column: ' + name)
      return cells[index] ?? ''
    }

    if (cells[1] !== 'Data') continue
    if (get('DataDiscriminator') !== 'Order') continue
    if (get('Asset Category') !== 'Stocks') continue

    const quantity = toNumber(get('Quantity'))
    const time = get('Date/Time')
    found.push({
      time,
      trade: {
        symbol: get('Symbol'),
        currency: get('Currency'),
        date: time.slice(0, 10),
        type: quantity > 0 ? 'buy' : 'sell',
        shares: Math.abs(quantity),
        price: toNumber(get('T. Price')),
        fee: -toNumber(get('Comm/Fee')),
      },
    })
  }

  // Oldest first, so the share matching works.
  found.sort((a, b) => a.time.localeCompare(b.time))
  return found.map((item) => item.trade)
}
