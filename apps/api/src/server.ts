import 'dotenv/config'
import { MongoClient } from 'mongodb'
import { createApp } from './app'
import { createStore } from './store'

const port = Number(process.env.API_PORT ?? '4000')
const host = process.env.API_HOST ?? '127.0.0.1'
const webOrigins = (process.env.WEB_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173')
  .split(',').map((origin) => origin.trim()).filter(Boolean)
const client = new MongoClient(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017', {
  serverSelectionTimeoutMS: 5000,
})

try {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Set API_PORT to a valid port number.')
  await client.connect()
  const store = createStore(client.db(process.env.MONGODB_DB ?? 'sunward'))
  await store.initialize()
  const server = createApp(store, webOrigins).listen(port, host, () => {
    console.log('Sunward API listening on http://' + host + ':' + port + '/api')
  })
  server.on('error', (error: NodeJS.ErrnoException) => {
    console.error('Sunward API could not listen on port ' + port + ' (' + (error.code ?? error.name) + ').')
    void client.close().finally(() => { process.exitCode = 1 })
  })
  const stop = () => {
    server.close(() => { void client.close() })
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
} catch (error) {
  console.error('Sunward API could not start. Check MongoDB and API configuration.', error instanceof Error ? error.name : '')
  await client.close()
  process.exitCode = 1
}
