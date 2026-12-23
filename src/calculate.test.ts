import { expect, test } from 'vitest'
import { calculate, yearsNeeded } from './calculate'
import type { GermanSettings } from './countries/germany/tax'
import { demoEtfs, demoFiles } from './demo'
import { toCsv } from './download'
import type { BrokerTrade } from './importers/ibkr'

const single: GermanSettings = { filing: 'single', churchRate: 0 }
const noLosses = { shareLoss: 0, otherLoss: 0 }

function trade(type: 'buy' | 'sell', date: string): BrokerTrade {
  return { symbol: 'ETF', currency: 'EUR', date, type, shares: 10, price: 100, fee: 0 }
}

test('works out the demo files', () => {
  const { result, lines } = calculate(demoFiles, 2026, single, demoEtfs, noLosses)
  expect(result?.shareGains).toBe(2998)
  // 50 units x 1.771, with 30% tax-free
  expect(result?.etfYearlyAmount).toBe(61.99)
  expect(result?.germanTaxWithheld).toBe(543.32)
  expect(result?.leftToPay).toBeLessThan(0)
  expect(lines.map((item) => item.line)).toEqual([19, 23, 41])
})

test('asks for ETF prices before giving a result', () => {
  const answer = calculate(demoFiles, 2026, single, {}, noLosses)
  expect(answer.etfs).toEqual([{ symbol: 'tradeRepublic:IE00EXAMPLE1', years: [2025] }])
  expect(answer.result).toBeUndefined()
})

test('asks only for the years that matter', () => {
  // 2021 and 2022 had no yearly ETF tax.
  expect(yearsNeeded(2026, [trade('buy', '2021-05-03')])).toEqual([2023, 2024, 2025])
  // Sold and bought again, so only the newer units count.
  const again = [trade('buy', '2023-05-02'), trade('sell', '2024-05-02'), trade('buy', '2025-05-02')]
  expect(yearsNeeded(2026, again)).toEqual([2025])
  expect(yearsNeeded(2026, [trade('buy', '2026-05-04')])).toEqual([])
})

test('puts quotes around text with commas in a CSV', () => {
  expect(toCsv([['ETFs, after tax', 5], ['Total', 2]])).toBe('"ETFs, after tax",5\nTotal,2\n')
})
