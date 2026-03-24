export type Market = 'OMXS' | 'Nasdaq 100'
export type MarketFilter = 'all' | 'OMXS' | 'Nasdaq 100'
export type SortDirection = 'asc' | 'desc'

export interface Stock {
  id: string
  name: string
  ticker: string
  market: Market
  sector: string
  // Default columns
  marketCap: number | null
  peRatio: number | null
  dividendYield: number | null
  revenueGrowth1Y: number | null
  revenueGrowthTTM: number | null
  earningsGrowth1Y: number | null
  earningsGrowthTTM: number | null
  revenueGrowth5Y: number | null
  roe: number | null
  debtToEquity: number | null
  freeCashFlowTTM: number | null
  pegRatio: number | null
  // Valuation
  priceToSales: number | null
  priceToBook: number | null
  priceToFreeCashFlow: number | null
  evEbitda: number | null
  evRevenue: number | null
  forwardPE: number | null
  // Profitability
  grossMargin: number | null
  operatingMargin: number | null
  netProfitMargin: number | null
  ebitdaMargin: number | null
  roa: number | null
  roic: number | null
  // Growth
  epsGrowth1Y: number | null
  epsGrowth5Y: number | null
  freeCashFlowGrowth1Y: number | null
  // Financial Health
  currentRatio: number | null
  quickRatio: number | null
  interestCoverage: number | null
  debtToEbitda: number | null
  cashToDebt: number | null
  // Momentum / Price
  week52HighPct: number | null
  week52LowPct: number | null
  priceVs50MA: number | null
  priceVs200MA: number | null
  beta: number | null
  relativeVolume: number | null
  // Size / Other
  employees: number | null
  sharesOutstanding: number | null
  floatPct: number | null
  insiderOwnership: number | null
  institutionalOwnership: number | null
  // SAVR computed fields (optional — derived from above)
  utdelning?: number | null
  utdelningsandel?: number | null
  omsattning?: number | null
  vinst?: number | null
  enterpriseValue?: number | null
  antalAgare?: number | null
  soliditet?: number | null
}

export type ColumnCategory =
  | 'identity'
  | 'valuation'
  | 'profitability'
  | 'growth'
  | 'financial-health'
  | 'momentum'
  | 'size'

export type ColumnFormat =
  | 'text'
  | 'currency-b'
  | 'percent'
  | 'ratio'
  | 'number'
  | 'large-number'
  | 'currency-m'
  | 'mdr-mkr'

export interface ColumnDef {
  key: keyof Stock
  label: string
  shortLabel?: string
  category: ColumnCategory
  isDefault: boolean
  format: ColumnFormat
  align: 'left' | 'right'
  filterMin?: number
  filterMax?: number
  filterStep?: number
}

export interface FilterRange {
  min: number | null
  max: number | null
}

export interface Strategy {
  id: string
  name: string
  description?: string
  comment?: string
  createdAt: string
  filters: Record<string, FilterRange>
  market: MarketFilter
  activeColumns: string[]
  criteria?: Array<{ key: string; min: number | null; max: number | null }>
  notificationEnabled: boolean
  isPreset?: boolean
}
