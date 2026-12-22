import Decimal from 'decimal.js'

export type Trade = {
  type: 'buy' | 'sell'
  shares: number
  priceEur: Decimal.Value
}

export function calculateGain(trades: Trade[]): Decimal {
  const lots: { shares: number; priceEur: Decimal.Value }[] = []
  let gain = new Decimal(0)

  for (const trade of trades) {
    if (trade.type === 'buy') {
            lots.push({ shares: trade.shares, priceEur: trade.priceEur })
      continue
    }

    let left = trade.shares
    while (left > 0) {
      const oldest = lots[0]
      if (!oldest) throw new Error('Sold more shares than were bought')

      const used = Math.min(left, oldest.shares)
      const profitPerShare = new Decimal(trade.priceEur).minus(oldest.priceEur)

      gain = gain.plus(profitPerShare.times(used))
      left -= used
      oldest.shares -= used
      if (oldest.shares === 0) lots.shift()
    }
  }

  return gain
}