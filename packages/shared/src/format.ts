import type { Catalog, Category, TripDay, UpdateTrip } from './contracts'

export function localDate(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return date.getFullYear() + '-' + month + '-' + day
}

export function addDays(value: string, offset: number) {
  const date = new Date(value + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return Number.isNaN(date.valueOf()) ? '' : date.toISOString().slice(0, 10)
}

export function displayDate(value: string) {
  const date = new Date(value + 'T00:00:00Z')
  if (Number.isNaN(date.valueOf())) return ''
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
}

export function money(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}

export function estimate(trip: Pick<UpdateTrip, 'days' | 'travelers'>, pricePerPerson: number) {
  const activities = trip.days.flatMap((day) => day.activities)
  return activities.reduce((total, activity) => total + activity.cost, pricePerPerson * trip.travelers)
}

export function resizeDays(days: TripDay[], duration: number): TripDay[] {
  return Array.from({ length: duration }, (_, index) => days[index] ?? { title: '', activities: [] })
}

export function createClientId() {
  return [Date.now().toString(36), Math.random().toString(36).slice(2), Math.random().toString(36).slice(2)].join('-')
}

export function matchCatalog(catalog: Catalog, filters: { query?: string; category?: Category; maxDays?: number } = {}) {
  const query = filters.query?.trim().toLowerCase() ?? ''
  const matches = (...values: string[]) => values.join(' ').toLowerCase().includes(query)
  const destinations = catalog.destinations.filter((place) =>
    (!filters.category || place.category === filters.category) &&
    matches(place.name, place.region, place.category, place.tagline))
  const packages = catalog.packages.filter((trip) => {
    const place = catalog.destinations.find((destination) => destination.id === trip.destinationId)
    return Boolean(
      place && (!filters.category || place.category === filters.category) &&
      (!filters.maxDays || trip.duration <= filters.maxDays) &&
      matches(trip.name, place.name, place.region, place.category, trip.intro, trip.pace),
    )
  })
  return { destinations, packages }
}
