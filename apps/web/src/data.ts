import { createContext, useContext } from 'react'
import { createTravelClient } from '@sunward/shared'
import type { TravelWorkspace, WorkspaceStorage } from '@sunward/shared/react'

export const client = createTravelClient(import.meta.env.VITE_API_URL || '/api')
const storageKey = 'sunward.workspace'

export const storage: WorkspaceStorage = {
  async read() { return localStorage.getItem(storageKey) },
  async write(key) {
    if (key) localStorage.setItem(storageKey, key)
    else localStorage.removeItem(storageKey)
  },
}

export const DataContext = createContext<TravelWorkspace | undefined>(undefined)

export function useData() {
  const data = useContext(DataContext)
  if (!data) throw new Error('Sunward workspace provider is missing.')
  return data
}
