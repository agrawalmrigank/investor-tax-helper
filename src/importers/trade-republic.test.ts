import { expect, test } from 'vitest'
import { gainsBySymbol } from '../engine/gains'
import sample from './sample-trade-republic.csv?raw'
import {
  readTradeRepublic,
  readTradeRepublicCash,
  readTradeRepublicEtfs,
} from './trade-republic'

test('reads the trades and skips the coffee', () => {
  const trades = readTradeRepublic(sample)
  expect(trades.map((trade) => trade.type)).toEqual(['buy', 'buy', 'sell'])
  expect(trades[0].shares).toBe(2.5)
})

test('takes fees off the gain', () => {
  // Bought for 200 + 1, sold for 240 - 1.
  expect(gainsBySymbol(readTradeRepublic(sample), {}).DE000EXAMPL1).toBe(38)
})

test('reads dividends, tax and ETFs', () => {
  const cash = readTradeRepublicCash(sample)
  expect(cash.map((item) => [item.kind, item.amount])).toEqual([
    ['dividend', 8],
    ['germanTax', 2.11],
  ])
  expect(readTradeRepublicEtfs(sample)).toEqual(['IE00EXAMPLE1'])
})
