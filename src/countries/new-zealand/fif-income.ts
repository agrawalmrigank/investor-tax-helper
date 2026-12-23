import Decimal from 'decimal.js'
import { comparativeValue } from './comparative-value'
import { fairDividend, type SharePrices } from './fair-dividend'
import { quickSaleIncome, type NzDividend } from './quick-sale'
import type { NzTrade } from './threshold'

export type FifIncome = {
  fairDividendRate: number
  comparativeValue: number
  method: 'Fair Dividend Rate' | 'Comparative Value'
  income: number
}

// Works out both methods and picks one. The same method has to be used for all
// your shares in a year, so we compare the totals and not each share.
export function fifIncome(
  taxYear: number,
  trades: NzTrade[],
  dividends: NzDividend[],
  startPrices: SharePrices,
  endPrices: SharePrices,
): FifIncome {
  const fair = new Decimal(fairDividend(taxYear, trades, startPrices).income)
    .plus(quickSaleIncome(taxYear, trades, dividends))
    .toNumber()
  const comparative = comparativeValue(taxYear, trades, dividends, startPrices, endPrices)

    const useComparative = comparative < fair
  return {
    fairDividendRate: fair,
    comparativeValue: comparative,
    method: useComparative ? 'Comparative Value' : 'Fair Dividend Rate',
    income: useComparative ? comparative : fair,
  }
}
