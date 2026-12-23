import Decimal from 'decimal.js'
import type { BrokerTrade } from '../importers/ibkr'
import { toEur } from './currency'
import { matchSales, type Trade } from './fifo'
import { findRate, type Rates } from './rates'

export type ShareSale = { symbol: string; date: string; gain: Decimal }

export function rateFor(currency: string, date: string, usdRates: Rates): number {
  if (currency === 'EUR') return 1
  if (currency === 'USD') return findRate(usdRates, date)
  throw new Error('Currency not supported yet: ' + currency)
}

export function shareSales(trades: BrokerTrade[], usdRates: Rates): ShareSale[] {
  const groups: Record<string, Trade[]> = {}

  for (const trade of trades) {
    const rate = rateFor(trade.currency, trade.date, usdRates)

    // Fees make a purchase cost more and a sale bring in less.
    const fee = toEur(trade.fee, rate).dividedBy(trade.shares)
    const price = toEur(trade.price, rate)
    const priceEur = trade.type === 'buy' ? price.plus(fee) : price.minus(fee)

    groups[trade.symbol] ??= []
    groups[trade.symbol].push({
      type: trade.type,
      shares: trade.shares,
      priceEur,
      date: trade.date,
    })
  }

  return Object.entries(groups).flatMap(([symbol, list]) =>
    matchSales(list).map((sale) => ({ symbol, ...sale })),
  )
}

export function gainsBySymbol(trades: BrokerTrade[], usdRates: Rates): Record<string, number> {
  const totals: Record<string, Decimal> = {}
  for (const sale of shareSales(trades, usdRates)) {
    totals[sale.symbol] = (totals[sale.symbol] ?? new Decimal(0)).plus(sale.gain)
  }
  return Object.fromEntries(
    Object.entries(totals).map(([symbol, gain]) => [symbol, gain.toDecimalPlaces(2).toNumber()]),
  )
}
