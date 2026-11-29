import { useCallback, useEffect, useRef, useState } from 'react'
import { demoCatalog } from './catalog'
import { errorMessage } from './client'
import type { TravelClient } from './client'
import type { Booking, NewBooking, NewTrip, Trip, UpdateTrip, Workspace } from './contracts'

export interface WorkspaceStorage {
  read(): Promise<string | null>
  write(key: string | null): Promise<void>
}

const empty: Workspace = { trips: [], bookings: [] }

export function useTravelWorkspace(client: TravelClient, storage: WorkspaceStorage) {
  const [catalog, setCatalog] = useState(demoCatalog)
  const [offline, setOffline] = useState(false)
  const [workspace, setWorkspace] = useState<Workspace>(empty)
  const [loading, setLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [linked, setLinked] = useState(false)
  const currentKey = useRef<string | null>(null)
  const initialization = useRef<Promise<void> | null>(null)
  const creatingKey = useRef<Promise<string> | null>(null)
  const workspaceVersion = useRef(0)

  const initialize = useCallback(() => {
    initialization.current ??= storage.read().then((key) => {
      currentKey.current = key
      setLinked(Boolean(key))
    }).catch((error: unknown) => {
      setWorkspaceError(errorMessage(error))
    })
    return initialization.current
  }, [storage])

  const refreshCatalog = useCallback(async () => {
    try {
      setCatalog(await client.catalog())
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [client])

  const refresh = useCallback(async () => {
    await initialize()
    const key = currentKey.current
    const version = workspaceVersion.current
    setLoading(true)
    try {
      const next = key ? await client.workspace(key) : empty
      if (version === workspaceVersion.current) {
        setWorkspace(next)
        setWorkspaceError('')
      }
    } catch (error) {
      if (version === workspaceVersion.current) setWorkspaceError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [client, initialize])

  useEffect(() => {
    void refreshCatalog()
    void refresh()
  }, [refreshCatalog, refresh])

  async function ensureKey() {
    await initialize()
    if (currentKey.current) return currentKey.current
    creatingKey.current ??= client.createWorkspace().then(async ({ key }) => {
      await storage.write(key)
      currentKey.current = key
      setLinked(true)
      return key
    }).finally(() => {
      creatingKey.current = null
    })
    return creatingKey.current
  }

  function apply(key: string, change: (previous: Workspace) => Workspace) {
    if (key !== currentKey.current) return
    workspaceVersion.current += 1
    setWorkspace(change)
    setWorkspaceError('')
  }

  async function connect(key: string) {
    await initialize()
    if (creatingKey.current) await creatingKey.current
    const normalized = key.trim()
    if (!/^[A-Za-z0-9_-]{43}$/.test(normalized)) throw new Error('Enter the full workspace key from your other device.')
    const next = await client.workspace(normalized)
    await storage.write(normalized)
    currentKey.current = normalized
    setLinked(true)
    apply(normalized, () => next)
  }

  async function disconnect() {
    await initialize()
    if (creatingKey.current) await creatingKey.current
    await storage.write(null)
    currentKey.current = null
    workspaceVersion.current += 1
    setLinked(false)
    setWorkspace(empty)
    setWorkspaceError('')
  }

  function putTrip(key: string, trip: Trip) {
    apply(key, (previous) => ({
      ...previous,
      trips: [trip, ...previous.trips.filter(({ id }) => id !== trip.id)],
    }))
    return trip
  }

  function putBooking(key: string, booking: Booking) {
    apply(key, (previous) => ({
      ...previous,
      bookings: [booking, ...previous.bookings.filter(({ id }) => id !== booking.id)]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }))
    return booking
  }

  return {
    catalog,
    offline,
    workspace,
    loading,
    workspaceError,
    linked,
    refresh,
    refreshCatalog,
    getKey: ensureKey,
    connect,
    disconnect,
    async createTrip(body: NewTrip) {
      const key = await ensureKey()
      return putTrip(key, await client.createTrip(key, body))
    },
    async updateTrip(id: string, body: UpdateTrip) {
      const key = await ensureKey()
      return putTrip(key, await client.updateTrip(key, id, body))
    },
    async deleteTrip(id: string) {
      const key = await ensureKey()
      await client.deleteTrip(key, id)
      apply(key, (previous) => ({ ...previous, trips: previous.trips.filter((trip) => trip.id !== id) }))
    },
    async createBooking(body: NewBooking) {
      const key = await ensureKey()
      return putBooking(key, await client.createBooking(key, body))
    },
    async cancelBooking(id: string) {
      const key = await ensureKey()
      return putBooking(key, await client.cancelBooking(key, id))
    },
  }
}

export type TravelWorkspace = ReturnType<typeof useTravelWorkspace>
