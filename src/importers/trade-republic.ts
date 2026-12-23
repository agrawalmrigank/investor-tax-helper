import { splitLine, toNumber, type BrokerCash, type BrokerTrade } from './ibkr'

type Row = (name: string) => string

function readRows(csv: string): Row[] {
  const [first, ...lines] = csv.trim().split(/\r?\n/)
  const header = splitLine(first)

  return lines.map((line) => {
    const cells = splitLine(line)
    return (name) => {
      const index = header.indexOf(name)
      if (index === -1) throw new Error('Missing column: ' + name)
      return cells[index] ?? ''
    }
  })
}

// Trade Republic leaves a cell empty when there is no fee or tax.
function numberOrZero(text: string): number {
  return text === '' ? 0 : toNumber(text)
}

export function readTradeRepublic(csv: string): BrokerTrade[] {
  const found: { time: string; trade: BrokerTrade }[] = []

  for (const get of readRows(csv)) {
    // Splits and mergers change how many shares you own, so don't ignore them.
    if (get('category') === 'CORPORATE_ACTION') {
      throw new Error('Not supported yet: ' + get('type') + ' for ' + get('name'))
    }
    if (get('category') !== 'TRADING') continue
    if (get('asset_class') !== 'STOCK' && get('asset_class') !== 'FUND') {
      throw new Error('Not supported yet: ' + get('asset_class') + ' for ' + get('name'))
    }

    const shares = toNumber(get('shares'))
    const fee = numberOrZero(get('fee'))
    found.push({
      time: get('datetime'),
      trade: {
        symbol: get('symbol'),
        currency: get('currency'),
        date: get('date'),
        type: shares > 0 ? 'buy' : 'sell',
        shares: Math.abs(shares),
        price: toNumber(get('price')),
        fee: 0 - fee,
      },
    })
  }

  found.sort((a, b) => a.time.localeCompare(b.time))
  return found.map((item) => item.trade)
}

export function readTradeRepublicCash(csv: string): BrokerCash[] {
  const found: BrokerCash[] = []

  for (const get of readRows(csv)) {
    if (get('category') !== 'CASH' || get('type') !== 'DIVIDEND') continue

    const shared = {
      symbol: get('symbol'),
      country: get('symbol').slice(0, 2),
      currency: get('currency'),
      date: get('date'),
    }
    found.push({ ...shared, kind: 'dividend', amount: toNumber(get('amount')) })

    const tax = numberOrZero(get('tax'))
    if (tax !== 0) found.push({ ...shared, kind: 'tax', amount: 0 - tax })
  }

  return found
}

// Trade Republic calls every ETF a FUND.
export function readTradeRepublicEtfs(csv: string): string[] {
  const funds = readRows(csv).filter((get) => get('asset_class') === 'FUND')
  return [...new Set(funds.map((get) => get('symbol')))]
}
