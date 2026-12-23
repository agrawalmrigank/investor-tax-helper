import Decimal from 'decimal.js'
import { toNzd } from './currency'
import type { NzTrade } from './threshold'

// The price of one share when the tax year began.
export type SharePrice = { price: number; currency: string }

export type FairDividend = { openingValue: number; income: number }

// The Fair Dividend Rate from the law: 5% a year.
const RATE = 0.05

// Counts the shares you held at the end of a day.
export function sharesOn(day: string, trades: NzTrade[]): Record<string, Decimal> {
  const held: Record<string, Decimal> = {}
  for (const trade of trades) {
    if (trade.date > day) continue
    const before = held[trade.symbol] ?? new Decimal(0)
    held[trade.symbol] =
      trade.type === 'buy' ? before.plus(trade.shares) : before.minus(trade.shares)
  }
  return held
}

// Taxable income is 5% of what your shares were worth when the year began.
// Shares bought and sold inside the same year need an extra rule, added next.
export function fairDividend(
  taxYear: number,
  trades: NzTrade[],
  prices: Record<string, SharePrice>,
): FairDividend {
  // Inland Revenue accepts the closing price from the day before the year began.
  const dayBefore = taxYear - 1 + '-03-31'
  let openingValue = new Decimal(0)

  for (const [symbol, shares] of Object.entries(sharesOn(dayBefore, trades))) {
    if (shares.isZero()) continue
    const share = prices[symbol]
    if (share === undefined) throw new Error('Missing the 31 March price for ' + symbol)
    const value = shares.times(share.price)
    openingValue = openingValue.plus(toNzd(value, share.currency, dayBefore))
  }

  return {
    openingValue: openingValue.toDecimalPlaces(2).toNumber(),
    income: openingValue.times(RATE).toDecimalPlaces(2).toNumber(),
  }
}
