import { expect, test } from 'vitest'
import type { BrokerCash, BrokerTrade } from '../../importers/ibkr'
import { newZealandYear } from './year'

const buy = (date: string, price: number, currency = 'USD'): BrokerTrade => ({
  symbol: 'AAPL',
  currency,
  date,
  type: 'buy',
  shares: 100,
  price,
  fee: 10,
})
const paid = (kind: BrokerCash['kind'], amount: number): BrokerCash => ({
  kind,
  symbol: 'AAPL',
  country: 'US',
  currency: 'USD',
  date: '2025-08-15',
  amount,
})
const usd = (price: number) => ({ AAPL: { price, currency: 'USD' } })
const nzd = (price: number) => ({ AAPL: { price, currency: 'NZD' } })

test('under the limit, only the dividend is taxed', () => {
  const cash = [paid('dividend', 100), paid('tax', 15)]
  const result = newZealandYear(2026, [buy('2025-04-15', 100)], cash, 60000, {}, {})
  expect(result.fifApplies).toBe(false)
  expect(result.shareIncome).toBe(168.86)
  expect(result.tax).toBe(50.66)
  expect(result.foreignTaxUsed).toBe(25.33)
  expect(result.leftToPay).toBe(25.33)
})

test('over the limit, the lower FIF method is taxed', () => {
  const cash = [paid('dividend', 100), paid('tax', 15)]
  const trades = [buy('2024-05-01', 400)]
  const result = newZealandYear(2026, trades, cash, 60000, usd(420), usd(430))
  expect(result.fif?.fairDividendRate).toBe(3650.9)
  expect(result.fif?.method).toBe('Comparative Value')
  expect(result.shareIncome).toBe(1224.86)
  expect(result.leftToPay).toBe(342.13)
})

test('the broker fee counts as part of the cost', () => {
  // 100 x 499.95 is 49,995. The fee of 10 takes it over 50,000.
  const trades = [buy('2024-05-01', 499.95, 'NZD')]
  const result = newZealandYear(2026, trades, [], 60000, nzd(500), nzd(500))
  expect(result.highestCost).toBe(50005)
  expect(result.fifApplies).toBe(true)
})

test('foreign dividend tax does not reduce the tax on interest', () => {
  const cash = [paid('interest', 100), paid('tax', 15)]
  const result = newZealandYear(2026, [], cash, 60000, {}, {})
  expect(result.interest).toBe(168.86)
  expect(result.leftToPay).toBe(50.66)
})
