'use client'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { Strategy } from '@/lib/types'
import { DEFAULT_COLUMNS } from '@/lib/columns'

export const LOWER_RISK_STRATEGY: Strategy = {
  id: 'lower-risk-builtin',
  name: 'Lower Risk',
  description:
    'Stable companies with consistent positive growth, low debt, positive free cash flow, and attractive valuation (PEG < 1).',
  createdAt: '2024-01-15T09:00:00.000Z',
  filters: {
    revenueGrowth5Y: { min: 5, max: null },
    revenueGrowthTTM: { min: 5, max: null },
    earningsGrowthTTM: { min: 5, max: null },
    roe: { min: 15, max: null },
    debtToEquity: { min: 0, max: 1 },
    freeCashFlowTTM: { min: 0, max: null },
    pegRatio: { min: 0, max: 1 },
  },
  market: 'all',
  activeColumns: DEFAULT_COLUMNS,
  notificationEnabled: false,
  isPreset: true,
}

export const VARDE_INVESTERING_STRATEGY: Strategy = {
  id: 'varde-investering-builtin',
  name: 'Värdeinvestering',
  description: 'Hitta undervärderade bolag med starka fundamenta och låg värdering.',
  createdAt: '2024-01-15T09:00:00.000Z',
  // filters use percentage-point scale (matching stock data) for countMatchingStocks
  filters: {
    peRatio: { min: 0, max: 25 },
    priceToBook: { min: 0, max: 5 },
    roe: { min: 20, max: null },
    debtToEquity: { min: 0, max: 0.5 },
    freeCashFlowTTM: { min: 0, max: null },
    dividendYield: { min: 0, max: null },
    revenueGrowth5Y: { min: 20, max: null },
  },
  market: 'all',
  activeColumns: ['bolag', 'peRatio', 'priceToBook', 'roe', 'debtToEquity', 'freeCashFlowTTM', 'dividendYield', 'revenueGrowth5Y'],
  // criteria use decimal scale for percent metrics (0.2 = 20%) for pill display
  criteria: [
    { key: 'peRatio', min: 0, max: 25 },
    { key: 'priceToBook', min: 0, max: 5 },
    { key: 'roe', min: 0.2, max: null },
    { key: 'debtToEquity', min: 0, max: 0.5 },
    { key: 'freeCashFlowTTM', min: 0, max: null },
    { key: 'dividendYield', min: 0, max: null },
    { key: 'revenueGrowth5Y', min: 0.2, max: null },
  ],
  notificationEnabled: false,
  isPreset: true,
}

export const KVALITET_TILLVAXT_STRATEGY: Strategy = {
  id: 'kvalitet-tillvaxt-builtin',
  name: 'Kvalitetstillväxt',
  description: 'Bolag med konsekvent tillväxt, starka marginaler och låg skuldsättning.',
  createdAt: '2024-01-15T09:00:00.000Z',
  // filters use percentage-point scale (matching stock data) for countMatchingStocks
  filters: {
    revenueGrowth5Y: { min: 50, max: null },
    revenueGrowthTTM: { min: 5, max: null },
    earningsGrowthTTM: { min: 5, max: null },
    roe: { min: 15, max: null },
    debtToEquity: { min: 0, max: 1 },
    freeCashFlowTTM: { min: 0, max: null },
    pegRatio: { min: 0, max: 1 },
  },
  market: 'all',
  activeColumns: ['bolag', 'revenueGrowth5Y', 'revenueGrowthTTM', 'earningsGrowthTTM', 'roe', 'debtToEquity', 'freeCashFlowTTM', 'pegRatio'],
  // criteria use decimal scale for percent metrics (0.05 = 5%) for pill display
  criteria: [
    { key: 'revenueGrowth5Y', min: 0.5, max: null },
    { key: 'revenueGrowthTTM', min: 0.05, max: null },
    { key: 'earningsGrowthTTM', min: 0.05, max: null },
    { key: 'roe', min: 0.15, max: null },
    { key: 'debtToEquity', min: 0, max: 1 },
    { key: 'freeCashFlowTTM', min: 0, max: null },
    { key: 'pegRatio', min: 0, max: 1 },
  ],
  notificationEnabled: false,
  isPreset: true,
}

interface StrategyState {
  strategies: Strategy[]
  // Demo count adjustments – not persisted, resets on page reload
  demoCountAdjustments: Record<string, number>
  saveStrategy: (strategy: Strategy) => void
  deleteStrategy: (id: string) => void
  updateStrategy: (id: string, updates: Partial<Strategy>) => void
  toggleNotification: (id: string) => void
  addDemoCountAdjustment: (strategyId: string, delta: number) => void
}

export const useStrategyStore = create<StrategyState>()(
  persist(
    (set) => ({
      strategies: [VARDE_INVESTERING_STRATEGY, KVALITET_TILLVAXT_STRATEGY],
      demoCountAdjustments: {},

      saveStrategy: (strategy) =>
        set((state) => ({ strategies: [...state.strategies, strategy] })),

      deleteStrategy: (id) =>
        set((state) => ({
          strategies: state.strategies.filter(
            (s) => s.id !== id || s.isPreset === true
          ),
        })),

      updateStrategy: (id, updates) =>
        set((state) => ({
          strategies: state.strategies.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        })),

      toggleNotification: (id) =>
        set((state) => ({
          strategies: state.strategies.map((s) =>
            s.id === id ? { ...s, notificationEnabled: !s.notificationEnabled } : s
          ),
        })),

      addDemoCountAdjustment: (strategyId, delta) =>
        set((state) => ({
          demoCountAdjustments: {
            ...state.demoCountAdjustments,
            [strategyId]: (state.demoCountAdjustments[strategyId] ?? 0) + delta,
          },
        })),
    }),
    {
      name: 'savr-strategies',
      storage: createJSONStorage(() => localStorage),
      // Only persist strategies; demoCountAdjustments resets on page reload
      partialize: (state) => ({ strategies: state.strategies }),
      // Merge stored strategies with preset strategies always included
      merge: (persisted: unknown, current) => {
        const p = persisted as StrategyState
        const presets = [VARDE_INVESTERING_STRATEGY, KVALITET_TILLVAXT_STRATEGY]
        const userStrategies = (p?.strategies ?? []).filter((s) => !s.isPreset)
        return {
          ...current,
          ...p,
          demoCountAdjustments: {},
          strategies: [...presets, ...userStrategies],
        }
      },
    }
  )
)
