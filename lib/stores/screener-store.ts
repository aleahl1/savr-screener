'use client'
import { create } from 'zustand'
import { DEFAULT_COLUMNS, sortColumnsByDefinition } from '@/lib/columns'
import { FilterRange, MarketFilter, SortDirection } from '@/lib/types'

type ModalTab = 'sök' | 'screena' | 'strategier'

interface ScreenerState {
  market: MarketFilter
  activeColumns: string[]
  filters: Record<string, FilterRange>
  sortKey: string
  sortDirection: SortDirection
  filterPanelOpen: boolean
  isModalOpen: boolean
  activeTab: ModalTab

  setMarket: (market: MarketFilter) => void
  setActiveColumns: (cols: string[]) => void
  toggleColumn: (key: string) => void
  setFilter: (key: string, range: FilterRange) => void
  clearFilter: (key: string) => void
  clearAllFilters: () => void
  setSortKey: (key: string) => void
  toggleFilterPanel: () => void
  loadFromStrategy: (
    filters: Record<string, FilterRange>,
    columns: string[],
    market: MarketFilter
  ) => void
  openModal: (tab?: ModalTab) => void
  closeModal: () => void
  setActiveTab: (tab: ModalTab) => void
}

const PROTECTED_COLUMNS = [
  'bolag', 'utdelning', 'direktavkastning', 'utdelningsandel',
  'omsättning', 'vinst', 'borsvarde', 'enterpriseValue', 'antalAgare',
]

export const useScreenerStore = create<ScreenerState>((set) => ({
  market: 'all',
  activeColumns: DEFAULT_COLUMNS,
  filters: {},
  sortKey: 'marketCap',
  sortDirection: 'desc',
  filterPanelOpen: false,
  isModalOpen: false,
  activeTab: 'sök',

  setMarket: (market) => set({ market }),

  setActiveColumns: (activeColumns) => set({ activeColumns: sortColumnsByDefinition(activeColumns) }),

  toggleColumn: (key) =>
    set((state) => {
      const isActive = state.activeColumns.includes(key)
      const newColumns = isActive
        ? state.activeColumns.filter((k) => k !== key)
        : [...state.activeColumns, key]
      // Maintain sorted order by column definition
      return { activeColumns: sortColumnsByDefinition(newColumns) }
    }),

  setFilter: (key, range) =>
    set((state) => {
      const hasValue = range.min !== null || range.max !== null
      const alreadyVisible = state.activeColumns.includes(key)
      const newColumns =
        hasValue && !alreadyVisible
          ? sortColumnsByDefinition([...state.activeColumns, key])
          : state.activeColumns
      return { filters: { ...state.filters, [key]: range }, activeColumns: newColumns }
    }),

  clearFilter: (key) =>
    set((state) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { [key]: _removed, ...rest } = state.filters
      const newColumns = PROTECTED_COLUMNS.includes(key)
        ? state.activeColumns
        : state.activeColumns.filter((k) => k !== key)
      return { filters: rest, activeColumns: newColumns }
    }),

  clearAllFilters: () => set({ filters: {} }),

  setSortKey: (key) =>
    set((state) => ({
      sortKey: key,
      sortDirection:
        state.sortKey === key && state.sortDirection === 'desc' ? 'asc' : 'desc',
    })),

  toggleFilterPanel: () =>
    set((state) => ({ filterPanelOpen: !state.filterPanelOpen })),

  loadFromStrategy: (filters, activeColumns, market) =>
    set({ filters, activeColumns: sortColumnsByDefinition(activeColumns), market }),

  openModal: (tab = 'sök') => set({ isModalOpen: true, activeTab: tab }),
  closeModal: () => set({ isModalOpen: false }),
  setActiveTab: (activeTab) => set({ activeTab }),
}))
