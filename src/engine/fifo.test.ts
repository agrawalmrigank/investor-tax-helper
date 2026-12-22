import { expect, test } from 'vitest'
import { calculateGain } from './fifo'

test('sells the oldest shares first', () => {
  const gain = calculateGain([
    { type: 'buy', shares: 10, priceEur: 100 },
    { type: 'buy', shares: 10, priceEur: 120 },
    { type: 'sell', shares: 15, priceEur: 150 },
  ])
  expect(gain.toNumber()).toBe(650)
})