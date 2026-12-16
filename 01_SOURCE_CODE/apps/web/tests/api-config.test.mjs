import { readFile } from 'node:fs/promises'
import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { transform } from 'esbuild'

const source = await readFile(
  new URL('../src/shared/api.ts', import.meta.url),
  'utf8',
)
const originalFetch = globalThis.fetch
const originalDocument = globalThis.document
afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
})
async function client(env) {
  globalThis.document = { documentElement: { dataset: {} } }
  const { code } = await transform(source, {
    loader: 'ts',
    format: 'esm',
    target: 'es2022',
    define: { 'import.meta.env': JSON.stringify(env) },
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
  )
}

test('Local development uses localhost:8000 when no VITE_API_URL is set', async () => {
  const api = await client({ MODE: 'development', DEV: true })
  assert.equal(api.apiBaseUrl, 'http://localhost:8000')
})
test('Hosted GET/POST/PUT and guest authentication use the configured backend', async () => {
  const api = await client({
    MODE: 'production',
    DEV: false,
    VITE_API_URL: 'https://hotel.example.onrender.com///',
    VITE_DEMO_MODE: '1',
  })
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options })
    return new Response('{}', {
      headers: { 'Content-Type': 'application/json' },
    })
  }
  const staff = api.api('synthetic-staff-token')
  await staff.get('/rooms')
  await staff.post('/bookings', { body: { reference: 'SYNTHETIC' } })
  await staff.put('/floors/{floor_id}', {
    id: 'synthetic-floor',
    body: { name: 'Floor' },
  })
  await api
    .api()
    .post('/guest/requests', {
      guest: 'synthetic-guest-token',
      body: { text: 'Khăn' },
    })
  assert.ok(
    calls.every((c) => c.url.startsWith('https://hotel.example.onrender.com/')),
  )
  assert.deepEqual(
    calls.map((c) => c.method),
    ['GET', 'POST', 'PUT', 'POST'],
  )
  assert.equal(
    calls[0].headers.get('Authorization'),
    'Bearer synthetic-staff-token',
  )
  assert.equal(calls[3].headers.get('X-Guest-Token'), 'synthetic-guest-token')
  assert.equal(
    calls[2].url,
    'https://hotel.example.onrender.com/floors/synthetic-floor',
  )
  assert.equal(api.isDemo, true)
  assert.ok(calls.every((c) => !c.url.includes('token')))
})
test('The disposable demo always uses its local proxy even with a cloud variable', async () => {
  const api = await client({
    MODE: 'demo',
    DEV: true,
    VITE_API_URL: 'https://ignored.example',
  })
  assert.equal(api.apiBaseUrl, '/api')
})
test('A combined production deployment can keep same-origin API paths', async () => {
  const api = await client({ MODE: 'production', DEV: false })
  assert.equal(api.apiBaseUrl, '/api')
})
