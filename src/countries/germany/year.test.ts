import { expect, test } from 'vitest'
import { readIbkr, readIbkrCash, type BrokerCash, type BrokerTrade } from '../../importers/ibkr'
import sample from '../../importers/sample-ibkr.csv?raw'
import type { GermanSettings } from './tax'
import { germanYear } from './year'

// Made-up rates for testing.
const rates = { '2026-01-05': 1.1, '2026-02-12': 1.2, '2026-03-02': 1.2 }
const single: GermanSettings = { filing: 'single', churchRate: 0 }

function trade(type: 'buy' | 'sell', date: string, price: number, symbol = 'ABC'): BrokerTrade {
  return { symbol, currency: 'EUR', date, type, shares: 10, price, fee: 0 }
}

function cash(kind: 'dividend' | 'tax', amount: number): BrokerCash {
  return { kind, symbol: 'XYZ', country: 'US', currency: 'EUR', date: '2026-05-04', amount }
}

test('works out the sample file for 2026', () => {
  const result = germanYear(2026, readIbkr(sample), readIbkrCash(sample), rates, single)
  expect(result.shareGains).toBe(179)
  expect(result.dividends).toBe(30)
  expect(result.germanTaxWithheld).toBe(5.27)
  expect(result.tax.total).toBe(0)
})

test('counts only sales in the tax year', () => {
  const trades = [
    trade('buy', '2024-03-01', 100),
    trade('buy', '2024-03-01', 100),
    trade('sell', '2025-06-02', 150),
    trade('sell', '2026-06-01', 200),
  ]
  expect(germanYear(2025, trades, [], {}, single).shareGains).toBe(500)
  expect(germanYear(2026, trades, [], {}, single).shareGains).toBe(1000)
})

test('takes off foreign tax, up to 15% of the dividend', () => {
  const at15 = germanYear(2026, [], [cash('dividend', 2000), cash('tax', 300)], {}, single)
  const at30 = germanYear(2026, [], [cash('dividend', 2000), cash('tax', 600)], {}, single)
  expect(at15.tax.foreignTaxUsed).toBe(250)
  expect(at15.tax.total).toBe(0)
  expect(at30.tax.foreignTaxUsed).toBe(250)

  const large = germanYear(2026, [], [cash('dividend', 5000), cash('tax', 1500)], {}, single)
  expect(large.tax.foreignTaxUsed).toBe(750)
  expect(large.tax.flatTax).toBe(250)
  expect(large.tax.total).toBe(263.75)
})

test('does not take share losses off dividends', () => {
  const trades = [trade('buy', '2026-02-02', 200), trade('sell', '2026-06-01', 100)]
  const result = germanYear(2026, trades, [cash('dividend', 2000)], {}, single)
  expect(result.shareLossToCarry).toBe(1000)
  expect(result.tax.taxable).toBe(1000)
  expect(result.tax.total).toBe(263.75)
})

test('uses share losses from earlier years on share gains', () => {
  const trades = [trade('buy', '2026-02-02', 100), trade('sell', '2026-06-01', 400)]
  const result = germanYear(2026, trades, [], {}, single, {}, { shareLoss: 1500 })
  expect(result.shareLossToCarry).toBe(0)
  expect(result.tax.taxable).toBe(500)
})
