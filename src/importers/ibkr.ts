import { applySplits, type TimedTrade } from './splits'

export type BrokerTrade = {
  symbol: string
  currency: string
  date: string
  type: 'buy' | 'sell'
  shares: number
  price: number
  fee: number
}

export type BrokerCash = {
  kind: 'dividend' | 'interest' | 'tax' | 'germanTax'
  symbol: string
  country: string
  currency: string
  date: string
  amount: number
}

// Splits one CSV line, keeping commas that are inside quotes.
export function splitLine(line: string): string[] {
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

export function toNumber(text: string): number {
  const value = Number(text.replaceAll(',', ''))
  if (text.trim() === '' || Number.isNaN(value)) {
    throw new Error('Expected a number but found "' + text + '"')
  }
  return value
}

// Finds the rows of one section. Each row looks up its cells by column name.
export function readSection(csv: string, section: string) {
  const rows: ((name: string) => string)[] = []
  let header: string[] = []

  for (const line of csv.split(/\r?\n/)) {
    const cells = splitLine(line)
    if (cells[0] !== section) continue
    if (cells[1] === 'Header') header = cells
    if (cells[1] !== 'Data') continue

    const columns = header
    rows.push((name) => {
      const index = columns.indexOf(name)
      if (index === -1) throw new Error('Missing column: ' + name)
      return cells[index] ?? ''
    })
  }

  return rows
}

export function readIbkr(csv: string): BrokerTrade[] {
  const found: TimedTrade[] = []

  for (const get of readSection(csv, 'Trades')) {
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

  applySplits(csv, found)

  // Oldest first, so the share matching works.
  found.sort((a, b) => a.time.localeCompare(b.time))
  return found.map((item) => item.trade)
}

function readCash(csv: string, section: string, kind: BrokerCash['kind']): BrokerCash[] {
  const found: BrokerCash[] = []

  for (const get of readSection(csv, section)) {
    // Total rows have no date.
    if (get('Date') === '' || get('Description').includes('Credit Interest')) continue

    // Descriptions start like "AAPL(US0378331005)". The first two letters
    // of the code in brackets are the company's country.
    const description = get('Description')
    const match = /^([^(]+)\(([A-Z]{2})[A-Z0-9]{10}\)/.exec(description)
    if (!match) throw new Error('Could not read this line: ' + description)

    const amount = toNumber(get('Amount'))
    found.push({
      kind,
      symbol: match[1].trim(),
      country: match[2],
      currency: get('Currency'),
      date: get('Date'),
      // IBKR shows tax as a minus. We store tax paid as a plus.
      amount: kind === 'tax' ? -amount : amount,
    })
  }

  return found
}

export function readIbkrCash(csv: string): BrokerCash[] {
  return [
    ...readCash(csv, 'Dividends', 'dividend'),
    ...readCash(csv, 'Withholding Tax', 'tax'),
  ]
}
