import cors from 'cors'
import express from 'express'
import type { ErrorRequestHandler, Request } from 'express'
import { bookingSchema, newTripSchema, updateTripSchema } from '@sunward/shared'
import type { ZodType } from 'zod'
import { ApiError } from './store'
import type { Store } from './store'

function parse<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  throw new ApiError(400, issue?.message ?? 'Check the details and try again.')
}

function id(req: Request) {
  const value = req.params.id
  if (typeof value !== 'string' || !/^[a-f0-9-]{36}$/.test(value)) {
    throw new ApiError(404, 'The requested record could not be found.')
  }
  return value
}

export function createApp(store: Store, webOrigins: string[]) {
  const app = express()
  const router = express.Router()
  const allowed = new Set(webOrigins)
  const owner = (req: Request) => store.authenticate(req.get('authorization'))

  app.disable('x-powered-by')
  app.use(cors({ origin(origin, callback) { callback(null, !origin || allowed.has(origin)) } }))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api', (_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    next()
  }, router)

  router.get('/health', async (_req, res) => {
    await store.ping()
    res.json({ status: 'ok' })
  })

  router.get('/catalog', async (_req, res) => {
    res.json(await store.catalog())
  })

  router.post('/workspaces', async (_req, res) => {
    res.status(201).json(await store.createWorkspace())
  })

  router.get('/workspace', async (req, res) => {
    res.json(await store.workspace(await owner(req)))
  })

  router.post('/trips', async (req, res) => {
    res.status(201).json(await store.createTrip(await owner(req), parse(newTripSchema, req.body)))
  })

  router.put('/trips/:id', async (req, res) => {
    res.json(await store.updateTrip(await owner(req), id(req), parse(updateTripSchema, req.body)))
  })

  router.delete('/trips/:id', async (req, res) => {
    await store.deleteTrip(await owner(req), id(req))
    res.sendStatus(204)
  })

  router.post('/bookings', async (req, res) => {
    const result = await store.createBooking(await owner(req), parse(bookingSchema, req.body))
    res.status(result.created ? 201 : 200).json(result.booking)
  })

  router.post('/bookings/:id/cancel', async (req, res) => {
    res.json(await store.cancelBooking(await owner(req), id(req)))
  })

  app.use((_req, res) => res.status(404).json({ error: 'This endpoint could not be found.' }))
  const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) { next(error); return }
    if (error instanceof ApiError) {
      res.status(error.status).json({ error: error.message })
      return
    }
    const status = (error as { status?: number } | null)?.status
    if (status === 400 || status === 413) {
      res.status(status).json({ error: status === 413 ? 'The request is too large.' : 'Send a valid JSON request.' })
      return
    }
    console.error('Sunward API request failed', error instanceof Error ? error.name : 'Unknown error')
    res.status(503).json({ error: 'The travel service is temporarily unavailable.' })
  }
  app.use(handleError)
  return app
}
