import { expect, test } from 'vitest'
import { demoNz, demoNzPrices } from '../../demo'
import { calculateNewZealand } from './calculate'

test('works out the demo file', () => {
  const { result } = calculateNewZealand(demoNz, 2026, 60000, demoNzPrices)
  expect(result?.fifApplies).toBe(true)
  expect(result?.fif?.method).toBe('Fair Dividend Rate')
  // 5% of 200 x 190 USD, plus 166.28 for the quick sale of LYNX
  expect(result?.shareIncome).toBe(3469.48)
  expect(result?.leftToPay).toBe(939.53)
})

test('asks for the prices it needs before giving a result', () => {
  const answer = calculateNewZealand(demoNz, 2026, 60000, {})
  // LYNX was bought and sold inside the year, so it needs no price.
  expect(answer.questions).toEqual([
    { symbol: 'ORCA', currency: 'USD', start: true, end: true },
  ])
  expect(answer.result).toBeUndefined()
})

test('under the limit, it asks for no prices', () => {
  const small = demoNz.replace('ORCA,"2024-06-10, 10:30:00",200', 'ORCA,"2024-06-10, 10:30:00",20')
  const answer = calculateNewZealand(small, 2026, 60000, {})
  expect(answer.questions).toEqual([])
  expect(answer.result?.fifApplies).toBe(false)
})

test('trades after the tax year are left out', () => {
  // Inland Revenue has no rate for this month yet, so counting it would fail.
  const later = demoNz.replace('2025-09-15, 11:00:00",-20', '2030-01-15, 11:00:00",-20')
  const { questions } = calculateNewZealand(later, 2026, 60000, {})
  expect(questions.map((item) => item.symbol)).toEqual(['ORCA', 'LYNX'])
})
