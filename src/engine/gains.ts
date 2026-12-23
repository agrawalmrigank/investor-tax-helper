import type { BrokerTrade } from '../importers/ibkr'
import { toEur } from './currency'
import { calculateGain, type Trade } from './fifo'
import { findRate, type Rates } from './rates'

export function gainsBySymbol(trades: BrokerTrade[], usdRates: Rates): Record<string, number> {
  const groups: Record<string, Trade[]> = {}

  for (const trade of trades) {
    if (trade.currency !== 'EUR' && trade.currency !== 'USD') {
      throw new Error('Currency not supported yet: ' + trade.currency)
    }
    const rate = trade.currency === 'EUR' ? 1 : findRate(usdRates, trade.date)

    // Fees make a purchase cost more and a sale bring in less.
    const fee = toEur(trade.fee, rate).dividedBy(trade.shares)
    const price = toEur(trade.price, rate)
    const priceEur = trade.type === 'buy' ? price.plus(fee) : price.minus(fee)

    groups[trade.symbol] ??= []
    groups[trade.symbol].push({ type: trade.type, shares: trade.shares, priceEur })
  }

  return Object.fromEntries(
    Object.entries(groups).map(([symbol, list]) => [
      symbol,
      calculateGain(list).toDecimalPlaces(2).toNumber(),
    ]),
  )
}
