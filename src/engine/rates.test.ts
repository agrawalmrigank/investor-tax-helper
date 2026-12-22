import { expect, test } from 'vitest'
import { findRate } from './rates'

// Made-up rates for testing. 2 January 2026 is a Friday.
const rates = { '2026-01-02': 1.17, '2026-01-05': 1.18 }

test('finds the rate for a weekday', () => {
  expect(findRate(rates, '2026-01-05')).toBe(1.18)
})

test('uses Friday when the trade is on a Sunday', () => {
  expect(findRate(rates, '2026-01-04')).toBe(1.17)
})
