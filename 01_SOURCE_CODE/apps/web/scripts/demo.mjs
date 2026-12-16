import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'
import { createServer } from 'vite'

// This mode always starts its own disposable local API, never the hotel's database.
const root = fileURLToPath(new URL('../../../../', import.meta.url))
const runtime = await mkdtemp(join(tmpdir(), 'hosmind-demo-'))
const port = Number(process.env.DEMO_API_PORT || 8010)
const windows = process.platform === 'win32'
process.env.HOSMIND_API = `http://127.0.0.1:${port}`
const api = spawn(process.env.PYTHON || (windows ? 'python' : 'python3'), ['run.py'], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    HOSMIND_DATA: runtime,
    HOSMIND_TEST: '1',
    DEMO_MODE: '1',
    AUTO_SEED_DEMO: 'true',
    EPHEMERAL_DEMO: '0',
    ALLOW_PUBLIC_DEMO: '0',
    PROJECT_NAME: 'HOSMIND AI',
    HOST: '127.0.0.1',
    PORT: String(port),
    DATABASE_URL: '',
    REDIS_URL: '',
    LLM_URL: '',
    LLM_MODEL: '',
    LLM_API_KEY: '',
    GEMINI_API_KEY: '',
    DEMO_ROOM_COUNT: '15',
    DATA_KEY: '',
  },
})
let server,
  stopping = false
const exited = new Promise((resolve) => api.once('close', resolve))
async function finish(code = 0) {
  if (stopping) return
  stopping = true
  await server?.close()
  if (api.exitCode === null && api.signalCode === null) api.kill()
  await exited
  await rm(runtime, { recursive: true, force: true, maxRetries: 3 })
  process.exit(code)
}
process.on('SIGINT', () => finish())
process.on('SIGTERM', () => finish())
api.once('error', (e) => console.error(e.message))
api.once('close', (code) => finish(code ?? 1))
try {
  while (!stopping) {
    await pause(350)
    const result = await fetch(`${process.env.HOSMIND_API}/health`).catch(() => null)
    if (result?.ok && (await result.json()).demo) break
  }
  if (!stopping) {
    server = await createServer({
      mode: 'demo',
      server: { host: '127.0.0.1', port: Number(process.env.DEMO_WEB_PORT || 5173) },
    })
    await server.listen()
    server.printUrls()
  }
} catch (error) {
  console.error(error)
  await finish(1)
}
