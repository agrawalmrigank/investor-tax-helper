import { expect, test } from 'vitest'
import { readIbkr } from '../importers/ibkr'
import sample from '../importers/sample-ibkr.csv?raw'
import { usdRates } from './ecb'
import { gainsBySymbol } from './gains'
import { findRate } from './rates'

test('has the real rate for 2 January 2024', () => {
  expect(findRate(usdRates, '2024-01-02')).toBe(1.0956)
})

test('uses the last rate before the Easter break', () => {
  expect(findRate(usdRates, '2024-04-01')).toBe(findRate(usdRates, '2024-03-28'))
})

test('works out the sample file with real rates', () => {
  expect(gainsBySymbol(readIbkr(sample), usdRates).SAP).toBe(90)
})
