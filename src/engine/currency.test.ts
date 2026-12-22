import { expect, test } from 'vitest'
import { toEur } from './currency'
import { calculateGain } from './fifo'

test('converts dollars to euros', () => {
  expect(toEur(120, 1.2).toNumber()).toBe(100)
})

test('uses the rate on each trade date', () => {
  const gain = calculateGain([
    { type: 'buy', shares: 10, priceEur: toEur(100, 1.1) },
    { type: 'sell', shares: 10, priceEur: toEur(120, 1.2) },
  ])
  expect(gain.toFixed(2)).toBe('90.91')
})
