import { expect, test } from 'vitest'
import { fairDividend } from './fair-dividend'
import type { NzTrade } from './threshold'

const buy = (date: string, shares: number): NzTrade => ({
  symbol: 'AAPL',
  date,
  type: 'buy',
  shares,
  total: 60000,
})

test('shares worth 70,000 when the year began give 3,500 of income', () => {
  const prices = { AAPL: { price: 700, currency: 'NZD' } }
  expect(fairDividend(2026, [buy('2024-05-01', 100)], prices)).toEqual({
    openingValue: 70000,
    income: 3500,
  })
})

test('a US dollar price uses the March rate', () => {
  const prices = { AAPL: { price: 200, currency: 'USD' } }
  expect(fairDividend(2026, [buy('2024-05-01', 10)], prices).openingValue).toBe(3477.05)
})

test('shares bought during the year do not count', () => {
  expect(fairDividend(2026, [buy('2025-05-01', 100)], {}).income).toBe(0)
})

test('a missing price shows an error', () => {
  expect(() => fairDividend(2026, [buy('2024-05-01', 100)], {})).toThrow(
    'Missing the 2025-03-31 price for AAPL',
  )
})
