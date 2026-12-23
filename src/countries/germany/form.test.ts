import { expect, test } from 'vitest'
import type { Account } from '../../importers/accounts'
import type { BrokerCash, BrokerTrade } from '../../importers/ibkr'
import { foreignBrokerLines } from './form'
import type { FundInfo } from './funds'

function trade(symbol: string, type: 'buy' | 'sell', date: string, price: number): BrokerTrade {
  return { symbol, currency: 'EUR', date, type, shares: 100, price, fee: 0 }
}

function cash(kind: BrokerCash['kind'], symbol: string, country: string, amount: number): BrokerCash {
  return { kind, symbol, country, currency: 'EUR', date: '2026-05-04', amount }
}

test('fills in the lines for shares, dividends and interest', () => {
  const account: Account = {
    trades: [
      trade('UP', 'buy', '2026-02-02', 100),
      trade('UP', 'sell', '2026-06-01', 130),
      trade('DOWN', 'buy', '2026-02-02', 50),
      trade('DOWN', 'sell', '2026-06-01', 40),
    ],
    cash: [
      cash('dividend', 'UP', 'US', 100),
      cash('tax', 'UP', 'US', 15),
      cash('interest', 'cash', '', 50),
    ],
    etfs: [],
  }
  const lines = foreignBrokerLines(2026, account, {})
  // 3000 gain - 1000 loss + 100 dividend + 50 interest
  expect(lines.map((item) => [item.line, item.amount])).toEqual([
    [19, 2150],
    [20, 3000],
    [23, 1000],
    [41, 15],
  ])
})

test('puts ETFs on their own form, before the tax-free part', () => {
  const world: FundInfo = {
    kind: 'share',
    years: { 2025: { start: 100, end: 110, paidOut: 0 } },
  }
  const account: Account = {
    trades: [trade('ETF', 'buy', '2025-01-10', 100), trade('ETF', 'sell', '2026-06-01', 130)],
    cash: [cash('dividend', 'ETF', 'IE', 40)],
    etfs: ['ETF'],
  }
  const lines = foreignBrokerLines(2026, account, {}, { ETF: world })
  expect(lines.map((item) => [item.form, item.line, item.amount])).toEqual([
    ['Anlage KAP-INV', 4, 40],
    ['Anlage KAP-INV', 9, 177.1],
    ['Anlage KAP-INV', 14, 2822.9],
  ])
})
