import { expect, test } from 'vitest'
import type { GermanSettings } from '../countries/germany/tax'
import { germanYear } from '../countries/germany/year'
import { combine, ibkrAccount, tradeRepublicAccount } from './accounts'

const single: GermanSettings = { filing: 'single', churchRate: 0 }

// Made-up files. IBKR has a 1000 loss, and Trade Republic has a 3000 gain.
const ibkr = `Trades,Header,DataDiscriminator,Asset Category,Currency,Symbol,Date/Time,Quantity,T. Price,Comm/Fee
Trades,Data,Order,Stocks,EUR,ABC,"2026-02-02, 10:00:00",10,300,0
Trades,Data,Order,Stocks,EUR,ABC,"2026-04-01, 10:00:00",-10,200,0`

const tradeRepublic = `"datetime","date","category","type","asset_class","name","symbol","shares","price","amount","fee","tax","currency"
"2026-02-03T10:00:00Z","2026-02-03","TRADING","BUY","STOCK","Shoes","DE000EXAMPL1","10","100","-1000","","","EUR"
"2026-05-04T10:00:00Z","2026-05-04","TRADING","SELL","STOCK","Shoes","DE000EXAMPL1","-10","400","4000","","-527.50","EUR"`

test('balances a loss at one broker with a gain at the other', () => {
  const all = combine({
    ibkr: ibkrAccount(ibkr),
    tradeRepublic: tradeRepublicAccount(tradeRepublic),
  })
  const result = germanYear(2026, all.trades, all.cash, {}, single)

  expect(result.shareGains).toBe(3000)
  expect(result.shareLosses).toBe(1000)
  // 3000 - 1000 - 1000 allowance = 1000 taxed
  expect(result.tax.total).toBe(263.75)
  expect(result.germanTaxWithheld).toBe(527.5)
  // Trade Republic took too much, so half comes back.
  expect(result.leftToPay).toBe(-263.75)
})

test('reads interest from both brokers, but not interest paid for borrowing', () => {
  const ibkrInterest = `Interest,Header,Currency,Date,Description,Amount
Interest,Data,EUR,2026-03-04,EUR Credit Interest for Feb-2026,12
Interest,Data,EUR,2026-03-04,EUR Debit Interest for Feb-2026,-3
Interest,Data,Total,,,9
Withholding Tax,Header,Currency,Date,Description,Amount,Code
Withholding Tax,Data,EUR,2026-03-04,Withholding @ 20% on Credit Interest for Feb-2026,-2.4,`
  const trInterest = `"datetime","date","category","type","asset_class","name","symbol","shares","price","amount","fee","tax","currency"
"2026-03-01T00:03:00Z","2026-03-01","CASH","INTEREST_PAYMENT","","Interest","","","","8","","-2.11","EUR"`
  const all = combine({
    ibkr: ibkrAccount(ibkrInterest),
    tradeRepublic: tradeRepublicAccount(trInterest),
  })
  const result = germanYear(2026, all.trades, all.cash, {}, single)
  expect(result.interest).toBe(20)
  expect(result.germanTaxWithheld).toBe(2.11)
})

test('splits the tax on a foreign dividend', () => {
  const csv = `"datetime","date","category","type","asset_class","name","symbol","shares","price","amount","fee","tax","currency"
"2026-03-01T00:03:00Z","2026-03-01","CASH","DIVIDEND","STOCK","Phones","US0000000001","10","","100","","-25.55","EUR"`
  const cash = tradeRepublicAccount(csv).cash
  expect(cash.map((item) => [item.kind, item.amount])).toEqual([
    ['dividend', 100],
    ['tax', 15],
    ['germanTax', 10.55],
  ])
})
