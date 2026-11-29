export type Tab = 'home' | 'explore' | 'trips' | 'bookings'
export type BrowseMode = 'destinations' | 'packages'
export interface TripPreferences { startDate?: string; travelers?: number }

export type Screen =
  | { name: 'home' }
  | { name: 'explore'; mode?: BrowseMode; query?: string }
  | { name: 'trips' }
  | { name: 'bookings'; reference?: string }
  | { name: 'destination'; id: string }
  | { name: 'package'; id: string }
  | { name: 'new'; destinationId?: string; packageId?: string; preferences?: TripPreferences }
  | { name: 'trip'; id: string }
  | { name: 'reserve'; id: string }
  | { name: 'sync' }

export interface Navigation {
  go(screen: Screen): void
  replace(screen: Screen): void
  tab(screen: Tab): void
}
