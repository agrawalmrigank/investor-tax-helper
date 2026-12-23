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

test('handles parts of a share', () => {
  const gain = calculateGain([
    { type: 'buy', shares: 0.1, priceEur: 100 },
    { type: 'buy', shares: 0.7, priceEur: 100 },
    { type: 'sell', shares: 0.8, priceEur: 110 },
  ])
  expect(gain.toNumber()).toBe(8)
})
