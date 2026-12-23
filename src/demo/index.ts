import type { EtfAnswers, Files } from '../calculate'
import ibkr from './ibkr.csv?raw'
import tradeRepublic from './trade-republic.csv?raw'

export const demoFiles: Files = { ibkr, tradeRepublic }

// Made-up prices for the made-up ETF.
export const demoEtfs: EtfAnswers = {
  'tradeRepublic:IE00EXAMPLE1': {
    kind: 'share',
    years: { 2025: { start: '100', end: '110', paidOut: '0' } },
  },
}
