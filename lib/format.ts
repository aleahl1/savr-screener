import { ColumnFormat } from './types'

export function formatValue(value: number | null | undefined, format: ColumnFormat): string {
  if (value === null || value === undefined) return '—'

  switch (format) {
    case 'currency-b':
      if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}T`
      if (Math.abs(value) >= 1) return `$${value.toFixed(1)}B`
      return `$${(value * 1000).toFixed(0)}M`

    case 'currency-m':
      if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}B`
      return `$${value.toFixed(0)}M`

    case 'percent':
      return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`

    case 'ratio':
      return value.toFixed(2)

    case 'number':
      return value.toFixed(1)

    case 'large-number':
      if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
      if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`
      return value.toString()

    case 'mdr-mkr': {
      // Format as MSEK/MUSD (value in billions → display as millions with space separator)
      const millions = Math.abs(value) * 1000
      const sign = value < 0 ? '-' : ''
      if (millions >= 1) {
        const formatted = millions.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
        return `${sign}${formatted}`
      } else if (millions >= 0.1) {
        const formatted = millions.toFixed(1)
        return `${sign}${formatted}`
      }
      return '—'
    }

    case 'text':
      return String(value)

    default:
      return String(value)
  }
}

export function isPositive(value: number | null | undefined, format: ColumnFormat): boolean | null {
  if (value === null || value === undefined) return null
  if (format === 'percent' || format === 'currency-b' || format === 'currency-m') {
    return value > 0
  }
  return null
}

export function getValueColor(
  key: string,
  value: number | null | undefined
): 'positive' | 'negative' | 'neutral' {
  if (value === null || value === undefined) return 'neutral'
  const growthKeys = [
    'revenueGrowth1Y',
    'revenueGrowthTTM',
    'earningsGrowth1Y',
    'earningsGrowthTTM',
    'revenueGrowth5Y',
    'epsGrowth1Y',
    'epsGrowth5Y',
    'freeCashFlowGrowth1Y',
    'roe',
    'roa',
    'roic',
    'grossMargin',
    'operatingMargin',
    'netProfitMargin',
    'ebitdaMargin',
    'freeCashFlowTTM',
    'priceVs50MA',
    'priceVs200MA',
    'week52LowPct',
    'vinst',
    'utdelning',
    'dividendYield',
    'utdelningsandel',
  ]
  const negativeGoodKeys = ['debtToEquity', 'debtToEbitda', 'week52HighPct']

  if (growthKeys.includes(key)) return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral'
  if (negativeGoodKeys.includes(key))
    return value < 1 ? 'positive' : value > 3 ? 'negative' : 'neutral'
  return 'neutral'
}
