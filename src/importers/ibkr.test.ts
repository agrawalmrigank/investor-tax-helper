import { expect, test } from 'vitest'
import { gainsBySymbol } from '../engine/gains'
import { readIbkr } from './ibkr'
import sample from './sample-ibkr.csv?raw'

// Made-up rates for testing.
const rates = { '2026-01-05': 1.1, '2026-03-02': 1.2 }

test('reads the trades, oldest first', () => {
  const trades = readIbkr(sample)
  expect(trades.map((trade) => trade.symbol)).toEqual(['SAP', 'AAPL', 'SAP', 'AAPL'])
  expect(trades[1]).toEqual({
    symbol: 'AAPL',
    currency: 'USD',
    date: '2026-01-05',
    type: 'buy',
    shares: 10,
    price: 100,
    fee: 1,
  })
})

test('works out the gain for each share in euros, after fees', () => {
  expect(gainsBySymbol(readIbkr(sample), rates)).toEqual({ AAPL: 89, SAP: 90 })
})
