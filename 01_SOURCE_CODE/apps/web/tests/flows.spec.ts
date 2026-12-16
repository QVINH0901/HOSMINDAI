import { readFile } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'

const mobile = { width: 390, height: 844 }
const button = (root: Page | Locator, name: string) =>
  root.getByRole('button', { name, exact: true })
const navigation = (page: Page) =>
  page.getByRole('navigation', { name: 'Điều hướng chính' })
const dispatch = (page: Page) =>
  navigation(page)
    .getByRole('button', { name: /Điều phối & SLA/ })
    .click()

async function switchUser(page: Page, username: string) {
  const role = page.getByLabel('Chuyển tài khoản demo')
  await role.selectOption(username)
  await expect(role).toHaveValue(username)
}

async function download(page: Page, trigger: Locator) {
  const event = page.waitForEvent('download')
  await trigger.click()
  return readFile(await (await event).path(), 'utf8')
}

async function checkWidth(page: Page) {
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

test('Lễ tân tạo đơn thủ công và xem trước tệp trước khi nhập', async ({
  page,
}) => {
  const modal = page.getByRole('dialog')
  await button(page, 'Tạo booking').click()
  await modal.getByLabel('Mã đặt phòng').fill('WALKIN-WEB-701')
  await modal.getByLabel('Tên khách').fill('SAMPLE GUEST')
  await modal.getByLabel('Số phòng').fill('701')
  await button(modal, 'Tạo booking thủ công').click()
  await expect(modal).toContainText('1 booking đã sẵn sàng')
  await button(modal, 'Xong').click()
  const sample = await download(
    page,
    page.getByRole('link', { name: 'Tải CSV mẫu' }),
  )
  expect(sample.trim().split('\n')).toHaveLength(11)
  await button(page, 'Import Booking CSV/XLSX').click()
  // Use different rooms so the test is independent of the demo's arrival date.
  const csv = sample.replace(/,([34]\d\d),2027-/g, ',9$1,2027-')
  await modal.locator('input[type=file]').setInputFiles({
    name: 'arrivals.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  })
  await button(modal, 'Kiểm tra và xem trước').click()
  await modal.getByRole('button', { name: /Xác nhận nhập 10/ }).click()
  await expect(modal).toContainText('10 booking đã sẵn sàng')
  await button(modal, 'Xong').click()
  await checkWidth(page)
})

test('Đọc MRZ, xác nhận, xuất CSV và gửi yêu cầu qua QR trên điện thoại', async ({
  page,
  browser,
}) => {
  const modal = page.getByRole('dialog')
  await page.getByRole('button', { name: /WEB-302/ }).click()
  await button(modal, 'Dùng ảnh MRZ giả lập').click()
  await button(modal, 'Đọc vùng MRZ').click()
  await expect(modal.locator('.passportNumber mark')).toHaveText(['L', 'C'])
  await expect(modal.locator('.capturePreview')).toBeVisible()
  await button(modal, 'Xác nhận check-in').click()
  await expect(modal.locator('.timer')).toHaveText(/^(11:59:\d{2}|12:00:00)$/)
  await expect(modal.locator('.capturePreview')).toHaveCount(0)
  await expect(modal.locator('.qrCanvas svg')).toBeVisible()
  expect(
    await download(page, button(modal, 'Xuất dữ liệu khai báo')),
  ).toContain('Họ tên')
  await button(modal, 'Đóng hồ sơ').click()
  await page.locator('.roomTile.in').filter({ hasText: '302' }).click()
  const href = await modal
    .getByRole('link', { name: 'Mở cổng khách phòng 302' })
    .getAttribute('href')
  // A new browser context has no staff session or shared localStorage.
  const guest = await browser.newPage({ viewport: mobile })
  try {
    await guest.goto(new URL(href!, page.url()).href)
    await expect(guest.getByText('Đã kết nối')).toBeVisible()
    await button(guest, 'Đổi ngôn ngữ').click()
    await button(guest, 'Drinking water').click()
    await button(guest, 'Send request').click()
    await expect(guest.locator('.guestTask')).toContainText('Drinking water')
    await button(guest, 'Đổi ngôn ngữ').click()
    await guest
      .getByRole('textbox')
      .fill('Máy lạnh kêu to, cho mình thêm 2 khăn tắm')
    await button(guest, 'Gửi yêu cầu').click()
    await expect(guest.locator('.guestTask')).toHaveCount(3)
    await guest.getByRole('textbox').fill('Có khói ở hành lang')
    await button(guest, 'Gửi yêu cầu').click()
    await expect(guest.locator('.guestFlash.red')).toContainText(
      'Đã bật cảnh báo đỏ',
    )
    await checkWidth(guest)
    await button(modal, 'Thanh toán & trả phòng').click()
    await modal
      .getByRole('checkbox', {
        name: 'Đã đối chiếu số tiền thực nhận và công nợ',
      })
      .check()
    await button(modal, 'Xác nhận trả phòng').click()
    await expect(
      modal.getByRole('heading', { name: 'Hóa đơn · Phòng 302', exact: true }),
    ).toBeVisible()
    await expect(button(modal, 'In hóa đơn')).toBeVisible()
    await button(modal, 'Đóng').click()
    await guest.reload()
    await expect(guest.getByText('Mã lưu trú không hợp lệ')).toBeVisible()
  } finally {
    await guest.close()
  }
})

test('Nhật ký ba Agent, giao việc theo vai trò và duyệt cấp 3', async ({
  page,
}) => {
  const modal = page.getByRole('dialog')
  await dispatch(page)
  await page
    .locator('.traceRow')
    .filter({ hasText: 'Phòng 301 · Máy lạnh kêu to' })
    .click()
  for (const agent of ['Agent 1', 'Agent 2', 'Agent 3'])
    await expect(modal).toContainText(agent)
  await button(modal, 'Đóng').click()
  await switchUser(page, 'desk')
  await dispatch(page)
  const refund = page.locator('.taskCard').filter({ hasText: 'Phòng 403' })
  await expect(refund.getByText('Chỉ tài khoản quản lý')).toBeVisible()
  await expect(button(refund, 'Phê duyệt và giao việc')).toHaveCount(0)
  await expect(page.locator('.managerQueue')).toHaveCount(0)
  const towels = page
    .locator('.taskCard')
    .filter({ hasText: 'Thêm khăn' })
    .filter({ hasText: 'Phòng 301' })
  await towels
    .getByRole('combobox')
    .selectOption({ label: 'linen · Buồng phòng' })
  await button(towels, 'Giao việc').click()
  await expect(towels.locator('.taskState')).toHaveText('Đã giao')
  await switchUser(page, 'linen')
  await button(towels, 'Bắt đầu').click()
  await button(towels, 'Báo hoàn tất').click()
  await expect(towels.locator('.deadlineTimer')).toHaveText('Đã báo xong')
  await switchUser(page, 'manager')
  await dispatch(page)
  await button(towels, 'Xác nhận').click()
  await expect(towels).toHaveCount(0)
  await page
    .locator('.managerQueue button')
    .filter({ hasText: 'Phòng 403' })
    .click()
  await button(modal, 'Phê duyệt và giao việc').click()
  await expect(modal).toContainText('Không còn việc Cấp 3')
})

test('Benchmark trên màn hình hẹp, tải CSV và JSON', async ({ page }) => {
  await page.setViewportSize(mobile)
  const nav = page.getByRole('navigation', { name: 'Điều hướng di động' })
  await button(nav, 'Benchmark').click()
  const cards = page.locator('.benchLaunchGrid article')
  await button(
    cards.filter({ hasText: 'Yêu cầu dịch vụ' }),
    'Chạy bộ mẫu',
  ).click()
  await expect(
    page.getByRole('heading', { name: 'Độ chính xác phân loại' }),
  ).toBeVisible()
  expect(await download(page, button(page, 'Tải CSV'))).toContain(
    'synthetic_demo',
  )
  await button(
    cards.filter({ hasText: 'Quét vùng hộ chiếu MRZ' }),
    'Chạy bộ mẫu',
  ).click()
  await expect(
    page.getByRole('heading', { name: 'Độ chính xác nhận dạng' }),
  ).toBeVisible()
  const json = await download(page, button(page, 'Tải JSON').first())
  expect(JSON.parse(json)).toMatchObject({
    source: 'synthetic_demo',
    kind: 'mrz',
  })
  const experimentCsv = await download(
    page,
    button(page, 'Xuất dữ liệu thống kê thử nghiệm (CSV)'),
  )
  expect(experimentCsv).toContain('Thời gian xử lý (ms)')
  expect(experimentCsv).toContain('benchmark_mrz')
  expect(experimentCsv).toContain('synthetic_demo')
  expect(experimentCsv).not.toContain('L898902C3')
  await checkWidth(page)
})
