import { valueOn, type SharePrices } from './fair-dividend'
import type { NzDividend } from './quick-sale'
import type { NzTrade } from './threshold'

// Taxable income is what you really made in the year:
// value at the end + sales + dividends - value at the start - purchases.
export function comparativeValue(
  taxYear: number,
  trades: NzTrade[],
  dividends: NzDividend[],
  startPrices: SharePrices,
  endPrices: SharePrices,
): number {
  const start = taxYear - 1 + '-04-01'
  const end = taxYear + '-03-31'
  const inYear = (item: { date: string }) => item.date >= start && item.date <= end

  let income = valueOn(end, trades, endPrices).minus(
    valueOn(taxYear - 1 + '-03-31', trades, startPrices),
  )
  for (const trade of trades.filter(inYear)) {
    income = trade.type === 'sell' ? income.plus(trade.total) : income.minus(trade.total)
  }
  for (const dividend of dividends.filter(inYear)) income = income.plus(dividend.amount)

  // A person can't claim a loss here, so the lowest answer is zero.
  return Math.max(income.toDecimalPlaces(2).toNumber(), 0)
}
