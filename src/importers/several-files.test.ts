import { expect, test } from 'vitest'
import { ibkrAccount } from './accounts'

const statement = (period: string) => `Statement,Header,Field Name,Field Value
Statement,Data,Period,"${period}"
`
const HEADER =
  'Trades,Header,DataDiscriminator,Asset Category,Currency,Symbol,Date/Time,Quantity,T. Price,Comm/Fee\n'

const file2024 =
  statement('January 1, 2024 - December 31, 2024') +
  HEADER +
  `Trades,Data,Order,Stocks,USD,NVDA,"2024-01-04, 13:58:00",8,400,-1
Corporate Actions,Header,Asset Category,Currency,Report Date,Date/Time,Description,Quantity
Corporate Actions,Data,Stocks,USD,2024-06-10,"2024-06-07, 20:25:00","NVDA(US67066G1040) Split 10 for 1 (NVDA, NVIDIA CORP, US67066G1040)",72
`
const file2025 =
  statement('January 1, 2025 - December 31, 2025') +
  HEADER +
  'Trades,Data,Order,Stocks,USD,NVDA,"2025-09-23, 15:18:00",-60,50,-1\n'

test('after a 10 for 1 split, 8 shares become 80', () => {
  const [bought] = ibkrAccount(file2024).trades
  expect(bought.shares).toBe(80)
  expect(bought.price).toBe(40)
})

test('a sale in one file finds the purchase in another', () => {
  // The order of the files doesn't matter.
  const { trades } = ibkrAccount(file2025 + '\n' + file2024)
  expect(trades.map((item) => [item.type, item.shares])).toEqual([
    ['buy', 80],
    ['sell', 60],
  ])
})

test('two files for the same days show an error', () => {
  expect(() => ibkrAccount(file2024 + '\n' + file2024)).toThrow('cover the same days')
})
