import Decimal from 'decimal.js'
import { toNzd } from './currency'
import type { NzTrade } from './threshold'

// The price of one share at the end of a day.
export type SharePrice = { price: number; currency: string }
export type SharePrices = Record<string, SharePrice>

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

// What all your shares were worth at the end of a day, in New Zealand dollars.
export function valueOn(day: string, trades: NzTrade[], prices: SharePrices): Decimal {
  let total = new Decimal(0)
  for (const [symbol, shares] of Object.entries(sharesOn(day, trades))) {
    if (shares.isZero()) continue
    const share = prices[symbol]
    if (share === undefined) throw new Error('Missing the ' + day + ' price for ' + symbol)
    total = total.plus(toNzd(shares.times(share.price), share.currency, day))
  }
  return total
}

// Taxable income is 5% of what your shares were worth when the year began.
// Shares bought and sold inside the same year are handled in quick-sale.ts.
export function fairDividend(
  taxYear: number,
  trades: NzTrade[],
  prices: SharePrices,
): FairDividend {
  // Inland Revenue accepts the closing price from the day before the year began.
  const openingValue = valueOn(taxYear - 1 + '-03-31', trades, prices)
  return {
    openingValue: openingValue.toDecimalPlaces(2).toNumber(),
    income: openingValue.times(RATE).toDecimalPlaces(2).toNumber(),
  }
}
