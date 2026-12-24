import { readSection } from './ibkr'

// IBKR lists ETFs together with shares. This section says which is which.
export function readIbkrEtfs(csv: string): string[] {
  const symbols: string[] = []
  for (const get of readSection(csv, 'Financial Instrument Information')) {
    if (get('Asset Category') !== 'Stocks' || get('Type') !== 'ETF') continue
    // One ETF can have several symbols, separated by commas.
    symbols.push(...get('Symbol').split(',').map((symbol) => symbol.trim()))
  }
  // The same ETF can be in several files.
  return [...new Set(symbols)]
}
