import Decimal from 'decimal.js'

// One purchase or sale. The total is in New Zealand dollars.
export type NzTrade = {
  symbol: string
  date: string
  type: 'buy' | 'sell'
  shares: number
  total: number
}

export type CostCheck = { highestCost: number; fifApplies: boolean }

// A 2026 bill would raise this to 100,000 from 1 April 2026. It was not law yet
// when this was written.
const LIMIT = 50000

// Checks if the Foreign Investment Fund (FIF) rules apply in a tax year.
// Tax year 2026 runs from 1 April 2025 to 31 March 2026.
export function checkCost(taxYear: number, trades: NzTrade[]): CostCheck {
  const start = taxYear - 1 + '-04-01'
  const end = taxYear + '-03-31'
  const held: Record<string, { shares: Decimal; cost: Decimal }[]> = {}
  let cost = new Decimal(0)
  let highest = new Decimal(0)

  const inOrder = [...trades].sort((a, b) => a.date.localeCompare(b.date))
  for (const trade of inOrder) {
    if (trade.date > end) break
    // What you already held when the year began counts too.
    if (trade.date >= start) highest = Decimal.max(highest, cost)

    const lots = (held[trade.symbol] ??= [])
    if (trade.type === 'buy') {
      lots.push({ shares: new Decimal(trade.shares), cost: new Decimal(trade.total) })
      cost = cost.plus(trade.total)
    } else {
      // A sale takes away what the oldest shares cost, not what they sold for.
      let left = new Decimal(trade.shares)
      while (left.greaterThan(0)) {
        const oldest = lots[0]
        if (oldest === undefined) throw new Error('Sold more shares than were bought')
        const used = Decimal.min(left, oldest.shares)
        const usedCost = oldest.cost.times(used).dividedBy(oldest.shares)
        oldest.shares = oldest.shares.minus(used)
        oldest.cost = oldest.cost.minus(usedCost)
        cost = cost.minus(usedCost)
        left = left.minus(used)
        if (oldest.shares.isZero()) lots.shift()
      }
    }
    if (trade.date >= start) highest = Decimal.max(highest, cost)
  }
  // With no trades in the year, the highest cost is simply what you held.
  highest = Decimal.max(highest, cost)

  return {
    highestCost: highest.toDecimalPlaces(2).toNumber(),
        fifApplies: highest.greaterThan(LIMIT),
  }
}
