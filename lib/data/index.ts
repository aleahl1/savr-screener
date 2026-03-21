import { omxsStocks } from './omxs-data'
import { nasdaqStocks } from './nasdaq-data'
import { Stock } from '@/lib/types'

function enrich(s: Stock): Stock {
  const omsattning =
    s.marketCap && s.priceToSales && s.priceToSales > 0
      ? parseFloat((s.marketCap / s.priceToSales).toFixed(2))
      : null
  const vinst =
    s.marketCap && s.peRatio && s.peRatio > 0
      ? parseFloat((s.marketCap / s.peRatio).toFixed(2))
      : null
  const enterpriseValue =
    omsattning && s.evRevenue && s.evRevenue > 0
      ? parseFloat((omsattning * s.evRevenue).toFixed(2))
      : s.marketCap
      ? parseFloat((s.marketCap * 1.2).toFixed(2))
      : null
  const utdelning =
    s.marketCap && s.dividendYield && s.dividendYield > 0
      ? parseFloat(((s.marketCap * s.dividendYield) / 100).toFixed(2))
      : null
  const utdelningsandel =
    s.dividendYield && s.peRatio && s.peRatio > 0
      ? parseFloat(Math.min(s.dividendYield * s.peRatio, 150).toFixed(1))
      : null
  const soliditet =
    s.debtToEquity !== null && s.debtToEquity !== undefined
      ? parseFloat(
          Math.max(0, Math.min(100, (1 / (1 + s.debtToEquity)) * 100)).toFixed(1)
        )
      : null
  return {
    ...s,
    omsattning,
    vinst,
    enterpriseValue,
    utdelning,
    utdelningsandel,
    antalAgare: s.antalAgare ?? null,
    soliditet,
  }
}

export { omxsStocks, nasdaqStocks }
export const allStocks = [...omxsStocks, ...nasdaqStocks]
export const enrichedOmxsStocks = omxsStocks.map(enrich)
export const enrichedNasdaqStocks = nasdaqStocks.map(enrich)
export const enrichedStocks = [...enrichedOmxsStocks, ...enrichedNasdaqStocks]
