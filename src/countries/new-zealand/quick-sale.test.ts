import { expect, test } from 'vitest'
import { quickSaleIncome } from './quick-sale'
import type { NzTrade } from './threshold'

const trade = (
  type: NzTrade['type'],
  date: string,
  shares: number,
  total: number,
): NzTrade => ({ symbol: 'A', type, date, shares, total })

const before = trade('buy', '2024-05-01', 10000, 150000)

test('matches the example in the Inland Revenue guide', () => {
  const trades = [
    before,
    trade('buy', '2025-10-01', 5000, 110000),
    trade('sell', '2025-12-01', 4000, 100000),
    trade('buy', '2025-12-23', 2000, 44000),
  ]
  expect(quickSaleIncome(2026, trades, [])).toBe(2200)
})

test('no extra income if you only buy', () => {
  expect(quickSaleIncome(2026, [trade('buy', '2025-05-01', 100, 5000)], [])).toBe(0)
})

test('no extra income if the quick sale lost money', () => {
  const trades = [trade('buy', '2025-05-01', 100, 5000), trade('sell', '2025-06-01', 100, 4000)]
  expect(quickSaleIncome(2026, trades, [])).toBe(0)
})

test('a dividend on quickly sold shares counts as gain', () => {
  const trades = [trade('buy', '2025-05-01', 100, 5000), trade('sell', '2025-07-01', 100, 5000)]
  const dividends = [{ symbol: 'A', date: '2025-06-01', amount: 80 }]
  expect(quickSaleIncome(2026, trades, dividends)).toBe(80)
})
