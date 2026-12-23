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
    const isSale = get('category') === 'TRADING' && get('type') === 'SELL'
    const isDividend = get('category') === 'CASH' && get('type') === 'DIVIDEND'
    const isInterest = get('category') === 'CASH' && get('type') === 'INTEREST_PAYMENT'
    if (!isSale && !isDividend && !isInterest) continue

    const country = get('symbol').slice(0, 2)
    const shared = {
      symbol: get('symbol') || 'cash',
      country,
      currency: get('currency'),
      date: get('date'),
    }
    const amount = toNumber(get('amount'))
    if (isDividend) found.push({ ...shared, kind: 'dividend', amount })
    if (isInterest) found.push({ ...shared, kind: 'interest', amount })

    // The file has one tax number. For a foreign company's dividend, we count
    // the first 15% as foreign tax. Everything else is German tax.
    const tax = 0 - numberOrZero(get('tax'))
    const isForeign = isDividend && get('asset_class') === 'STOCK' && country !== 'DE'
    const foreign = isForeign ? Math.min(tax, Math.round(amount * 15) / 100) : 0
    const german = Math.round((tax - foreign) * 100) / 100
    if (foreign !== 0) found.push({ ...shared, kind: 'tax', amount: foreign })
    if (german !== 0) found.push({ ...shared, kind: 'germanTax', amount: german })
  }

  return found
}

// Trade Republic calls every ETF a FUND.
export function readTradeRepublicEtfs(csv: string): string[] {
  const funds = readRows(csv).filter((get) => get('asset_class') === 'FUND')
  return [...new Set(funds.map((get) => get('symbol')))]
}
