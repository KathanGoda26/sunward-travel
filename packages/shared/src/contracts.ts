import { z } from 'zod'

export const categories = ['Desert', 'Coast', 'Mountains', 'Culture'] as const
export type Category = (typeof categories)[number]
export const imageNames = ['solhara', 'neralune', 'alto', 'emberwick'] as const
export type ImageName = (typeof imageNames)[number]

export interface Destination {
  id: string
  name: string
  region: string
  category: Category
  image: ImageName
  alt: string
  tagline: string
  description: string
  bestTime: string
  highlights: string[]
}

export interface PackageDay {
  title: string
  description: string
  stops: string[]
}

export interface TravelPackage {
  id: string
  name: string
  destinationId: string
  image: ImageName
  pricePerPerson: number
  duration: number
  pace: 'Easygoing' | 'Balanced' | 'Active'
  intro: string
  inclusions: string[]
  itinerary: PackageDay[]
  featured?: boolean
}

export interface Catalog {
  destinations: Destination[]
  packages: TravelPackage[]
}

const slug = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const name = z.string().trim().min(2, 'Enter at least two characters.').max(80)
const date = z.iso.date({ error: 'Enter a date in YYYY-MM-DD format.' })
const travelers = z.number().int().min(1).max(12)
const duration = z.number().int().min(1).max(30)

export const activitySchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1, 'Give the activity a name.').max(100),
  time: z.union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour time such as 09:30.')]),
  notes: z.string().trim().max(300),
  cost: z.number().int().min(0).max(10_000_000),
})
export type Activity = z.infer<typeof activitySchema>

export const tripDetailsSchema = z.object({
  name,
  destinationId: slug,
  startDate: date,
  duration,
  travelers,
})

export const newTripSchema = tripDetailsSchema.extend({ packageId: slug.optional() })
export type NewTrip = z.infer<typeof newTripSchema>

const daySchema = z.object({
  title: z.string().trim().max(100),
  activities: z.array(activitySchema).max(20),
})
export type TripDay = z.infer<typeof daySchema>

export const updateTripSchema = tripDetailsSchema.extend({
  notes: z.string().trim().max(1000),
  days: z.array(daySchema).min(1).max(30),
  revision: z.number().int().positive(),
}).refine(
  (trip) => trip.days.length === trip.duration,
  { error: 'The number of itinerary days must match the trip length.', path: ['days'] },
).refine(
  (trip) => {
    const ids = trip.days.flatMap((day) => day.activities.map((activity) => activity.id))
    return ids.length === new Set(ids).size
  },
  { error: 'Each activity must have a unique ID.', path: ['days'] },
)
export type UpdateTrip = z.infer<typeof updateTripSchema>

export interface Trip extends UpdateTrip {
  id: string
  packageId?: string
  packagePricePerPerson: number
  createdAt: string
  updatedAt: string
}

export const bookingSchema = z.object({
  packageId: slug,
  startDate: date,
  travelers,
  contactName: name,
  email: z.string().trim().max(254).toLowerCase().pipe(z.email('Enter a valid email address.')),
  requestId: z.string().min(16).max(80).regex(/^[a-zA-Z0-9-]+$/),
})
export type NewBooking = z.infer<typeof bookingSchema>

export interface Booking {
  id: string
  reference: string
  packageId: string
  packageName: string
  destinationId: string
  duration: number
  startDate: string
  travelers: number
  contactName: string
  email: string
  pricePerPerson: number
  total: number
  status: 'confirmed' | 'cancelled'
  createdAt: string
  cancelledAt?: string
}

export interface Workspace {
  trips: Trip[]
  bookings: Booking[]
}
