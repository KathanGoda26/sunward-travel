import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import { createTravelClient, localDate, TravelError } from '@sunward/shared'
import { MongoClient } from 'mongodb'
import { createApp } from '../src/app'
import { createStore } from '../src/store'

const uri = process.env.SUNWARD_TEST_MONGODB_URI

test('MongoDB workspace, itinerary conflicts, and concurrent reservations', {
  skip: uri ? false : 'Set SUNWARD_TEST_MONGODB_URI to run with a test MongoDB instance.',
}, async () => {
  const mongo = new MongoClient(uri!, { serverSelectionTimeoutMS: 5000 })
  const db = mongo.db('sunward_test_' + randomUUID().replaceAll('-', ''))
  try {
    await mongo.connect()
    const store = createStore(db)
    await store.initialize()
    await store.initialize()
    const server = createApp(store, []).listen(0, '127.0.0.1')
    try {
      await once(server, 'listening')
      const address = server.address()
      assert.ok(address && typeof address !== 'string')
      const web = createTravelClient('http://127.0.0.1:' + address.port + '/api')
      const mobile = createTravelClient('http://127.0.0.1:' + address.port + '/api')
      const { destinations, packages } = await web.catalog()
      assert.equal(destinations.length, 4)
      assert.equal(packages.length, 6)
      for (const item of packages) assert.equal(item.duration, item.itinerary.length)
      const tour = packages[0]!

      const { key } = await web.createWorkspace()
      const outsider = (await mobile.createWorkspace()).key
      await assert.rejects(web.workspace('invalid'), { status: 401 })
      const trip = await web.createTrip(key, {
        name: 'Shared itinerary', destinationId: tour.destinationId, packageId: tour.id,
        duration: tour.duration, startDate: localDate(7), travelers: 2,
      })
      assert.equal(trip.days[0]?.activities[0]?.title, tour.itinerary[0]?.stops[0])
      assert.deepEqual((await mobile.workspace(key)).trips, [trip])

      const update = { ...trip, name: 'Updated from my phone' }
      const changed = await mobile.updateTrip(key, trip.id, update)
      assert.equal(changed.revision, trip.revision + 1)
      await assert.rejects(web.updateTrip(key, trip.id, update), { status: 409 })
      await assert.rejects(mobile.updateTrip(outsider, trip.id, update), { status: 404 })
      assert.equal((await web.workspace(key)).trips[0]?.name, update.name)

      const bookingRequest = {
        packageId: tour.id, startDate: localDate(7), travelers: 3,
        contactName: 'Demo Traveler', email: 'demo@example.test', requestId: randomUUID(),
      }
      const [first, duplicate] = await Promise.all([web.createBooking(key, bookingRequest), mobile.createBooking(key, bookingRequest)])
      assert.deepEqual(first, duplicate)
      assert.equal(first.total, tour.pricePerPerson * bookingRequest.travelers)
      assert.equal((await mobile.workspace(key)).bookings.length, 1)
      await assert.rejects(web.createBooking(key, { ...bookingRequest, travelers: 2 }), { status: 409 })
      await assert.rejects(mobile.cancelBooking(outsider, first.id), { status: 404 })
      const cancelled = await mobile.cancelBooking(key, first.id)
      assert.equal(cancelled.status, 'cancelled')
      assert.deepEqual(await web.cancelBooking(key, first.id), cancelled)
      assert.deepEqual(await web.workspace(outsider), { trips: [], bookings: [] })

      await assert.rejects(web.createBooking(key, {
        ...bookingRequest, startDate: '2001-01-01', requestId: randomUUID(),
      }), (error) => error instanceof TravelError && error.status === 400)
      await web.deleteTrip(key, trip.id)
      assert.deepEqual((await mobile.workspace(key)).trips, [])
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    }
  } finally {
    try { await db.dropDatabase() } finally { await mongo.close() }
  }
})
