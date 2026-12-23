import { expect, test } from 'vitest'
import { checkCost, type NzTrade } from './threshold'

const buy = (date: string, total: number): NzTrade => ({
  symbol: 'AAPL',
  date,
  type: 'buy',
  shares: 100,
  total,
})
const sell = (date: string, total: number): NzTrade => ({ ...buy(date, total), type: 'sell' })

test('shares bought for 40,000 are under the limit', () => {
  expect(checkCost(2026, [buy('2025-05-01', 40000)]).fifApplies).toBe(false)
})

test('exactly 50,000 is still under the limit', () => {
  expect(checkCost(2026, [buy('2025-05-01', 50000)]).fifApplies).toBe(false)
})

test('one day above the limit is enough', () => {
  const trades = [
    buy('2024-05-01', 30000),
    buy('2025-06-01', 30000),
    sell('2025-06-02', 45000),
  ]
  expect(checkCost(2026, trades)).toEqual({ highestCost: 60000, fifApplies: true })
})

test('selling before the year starts brings the cost down', () => {
  const trades = [buy('2024-05-01', 60000), sell('2025-03-31', 90000)]
  expect(checkCost(2026, trades)).toEqual({ highestCost: 0, fifApplies: false })
})
