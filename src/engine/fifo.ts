import Decimal from 'decimal.js'

export type Trade = {
  type: 'buy' | 'sell'
  shares: Decimal.Value
  priceEur: Decimal.Value
}

export function calculateGain(trades: Trade[]): Decimal {
  const lots: { shares: Decimal; priceEur: Decimal.Value }[] = []
  let gain = new Decimal(0)

  for (const trade of trades) {
    if (trade.type === 'buy') {
      lots.push({ shares: new Decimal(trade.shares), priceEur: trade.priceEur })
      continue
    }

    let left = new Decimal(trade.shares)
    while (left.greaterThan(0)) {
      const oldest = lots[0]
      if (!oldest) throw new Error('Sold more shares than were bought')

      const used = Decimal.min(left, oldest.shares)
      const profitPerShare = new Decimal(trade.priceEur).minus(oldest.priceEur)

      gain = gain.plus(profitPerShare.times(used))
      left = left.minus(used)
      oldest.shares = oldest.shares.minus(used)
      if (oldest.shares.isZero()) lots.shift()
    }
  }

  return gain
}
