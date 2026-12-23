import { expect, test } from 'vitest'
import { investmentTax, taxOn } from './tax'

test('a salary of 60,000 is taxed in three steps', () => {
  // 15,600 at 10.5%, then 37,900 at 17.5%, then 6,500 at 30%
  expect(taxOn(60000).toNumber()).toBe(10220.5)
})

test('foreign tax comes off the New Zealand tax', () => {
  expect(investmentTax(2500, 60000, 75)).toEqual({ tax: 750, foreignTaxUsed: 75, leftToPay: 675 })
})

test('foreign tax can bring the tax to zero but not below', () => {
  expect(investmentTax(100, 60000, 75)).toEqual({ tax: 30, foreignTaxUsed: 30, leftToPay: 0 })
})

test('income that crosses a step uses both rates', () => {
  // 1,000 at 30% and 1,000 at 33%
  expect(investmentTax(2000, 77100, 0).tax).toBe(630)
})
