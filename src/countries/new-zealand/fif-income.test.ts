import { expect, test } from 'vitest'
import { fifIncome } from './fif-income'
import type { NzTrade } from './threshold'

const nzd = (price: number) => ({ AAPL: { price, currency: 'NZD' } })
const bought: NzTrade = {
  symbol: 'AAPL',
  date: '2024-05-01',
  type: 'buy',
  shares: 100,
  total: 60000,
}
const dividends = [{ symbol: 'AAPL', date: '2025-08-15', amount: 500 }]

test('a small gain: Comparative Value is lower', () => {
  expect(fifIncome(2026, [bought], dividends, nzd(700), nzd(720))).toEqual({
    fairDividendRate: 3500,
    comparativeValue: 2500,
    method: 'Comparative Value',
    income: 2500,
  })
})

test('a big gain: Fair Dividend Rate is lower', () => {
  const result = fifIncome(2026, [bought], dividends, nzd(700), nzd(900))
  expect(result.comparativeValue).toBe(20500)
  expect(result.method).toBe('Fair Dividend Rate')
  expect(result.income).toBe(3500)
})

test('prices fell: income is zero, not a loss', () => {
  expect(fifIncome(2026, [bought], dividends, nzd(700), nzd(600)).income).toBe(0)
})

test('purchases and sales in the year are counted', () => {
  const trades: NzTrade[] = [
    bought,
    { ...bought, date: '2025-06-01', shares: 10, total: 7000 },
    { ...bought, date: '2025-09-01', type: 'sell', shares: 20, total: 15000 },
  ]
  // 90 x 720 + 15,000 + 500 - 70,000 - 7,000
  expect(fifIncome(2026, trades, dividends, nzd(700), nzd(720)).comparativeValue).toBe(3300)
})
