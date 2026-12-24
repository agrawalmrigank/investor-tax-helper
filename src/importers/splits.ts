import Decimal from 'decimal.js'
import { readSection, type BrokerTrade } from './ibkr'

// In a 10 for 1 split, each share becomes 10 shares and the price is divided
// by 10. What you paid in total stays the same.
type Split = { symbol: string; time: string; ratio: Decimal }

export type TimedTrade = { time: string; trade: BrokerTrade }

function readSplits(csv: string): Split[] {
  const found: Record<string, Split> = {}
  for (const get of readSection(csv, 'Corporate Actions')) {
    // Descriptions look like "NVDA(US67066G1040) Split 10 for 1 (NVDA, ...)".
    const match = /^([^(]+)\(\w+\) Split (\d+) for (\d+)/.exec(get('Description'))
    if (!match) continue
    const symbol = match[1].trim()
    const time = get('Date/Time')
    // One split can have two rows, so keep only one of them.
    found[symbol + time] = { symbol, time, ratio: new Decimal(match[2]).dividedBy(match[3]) }
  }
  return Object.values(found)
}

// Changes the trades from before a split, so all share counts mean the same.
export function applySplits(csv: string, trades: TimedTrade[]) {
  for (const split of readSplits(csv)) {
    for (const { time, trade } of trades) {
      if (trade.symbol !== split.symbol || time > split.time) continue
      trade.shares = new Decimal(trade.shares).times(split.ratio).toNumber()
      trade.price = new Decimal(trade.price).dividedBy(split.ratio).toNumber()
    }
  }
}
