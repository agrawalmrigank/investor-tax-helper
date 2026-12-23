import { expect, test } from 'vitest'
import { toNzd } from './currency'

test('1,000 US dollars in April 2025 is about 1,697 New Zealand dollars', () => {
  expect(toNzd(1000, 'USD', '2025-04-15').toFixed(2)).toBe('1697.22')
})

test('every day in a month uses the same rate', () => {
  const first = toNzd(1000, 'USD', '2025-04-01').toNumber()
  expect(toNzd(1000, 'USD', '2025-04-30').toNumber()).toBe(first)
})

test('New Zealand dollars stay the same', () => {
  expect(toNzd(500, 'NZD', '2025-04-15').toNumber()).toBe(500)
})

test('a month with no rate shows an error', () => {
  expect(() => toNzd(1000, 'USD', '2019-01-10')).toThrow('No Inland Revenue rate for 2019-01')
})
