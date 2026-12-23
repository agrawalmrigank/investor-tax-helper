import { expect, test } from 'vitest'
import { germanTax } from './tax'

test('charges flat tax and solidarity surcharge above the allowance', () => {
  expect(germanTax(2000, { filing: 'single', churchRate: 0 })).toEqual({
    allowanceUsed: 1000,
    taxable: 1000,
    foreignTaxUsed: 0,
    flatTax: 250,
    solidarity: 13.75,
    churchTax: 0,
    total: 263.75,
  })
})

test('adds church tax at 9%', () => {
  const tax = germanTax(2000, { filing: 'single', churchRate: 0.09 })
  expect(tax.flatTax).toBe(244.5)
  expect(tax.solidarity).toBe(13.44)
  expect(tax.churchTax).toBe(22)
  expect(tax.total).toBe(279.94)
})

test('doubles the allowance for couples filing together', () => {
  expect(germanTax(2000, { filing: 'joint', churchRate: 0 }).total).toBe(0)
})

test('charges nothing on a small gain or a loss', () => {
  expect(germanTax(179, { filing: 'single', churchRate: 0 }).total).toBe(0)
  expect(germanTax(-500, { filing: 'single', churchRate: 0 }).total).toBe(0)
})
