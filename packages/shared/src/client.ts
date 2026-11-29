import type { Booking, Catalog, NewBooking, NewTrip, Trip, UpdateTrip, Workspace } from './contracts'
import { ZodError } from 'zod'

export class TravelError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message)
    this.name = 'TravelError'
  }
}

export function errorMessage(error: unknown) {
  if (error instanceof ZodError) return error.issues[0]?.message ?? 'Check the details and try again.'
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

interface RequestInput {
  method?: 'POST' | 'PUT' | 'DELETE'
  key?: string
  body?: unknown
}

export function createTravelClient(baseUrl: string) {
  const base = baseUrl.replace(/\/+$/, '')

  async function request<T>(path: string, input: RequestInput = {}): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (input.key) headers.Authorization = 'Bearer ' + input.key
    if (input.body !== undefined) headers['Content-Type'] = 'application/json'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    try {
      const response = await fetch(base + path, {
        method: input.method ?? 'GET',
        headers,
        body: input.body === undefined ? undefined : JSON.stringify(input.body),
        signal: controller.signal,
      })
      if (!response.ok) {
        const problem = await response.json().catch(() => null) as { error?: string } | null
        throw new TravelError(problem?.error ?? 'The travel service is temporarily unavailable.', response.status)
      }
      return response.status === 204 ? undefined as T : await response.json() as T
    } catch (error) {
      if (error instanceof TravelError) throw error
      throw new TravelError('Could not reach Sunward. Check your API connection and try again.', 0)
    } finally {
      clearTimeout(timeout)
    }
  }

  return {
    catalog: () => request<Catalog>('/catalog'),
    createWorkspace: () => request<{ key: string }>('/workspaces', { method: 'POST' }),
    workspace: (key: string) => request<Workspace>('/workspace', { key }),
    createTrip: (key: string, body: NewTrip) => request<Trip>('/trips', { key, method: 'POST', body }),
    updateTrip: (key: string, id: string, body: UpdateTrip) =>
      request<Trip>('/trips/' + encodeURIComponent(id), { key, method: 'PUT', body }),
    deleteTrip: (key: string, id: string) =>
      request<void>('/trips/' + encodeURIComponent(id), { key, method: 'DELETE' }),
    createBooking: (key: string, body: NewBooking) => request<Booking>('/bookings', { key, method: 'POST', body }),
    cancelBooking: (key: string, id: string) =>
      request<Booking>('/bookings/' + encodeURIComponent(id) + '/cancel', { key, method: 'POST' }),
  }
}

export type TravelClient = ReturnType<typeof createTravelClient>
