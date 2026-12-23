import Decimal from 'decimal.js'
import type { NzTrade } from './threshold'

// A dividend before foreign tax, in New Zealand dollars.
export type NzDividend = { symbol: string; date: string; amount: number }

// Shares bought and then sold inside the same tax year.
type QuickSale = { bought: string; sold: string; shares: Decimal }

const RATE = 0.05

// The Fair Dividend Rate only looks at 1 April, so it misses shares bought and
// sold inside the year. This works out the extra income for them.
export function quickSaleIncome(
  taxYear: number,
  trades: NzTrade[],
  dividends: NzDividend[],
): number {
  const start = taxYear - 1 + '-04-01'
  const end = taxYear + '-03-31'
  let peakTotal = new Decimal(0)
  let gainTotal = new Decimal(0)

  for (const symbol of new Set(trades.map((trade) => trade.symbol))) {
    const list = trades
      .filter((trade) => trade.symbol === symbol && trade.date <= end)
      .sort((a, b) => a.date.localeCompare(b.date))

    let held = new Decimal(0)
    for (const trade of list.filter((item) => item.date < start)) {
      held = trade.type === 'buy' ? held.plus(trade.shares) : held.minus(trade.shares)
    }
    const opening = held
    let peak = held
    let boughtShares = new Decimal(0)
    let boughtCost = new Decimal(0)
    let soldFor = new Decimal(0)
    const thisYear: { date: string; shares: Decimal }[] = []
    const quick: QuickSale[] = []
    // How many shares you held after each trade, to share out dividends.
    const history = [{ date: start, held }]

    for (const trade of list.filter((item) => item.date >= start)) {
      if (trade.type === 'buy') {
        held = held.plus(trade.shares)
        boughtShares = boughtShares.plus(trade.shares)
        boughtCost = boughtCost.plus(trade.total)
        thisYear.push({ date: trade.date, shares: new Decimal(trade.shares) })
      } else {
        held = held.minus(trade.shares)
        let left = new Decimal(trade.shares)
        // Here the law says the newest shares are sold first.
        while (left.greaterThan(0) && thisYear.length > 0) {
          const newest = thisYear[thisYear.length - 1]
          const used = Decimal.min(left, newest.shares)
          quick.push({ bought: newest.date, sold: trade.date, shares: used })
          soldFor = soldFor.plus(used.times(trade.total).dividedBy(trade.shares))
          newest.shares = newest.shares.minus(used)
          left = left.minus(used)
          if (newest.shares.isZero()) thisYear.pop()
        }
      }
      peak = Decimal.max(peak, held)
      history.push({ date: trade.date, held })
    }
    if (quick.length === 0) continue

    const averageCost = boughtCost.dividedBy(boughtShares)
    const extraShares = peak.minus(Decimal.max(opening, held))
    peakTotal = peakTotal.plus(extraShares.times(averageCost).times(RATE))

    const quickShares = quick.reduce((sum, item) => sum.plus(item.shares), new Decimal(0))
    gainTotal = gainTotal.plus(soldFor).minus(quickShares.times(averageCost))

    // Add the part of each dividend that came from the quickly sold shares.
    for (const dividend of dividends) {
      if (dividend.symbol !== symbol || dividend.date < start || dividend.date > end) continue
      const heldThen = history.filter((item) => item.date <= dividend.date).at(-1)?.held
      if (heldThen === undefined || heldThen.isZero()) continue
      const quickThen = quick
        .filter((item) => item.bought <= dividend.date && item.sold > dividend.date)
        .reduce((sum, item) => sum.plus(item.shares), new Decimal(0))
      gainTotal = gainTotal.plus(quickThen.times(dividend.amount).dividedBy(heldThen))
    }
  }

  // The law uses the smaller of the two totals, and never less than zero.
    const extra = Decimal.min(peakTotal, gainTotal)
  return Decimal.max(extra, 0).toDecimalPlaces(2).toNumber()
}
