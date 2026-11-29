import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { MongoServerError } from 'mongodb'
import type { Db } from 'mongodb'
import { demoCatalog } from '@sunward/shared'
import type { Booking, Destination, NewBooking, NewTrip, TravelPackage, Trip, UpdateTrip } from '@sunward/shared'

type Row<T> = T & { _id: string }
type CatalogRow<T> = Row<T> & { order: number }
type TripRow = Row<Trip> & { owner: string }
type BookingRow = Row<Booking> & { owner: string; requestId: string; fingerprint: string }

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
  }
}

const stableId = (value: string) => createHash('sha256').update(value).digest('hex')
const publicDestination = ({ _id, order, ...place }: CatalogRow<Destination>): Destination => place
const publicPackage = ({ _id, order, ...trip }: CatalogRow<TravelPackage>): TravelPackage => trip
const publicTrip = ({ _id, owner, ...trip }: TripRow): Trip => trip
const publicBooking = ({ _id, owner, requestId, fingerprint, ...booking }: BookingRow): Booking => booking

export function createStore(db: Db) {
  const destinations = db.collection<CatalogRow<Destination>>('destinations')
  const packages = db.collection<CatalogRow<TravelPackage>>('packages')
  const workspaces = db.collection<{ _id: string; createdAt: Date }>('workspaces')
  const trips = db.collection<TripRow>('trips')
  const bookings = db.collection<BookingRow>('bookings')

  async function findDestination(id: string) {
    const result = await destinations.findOne({ _id: id })
    if (!result) throw new ApiError(404, 'This destination is unavailable.')
    return result
  }

  async function findPackage(id: string) {
    const result = await packages.findOne({ _id: id })
    if (!result) throw new ApiError(404, 'This package is unavailable.')
    return result
  }

  return {
    async initialize() {
      await Promise.all([
        destinations.bulkWrite(demoCatalog.destinations.map((place, order) => ({
          replaceOne: { filter: { _id: place.id }, replacement: { ...place, _id: place.id, order }, upsert: true },
        }))),
        packages.bulkWrite(demoCatalog.packages.map((trip, order) => ({
          replaceOne: { filter: { _id: trip.id }, replacement: { ...trip, _id: trip.id, order }, upsert: true },
        }))),
        trips.createIndex({ owner: 1, updatedAt: -1 }),
        bookings.createIndex({ owner: 1, createdAt: -1 }),
        bookings.createIndex({ owner: 1, requestId: 1 }, { unique: true }),
      ])
    },
    async ping() {
      await db.command({ ping: 1 })
    },
    async catalog() {
      const [places, tours] = await Promise.all([
        destinations.find().sort({ order: 1 }).toArray(),
        packages.find().sort({ order: 1 }).toArray(),
      ])
      return { destinations: places.map(publicDestination), packages: tours.map(publicPackage) }
    },
    async createWorkspace() {
      const key = randomBytes(32).toString('base64url')
      await workspaces.insertOne({ _id: stableId(key), createdAt: new Date() })
      return { key }
    },
    async authenticate(header: string | undefined) {
      const match = header?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)
      if (!match?.[1]) throw new ApiError(401, 'A valid workspace key is required.')
      const owner = stableId(match[1])
      if (!await workspaces.findOne({ _id: owner }, { projection: { _id: 1 } })) {
        throw new ApiError(401, 'This workspace key could not be found.')
      }
      return owner
    },
    async workspace(owner: string) {
      const [myTrips, myBookings] = await Promise.all([
        trips.find({ owner }).sort({ updatedAt: -1, _id: 1 }).toArray(),
        bookings.find({ owner }).sort({ createdAt: -1, _id: 1 }).toArray(),
      ])
      return { trips: myTrips.map(publicTrip), bookings: myBookings.map(publicBooking) }
    },
    async createTrip(owner: string, details: NewTrip) {
      await findDestination(details.destinationId)
      const tour = details.packageId ? await findPackage(details.packageId) : null
      if (tour && (tour.destinationId !== details.destinationId || tour.duration !== details.duration)) {
        throw new ApiError(400, 'Use the package destination and length when importing its itinerary.')
      }
      const now = new Date().toISOString()
      const id = randomUUID()
      const trip: TripRow = {
        ...details,
        _id: id,
        id,
        owner,
        days: Array.from({ length: details.duration }, (_, index) => {
          const day = tour?.itinerary[index]
          return {
            title: day?.title ?? '',
            activities: day?.stops.map((title) => ({ id: randomUUID(), title, time: '', notes: '', cost: 0 })) ?? [],
          }
        }),
        notes: '',
        packagePricePerPerson: tour?.pricePerPerson ?? 0,
        revision: 1,
        createdAt: now,
        updatedAt: now,
      }
      await trips.insertOne(trip)
      return publicTrip(trip)
    },
    async updateTrip(owner: string, id: string, update: UpdateTrip) {
      const existing = await trips.findOne({ owner, _id: id })
      if (!existing) throw new ApiError(404, 'This trip could not be found.')
      if (existing.packageId && update.destinationId !== existing.destinationId) {
        throw new ApiError(400, 'A trip imported from a package keeps its original destination.')
      }
      if (update.destinationId !== existing.destinationId) await findDestination(update.destinationId)
      const { revision, ...details } = update
      const result = await trips.findOneAndUpdate(
        { owner, _id: id, revision },
        { $set: { ...details, updatedAt: new Date().toISOString() }, $inc: { revision: 1 } },
        { returnDocument: 'after' },
      )
      if (!result) throw new ApiError(409, 'This trip changed on another device. Refresh your workspace before saving again.')
      return publicTrip(result)
    },
    async deleteTrip(owner: string, id: string) {
      await trips.deleteOne({ owner, _id: id })
    },
    async createBooking(owner: string, details: NewBooking) {
      const { requestId, ...request } = details
      const fingerprint = stableId(JSON.stringify(request))
      const key = { owner, requestId }
      const reused = await bookings.findOne(key)
      if (reused) {
        if (reused.fingerprint !== fingerprint) throw new ApiError(409, 'This reservation request was already used.')
        return { booking: publicBooking(reused), created: false }
      }
      if (details.startDate < new Date().toISOString().slice(0, 10)) {
        throw new ApiError(400, 'Select today or a future departure date.')
      }
      const tour = await findPackage(details.packageId)
      const id = randomUUID()
      const booking: BookingRow = {
        ...details,
        _id: id,
        id,
        owner,
        fingerprint,
        reference: 'SW-' + id.replaceAll('-', '').slice(0, 12).toUpperCase(),
        packageName: tour.name,
        destinationId: tour.destinationId,
        duration: tour.duration,
        pricePerPerson: tour.pricePerPerson,
        total: tour.pricePerPerson * details.travelers,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      }
      try {
        await bookings.insertOne(booking)
        return { booking: publicBooking(booking), created: true }
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) throw error
        const winner = await bookings.findOne(key)
        if (!winner) throw error
        if (winner.fingerprint !== fingerprint) throw new ApiError(409, 'This reservation request was already used.')
        return { booking: publicBooking(winner), created: false }
      }
    },
    async cancelBooking(owner: string, id: string) {
      const key = { owner, _id: id }
      const result = await bookings.findOneAndUpdate(
        { ...key, status: 'confirmed' },
        { $set: { status: 'cancelled', cancelledAt: new Date().toISOString() } },
        { returnDocument: 'after' },
      ) ?? await bookings.findOne(key)
      if (!result) throw new ApiError(404, 'This booking could not be found.')
      return publicBooking(result)
    },
  }
}

export type Store = ReturnType<typeof createStore>
