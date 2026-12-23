import Decimal from 'decimal.js'
import { toEur } from '../../engine/currency'
import { rateFor } from '../../engine/gains'
import type { Rates } from '../../engine/rates'
import type { Account } from '../../importers/accounts'
import { fundYear, type FundInfo } from './funds'
import { germanYear } from './year'

export type FormLine = {
  form: 'Anlage KAP' | 'Anlage KAP-INV'
  line: number
  label: string
  amount: number
}

// Line numbers from the 2025 forms. Check them again when the 2026 forms are out.
export const FORM_YEAR = 2025

const FUND_LINES = {
  share: { payouts: 4, yearly: 9, sales: 14, name: 'Share ETFs' },
  mixed: { payouts: 5, yearly: 10, sales: 17, name: 'Mixed funds' },
  other: { payouts: 8, yearly: 13, sales: 26, name: 'Other funds' },
}

const round = (value: Decimal.Value) => new Decimal(value).toDecimalPlaces(2).toNumber()

// The lines for a broker outside Germany, such as IBKR. A German broker, such as
// Trade Republic, sends a yearly tax certificate with its own numbers to copy.
export function foreignBrokerLines(
  year: number,
  account: Account,
  usdRates: Rates,
  funds: Record<string, FundInfo> = {},
): FormLine[] {
  // Dividends from German companies belong on other lines, so leave them out here.
  const cash = account.cash.filter((item) => item.country !== 'DE')
  const settings = { filing: 'single', churchRate: 0 } as const
  const income = germanYear(year, account.trades, cash, usdRates, settings, funds)

      const total = income.shareGains - income.shareLosses + income.dividends + income.interest
  const lines: FormLine[] = [
    { form: 'Anlage KAP', line: 19, label: 'Foreign investment income', amount: round(total) },
    { form: 'Anlage KAP', line: 20, label: 'Share gains in line 19', amount: income.shareGains },
    { form: 'Anlage KAP', line: 23, label: 'Share losses in line 19', amount: income.shareLosses },
    { form: 'Anlage KAP', line: 41, label: 'Foreign tax to count', amount: income.foreignTax },
  ]

  // ETFs go on their own form, before the tax-free part. The tax office takes that off.
  for (const kind of ['share', 'mixed', 'other'] as const) {
    let payouts = new Decimal(0)
    let yearly = new Decimal(0)
    let sales = new Decimal(0)
    for (const [symbol, fund] of Object.entries(funds)) {
      if (fund.kind !== kind) continue
      const trades = account.trades.filter((trade) => trade.symbol === symbol)
      const result = fundYear(year, trades, fund, usdRates)
      yearly = yearly.plus(result.yearlyAmount)
      sales = sales.plus(result.saleGain)
      for (const item of cash) {
        if (item.symbol !== symbol || item.kind !== 'dividend') continue
        if (!item.date.startsWith(year + '-')) continue
        payouts = payouts.plus(toEur(item.amount, rateFor(item.currency, item.date, usdRates)))
      }
    }

    const { name, ...numbers } = FUND_LINES[kind]
    const form = 'Anlage KAP-INV'
    lines.push(
      { form, line: numbers.payouts, label: name + ': payouts', amount: round(payouts) },
      { form, line: numbers.yearly, label: name + ': yearly amount', amount: round(yearly) },
      { form, line: numbers.sales, label: name + ': sales', amount: round(sales) },
    )
  }

  // Empty lines are left out.
  return lines.filter((item) => item.amount !== 0)
}
