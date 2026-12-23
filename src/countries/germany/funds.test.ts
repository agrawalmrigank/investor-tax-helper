import { expect, test } from 'vitest'
import type { BrokerCash, BrokerTrade } from '../../importers/ibkr'
import { readIbkrEtfs } from '../../importers/ibkr-funds'
import { yearlyAmountPerUnit, type FundInfo } from './funds'
import type { GermanSettings } from './tax'
import { germanYear } from './year'

const single: GermanSettings = { filing: 'single', churchRate: 0 }

// Made-up prices. The ETF went from 100 to 110 euros in 2025.
const world: FundInfo = {
  kind: 'share',
  years: { 2025: { start: 100, end: 110, paidOut: 0 } },
}

function trade(type: 'buy' | 'sell', date: string, price: number, symbol = 'ETF'): BrokerTrade {
  return { symbol, currency: 'EUR', date, type, shares: 100, price, fee: 0 }
}

test('finds the ETFs in an IBKR file', () => {
  const csv = [
    'Financial Instrument Information,Header,Asset Category,Symbol,Description,Type',
    'Financial Instrument Information,Data,Stocks,AAPL,APPLE INC,COMMON',
    'Financial Instrument Information,Data,Stocks,"VWCE, VWCEd",VANGUARD FTSE ALL-WORLD,ETF',
  ].join('\n')
  expect(readIbkrEtfs(csv)).toEqual(['VWCE', 'VWCEd'])
})

test('works out the yearly amount for one unit', () => {
  // 100 x 2.53% x 70%
  expect(yearlyAmountPerUnit(2025, '2024-06-03', world).toNumber()).toBe(1.771)
  // Bought in March, so 10 of 12 months count.
  expect(yearlyAmountPerUnit(2025, '2025-03-10', world).toFixed(4)).toBe('1.4758')
})

test('limits the yearly amount to what the ETF earned', () => {
  const small: FundInfo = { kind: 'share', years: { 2025: { start: 100, end: 101, paidOut: 0 } } }
  const fell: FundInfo = { kind: 'share', years: { 2025: { start: 100, end: 90, paidOut: 0 } } }
  const paid: FundInfo = { kind: 'share', years: { 2025: { start: 100, end: 110, paidOut: 1 } } }
  expect(yearlyAmountPerUnit(2025, '2024-06-03', small).toNumber()).toBe(1)
  expect(yearlyAmountPerUnit(2025, '2024-06-03', fell).toNumber()).toBe(0)
  expect(yearlyAmountPerUnit(2025, '2024-06-03', paid).toNumber()).toBe(0.771)
})

test('taxes the yearly amount in the next year, even without a sale', () => {
  const trades = [trade('buy', '2025-01-10', 100)]
  const result = germanYear(2026, trades, [], {}, single, { ETF: world })
  // 100 units x 1.771, with 30% tax-free
  expect(result.etfYearlyAmount).toBe(123.97)
  expect(result.etfSales).toBe(0)
})

test('takes the yearly amount off the gain when selling', () => {
  const trades = [trade('buy', '2025-01-10', 100), trade('sell', '2026-06-01', 130)]
  const result = germanYear(2026, trades, [], {}, single, { ETF: world })
  // (3000 - 177.10) x 70%
  expect(result.etfSales).toBe(1976.03)
  // The two amounts add up to 70% of the full 3000 gain.
  expect(result.etfSales + result.etfYearlyAmount).toBeCloseTo(2100, 2)
})

test('uses ETF losses on dividends, and carries over the rest', () => {
  const trades = [trade('buy', '2026-02-02', 100), trade('sell', '2026-06-01', 80)]
  const dividend: BrokerCash = {
    kind: 'dividend',
    symbol: 'XYZ',
    country: 'US',
    currency: 'EUR',
    date: '2026-05-04',
    amount: 500,
  }
  const result = germanYear(2026, trades, [dividend], {}, single, { ETF: world })
  // A 2000 loss counts as 1400. The dividend uses up 500 of it.
  expect(result.etfSales).toBe(-1400)
  expect(result.otherLossToCarry).toBe(900)
  expect(result.tax.total).toBe(0)
})
