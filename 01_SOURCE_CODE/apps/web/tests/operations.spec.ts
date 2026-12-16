import { expect, test, type Page } from '@playwright/test'
import type { Details, Room, Service, Session } from '../src/shared/types'

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })
const dialog = (page: Page) => page.getByRole('dialog')
async function navigate(page: Page, group: string, name: string) {
  if (await button(page, 'Mở menu').isVisible())
    await button(page, 'Mở menu').click()
  const nav = page.getByRole('navigation', { name: 'Điều hướng chính' })
  const parent = nav.getByRole('button', { name: group, exact: true })
  if ((await parent.getAttribute('aria-expanded')) !== 'true')
    await parent.click()
  await nav.getByRole('button', { name, exact: true }).click()
  await expect(
    page.getByRole('heading', { name, exact: true }).first(),
  ).toBeVisible()
  await expect(page.locator('.opPending')).toHaveCount(0)
}
async function session(page: Page): Promise<Session> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('hosmind.demo.staff')
    if (!raw) throw Error('Missing test session')
    return JSON.parse(raw)
  })
}
async function switchUser(page: Page, username: string) {
  const loginResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/login') &&
      response.request().method() === 'POST' &&
      response.request().postDataJSON()?.username === username,
  )
  const selector = page.getByLabel('Chuyển tài khoản demo')
  await selector.selectOption(username)
  expect((await loginResponse).ok()).toBe(true)
  await expect(selector).toHaveValue(username)
  await expect(selector).toBeEnabled()
  await expect(page.locator('.loadingScreen')).toHaveCount(0)
}
async function width(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
}
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await button(page, 'Vào trải nghiệm HOSMIND demo').click()
  await expect(
    page.getByRole('heading', { name: 'Sơ đồ trạng thái phòng' }),
  ).toBeVisible()
})

test('Danh mục 5A, thanh bên và tất cả màn hình quản trị trên desktop và mobile', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const catalogue = page
    .locator('.deskFloor')
    .filter({
      has: page.getByRole('heading', { name: /^Tầng [234]/ }),
    })
    .locator('.roomTile')
  await expect(catalogue).toHaveCount(15)
  await page.screenshot({
    path: info.outputPath('desktop-rooms.png'),
    fullPage: true,
  })
  await button(page, 'Thu gọn thanh bên').click()
  await expect(page.locator('.sideNav')).toHaveCSS('width', '72px')
  await button(page, 'Mở rộng thanh bên').click()
  const groups: [string, string[]][] = [
    [
      'Khách sạn',
      [
        'Thông tin cơ sở',
        'Danh sách tầng',
        'Danh sách phòng',
        'Nhật ký sử dụng',
      ],
    ],
    [
      'Loại phòng & Cài đặt',
      ['Loại phòng', 'Bảng giá & báo giá', 'Cài đặt & mẫu in'],
    ],
    [
      'Dịch vụ & Kho',
      ['Dịch vụ & tồn kho', 'Nhập kho & biến động', 'Dịch vụ đã bán'],
    ],
    [
      'Công nợ & Thu chi',
      ['Phiếu thu', 'Phiếu chi', 'Công nợ phải thu', 'Hóa đơn còn nợ'],
    ],
    [
      'Doanh thu & Thống kê',
      [
        'Tổng quan doanh thu',
        'Hóa đơn & tiền phòng',
        'Kiểm tra tài khoản',
        'Dọn phòng',
        'Lịch bảo trì',
      ],
    ],
    [
      'Khách hàng',
      [
        'Khách đang ở',
        'Khách đặt phòng',
        'Khách theo ngày',
        'Đồ khách để quên',
        'Danh bạ khách hàng',
      ],
    ],
    [
      'Nhân viên & Ca trực',
      [
        'Quản lý nhân viên',
        'Nhóm phân quyền',
        'Lịch sử giao ca',
        'Lịch sử giao tiền',
      ],
    ],
  ]
  for (const [group, pages] of groups)
    for (const name of pages) {
      await navigate(page, group, name)
      await expect(page.getByRole('alert')).toHaveCount(0)
      await width(page)
    }
  await page.setViewportSize({ width: 390, height: 844 })
  await page
    .getByRole('navigation', { name: 'Điều hướng di động' })
    .getByRole('button', { name: 'Sơ đồ', exact: true })
    .click()
  await expect(catalogue).toHaveCount(15)
  await width(page)
  await page.screenshot({
    path: info.outputPath('mobile-rooms.png'),
    fullPage: true,
  })
  for (const [group, pages] of groups)
    for (const name of pages) {
      await navigate(page, group, name)
      await expect(page.getByRole('alert')).toHaveCount(0)
      await width(page)
    }
  await page.setViewportSize({ width: 320, height: 740 })
  await navigate(page, 'Công nợ & Thu chi', 'Công nợ phải thu')
  await width(page)
  await page.screenshot({
    path: info.outputPath('mobile-debt.png'),
    fullPage: true,
  })
  expect(errors).toEqual([])
})

test('Nhận phòng, bán minibar, chuyển phòng, gia hạn, ghi nợ OTA và thu nợ', async ({
  page,
  request,
}) => {
  const auth = await session(page)
  const headers = { Authorization: `Bearer ${auth.access_token}` }
  const services: Service[] = await (
    await request.get('/api/services', { headers })
  ).json()
  const water = services.find((s) => s.sku === 'WATER')!
  await page.locator('.roomTile.free').filter({ hasText: '203' }).click()
  await dialog(page).getByLabel('Mã đặt phòng').fill('WEB5B-STAY')
  await dialog(page)
    .getByLabel('Tên khách', { exact: true })
    .fill('SYNTHETIC OPERATIONS GUEST')
  await button(page, 'Tạo booking thủ công').click()
  await expect(dialog(page)).toContainText('1 booking đã sẵn sàng')
  await button(page, 'Xong').click()
  await page.getByRole('button', { name: /WEB5B-STAY/ }).click()
  await button(page, 'Dùng ảnh MRZ giả lập').click()
  await button(page, 'Đọc vùng MRZ').click()
  await expect(dialog(page).locator('.passportNumber mark')).toHaveCount(2)
  await dialog(page).getByLabel('Cách tính tiền phòng').selectOption('hourly')
  await button(page, 'Xác nhận check-in').click()
  await expect(button(page, 'In phiếu nhận phòng')).toBeVisible()
  await button(page, 'Đóng hồ sơ').click()
  await page.locator('.roomTile.in').filter({ hasText: '203' }).click()
  await button(page, 'Thêm dịch vụ / Minibar').click()
  await dialog(page).getByLabel('Mặt hàng').selectOption(water.id)
  await dialog(page).getByLabel('Số lượng').fill('2')
  await button(page, 'Xác nhận').click()
  await expect(dialog(page)).toHaveCount(0)
  const after: Service[] = await (
    await request.get('/api/services', { headers })
  ).json()
  expect(after.find((s) => s.id === water.id)?.stock).toBe(water.stock - 2)
  await page.locator('.roomTile.in').filter({ hasText: '203' }).click()
  await button(page, 'Gia hạn').click()
  const date = new Date(Date.now() + 7 * 3600000 + 4 * 86400000)
    .toISOString()
    .slice(0, 10)
  await dialog(page).getByLabel('Ngày trả mới').fill(date)
  await button(page, 'Xác nhận').click()
  await expect(dialog(page)).toHaveCount(0)
  await page.locator('.roomTile.in').filter({ hasText: '203' }).click()
  await button(page, 'Chuyển phòng').click()
  const rooms: Room[] = await (
    await request.get('/api/rooms', { headers })
  ).json()
  await dialog(page)
    .getByLabel('Phòng trống')
    .selectOption(rooms.find((r) => r.code === '304')!.id)
  await button(page, 'Xác nhận').click()
  await expect(dialog(page)).toHaveCount(0)
  await page.locator('.roomTile.in').filter({ hasText: '304' }).click()
  await button(page, 'Thanh toán & trả phòng').click()
  await expect(dialog(page)).toContainText('Theo giờ')
  await expect(dialog(page)).toContainText('Nước suối')
  await dialog(page).getByLabel('Thực thu tiền mặt').fill('20000')
  await dialog(page).getByLabel('Thực thu chuyển khoản').fill('10000')
  await dialog(page).getByLabel('Mã tài khoản').fill('QUAY5B')
  await dialog(page).getByLabel('Mã giao dịch').fill('GD5B-TEST')
  await dialog(page).getByLabel('Bên nợ').selectOption('ota')
  await dialog(page).getByLabel('Tên đại lý').fill('SYNTHETIC OTA')
  await dialog(page).getByRole('checkbox').check()
  const checkout = page.waitForResponse(
    (r) => r.url().endsWith('/checkout') && r.request().method() === 'POST',
  )
  await button(page, 'Xác nhận trả phòng').click()
  const invoice: Details = (await (await checkout).json()).invoice
  expect(invoice.header.mode).toBe('hourly')
  expect(invoice.header.transfers).toHaveLength(1)
  expect(invoice.service_vnd).toBe(2 * water.price_vnd)
  expect(invoice.paid_vnd).toBe(30000)
  expect(invoice.balance_vnd).toBe(invoice.total_vnd - 30000)
  await expect(dialog(page)).toContainText('SYNTHETIC OTA')
  await button(page, 'Thu tiền còn nợ').click()
  await button(page, 'Xác nhận thu').click()
  await expect(button(page, 'Thu tiền còn nợ')).toHaveCount(0)
  const paid: Details = await (
    await request.get(`/api/invoices/${invoice.id}`, { headers })
  ).json()
  expect(paid.balance_vnd).toBe(0)
  expect(paid.payments).toHaveLength(3)
  const exported = page.waitForEvent('download')
  await button(page, 'Xuất hóa đơn').click()
  expect((await exported).suggestedFilename()).toContain(invoice.id)
  await button(page, 'Đóng').click()
  await expect(
    page.locator('.roomTile.free').filter({ hasText: '304' }),
  ).toBeVisible()
})

test('Phân quyền thật và bàn giao chênh lệch tiền bằng đúng tài khoản người nhận', async ({
  page,
}) => {
  await switchUser(page, 'desk')
  await navigate(page, 'Nhân viên & Ca trực', 'Lịch sử giao tiền')
  await expect(
    page
      .getByRole('navigation', { name: 'Điều hướng chính' })
      .getByRole('button', { name: 'Quản lý nhân viên', exact: true }),
  ).toHaveCount(0)
  await button(page, 'Lập biên bản giao tiền').click()
  await dialog(page).getByLabel('Người nhận').selectOption({ label: 'manager' })
  await dialog(page).getByLabel('Nội dung').fill('SYNTHETIC 5B CASH HANDOVER')
  await dialog(page).getByLabel('Số giao (VND)').fill('100000')
  await button(page, 'Gửi biên bản').click()
  await expect(dialog(page)).toHaveCount(0)
  const row = page
    .getByRole('row')
    .filter({ hasText: 'SYNTHETIC 5B CASH HANDOVER' })
  await expect(row).toContainText('Đang chờ')
  await expect(row.getByRole('button', { name: 'Xác nhận nhận' })).toHaveCount(
    0,
  )
  await switchUser(page, 'manager')
  await navigate(page, 'Nhân viên & Ca trực', 'Lịch sử giao tiền')
  await row.getByRole('button', { name: 'Xác nhận nhận' }).click()
  await dialog(page).getByLabel('Thực nhận (VND)').fill('90000')
  await dialog(page).getByRole('button', { name: 'Xác nhận nhận', exact: true }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(row).toContainText('-10.000')
  await switchUser(page, 'linen')
  const staffNav = page.getByRole('navigation', { name: 'Điều hướng chính' })
  const staffGroup = staffNav.getByRole('button', {
    name: 'Nhân viên & Ca trực',
  })
  await expect(staffGroup).toBeVisible()
  if ((await staffGroup.getAttribute('aria-expanded')) !== 'true')
    await staffGroup.click()
  await expect(
    staffNav.getByRole('button', { name: 'Lịch sử giao tiền', exact: true }),
  ).toHaveCount(0)
  await expect(
    staffNav.getByRole('button', { name: 'Benchmark', exact: true }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Tạo booking', exact: true }),
  ).toHaveCount(0)
})
