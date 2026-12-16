import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Confirmed, Receipt, Report, Scan } from '../src/shared/types'

test('Vite chuyển tiếp đúng hợp đồng OpenAPI đã bàn giao', async ({ request }) => {
  const contract = JSON.parse(await readFile('../../packages/contracts/openapi.json', 'utf8'))
  const response = await request.get('/api/openapi.json')
  expect(response.ok()).toBeTruthy()
  expect(await response.json()).toEqual(contract)
})

test('CSV mẫu xem trước được và hai phép đo giữ nhãn giả lập khi xuất', async ({ request }) => {
  const login = await request.post('/api/auth/login', {
    data: { hotel_id: 'demo', username: 'manager', password: 'Demo-manager-27' },
  })
  expect(login.ok()).toBeTruthy()
  const headers = { Authorization: `Bearer ${(await login.json()).access_token}` }
  const csv = await request.get('/bookings-10.csv')
  expect(await csv.body()).toEqual(await readFile('public/bookings-10.csv'))
  const preview = await request.post('/api/bookings/import', {
    headers,
    multipart: { file: { name: 'test.csv', mimeType: 'text/csv', buffer: await csv.body() } },
  })
  expect(preview.ok()).toBeTruthy()
  expect((await preview.json()).rows).toHaveLength(10)
  for (const kind of ['requests', 'mrz']) {
    const result = await request.post(`/api/benchmarks/demo/${kind}`, { headers })
    expect(result.ok()).toBeTruthy()
    const run: Report = await result.json()
    expect(run.kind).toBe(kind)
    expect(run.source).toBe('synthetic_demo')
    expect(run.summary.total).toBeGreaterThan(0)
    expect(run.summary.total).toEqual(run.rows.length)
    expect(run.summary.correct).toBe(run.rows.filter((r) => r.correct).length)
    expect(run.summary.mean_ms).toBeGreaterThanOrEqual(0)
    for (const format of ['json', 'csv']) {
      const exported = await request.get(`/api/benchmarks/${run.id}/export?format=${format}`, {
        headers,
      })
      expect(exported.ok()).toBeTruthy()
      expect(await exported.text()).toContain('synthetic_demo')
    }
  }
  await request.post('/api/auth/logout', { headers })
})

test('Nhận phòng, xuất khai báo và thu hồi quyền QR sau trả phòng', async ({ request }) => {
  const auth = await request.post('/api/auth/login', {
    data: { hotel_id: 'demo', username: 'desk', password: 'Demo-desk-27' },
  })
  expect(auth.ok()).toBeTruthy()
  const headers = { Authorization: `Bearer ${(await auth.json()).access_token}` }
  const booking = await request.post('/api/bookings', {
    headers,
    data: {
      source: 'TEST',
      reference: 'SYNTHETIC-CHECKIN',
      room: 'TEST-01',
      guests: 1,
      guest_name: 'ERIKSSON ANNA MARIA',
      arrival: '2027-01-03',
      departure: '2027-01-06',
    },
  })
  expect(booking.status()).toBe(201)
  const path = `/api/checkin/${(await booking.json()).id}`
  const image = await request.get('/synthetic-1.png')
  const scan = await request.post(`${path}/scan`, {
    headers,
    multipart: { file: { name: 'sample.png', mimeType: 'image/png', buffer: await image.body() } },
  })
  expect(scan.ok()).toBeTruthy()
  const result: Scan = await scan.json()
  expect(result.letter_positions).toEqual([0, 7])
  expect(result.all_checks_pass).toBe(true)
  const confirm = await request.post(`${path}/confirm`, {
    headers,
    data: { scan_id: result.scan_id, reviewed: true, corrections: result.fields },
  })
  expect(confirm.status()).toBe(201)
  const stay: Confirmed = await confirm.json()
  expect(Date.parse(stay.paper_reminder_at) - Date.parse(stay.arrival)).toBe(12 * 3600 * 1000)
  const stayPath = `/api/stays/${stay.stay_id}`
  const declaration = await request.get(`${stayPath}/declaration.csv`, { headers })
  expect(declaration.ok()).toBeTruthy()
  expect(await declaration.text()).toContain('Họ tên')
  const guest = { 'X-Guest-Token': stay.guest_token }
  const response = await request.post('/api/guest/requests', {
    headers: guest,
    data: { text: 'Máy lạnh kêu to, cho mình thêm 2 khăn tắm' },
  })
  expect(response.ok()).toBeTruthy()
  const receipt: Receipt = await response.json()
  expect(receipt.tasks.map((task) => task.category).sort()).toEqual(['maintenance', 'towels'])
  expect((await request.get('/api/guest/tasks', { headers: guest })).ok()).toBeTruthy()
  expect((await request.post(`${stayPath}/checkout`, { headers })).ok()).toBeTruthy()
  expect((await request.get('/api/guest/tasks', { headers: guest })).status()).toBe(401)
  await request.post('/api/auth/logout', { headers })
})
