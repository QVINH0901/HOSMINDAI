import { test, expect, type Page } from "@playwright/test";
import * as D from "../src/domain";
async function navigate(page: Page, group: string, item: string) {
  const nav = page.getByRole("navigation");
  if (item === "Sơ đồ phòng") {
    await nav.getByRole("button", { name: group, exact: true }).click();
    return;
  }
  if (!(await nav.getByRole("button", { name: item, exact: true }).isVisible()))
    await nav.getByRole("button", { name: group, exact: true }).click();
  await nav.getByRole("button", { name: item, exact: true }).click();
}
async function state(page: Page) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), D.KEY);
}
test("MRZ → minibar → QR → approval → checkout; data persists and image removed", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      !r
        .url()
        .startsWith(
          new URL(process.env.TEST_BASE_URL || "http://127.0.0.1:5199").origin,
        )
    )
      external.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Phòng 201", exact: true }).click();
  await page.getByRole("button", { name: "Nhận phòng + MRZ" }).click();
  await page.getByLabel("Ảnh đối chiếu").setInputFiles({
    name: "synthetic.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="green"/></svg>',
    ),
  });
  await expect(
    page.getByAltText("Ảnh giấy tờ đối chiếu tạm thời"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Chọn hộ chiếu mẫu" }).click();
  await expect(page.locator(".checks .green")).toHaveCount(4);
  await expect(page.locator("mark.ambiguous")).not.toHaveCount(0);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Xác nhận Check-in" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByAltText("Ảnh giấy tờ đối chiếu tạm thời")).toHaveCount(
    0,
  );
  await page.reload();
  await page.getByRole("button", { name: "Phòng 201", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "ERIKSSON ANNA MARIA", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Còn 11:59/)).toBeVisible();
  await page.getByRole("button", { name: "Thêm dịch vụ / Minibar" }).click();
  const form = page.getByRole("dialog", { name: "Thêm dịch vụ · Phòng 201" });
  await form
    .getByRole("combobox", { name: "Dịch vụ", exact: true })
    .selectOption("svc0");
  await form.getByLabel("Số lượng").fill("2");
  await form.getByRole("button", { name: "Lưu thay đổi" }).click();
  expect((await state(page)).services[0].stock).toBe(98);
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await navigate(page, "AI & Cổng khách", "Cổng khách QR");
  await page.getByLabel("Phòng của bạn").selectOption("r201");
  await page
    .getByLabel("Yêu cầu của khách")
    .fill("Thêm 2 khăn tắm và giảm giá 20%");
  await page.getByRole("button", { name: "Gửi yêu cầu", exact: true }).click();
  expect((await state(page)).tasks).toHaveLength(2);
  await navigate(page, "AI & Cổng khách", "Điều phối AI & SLA");
  await page.getByLabel("Chuyển vai trò").selectOption("reception");
  await expect(
    page.getByRole("button", { name: "Quản lý phê duyệt" }),
  ).toBeDisabled();
  await page.getByLabel("Chuyển vai trò").selectOption("manager");
  await page.getByRole("button", { name: "Quản lý phê duyệt" }).click();
  await expect(
    page.getByRole("button", { name: "Quản lý phê duyệt" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Xác nhận giao việc" })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Hoàn thành", exact: true })
    .first()
    .click();
  await navigate(page, "Sơ đồ Khách sạn", "Sơ đồ phòng");
  await page.getByRole("button", { name: "Phòng 201", exact: true }).click();
  await page.getByRole("button", { name: "Thanh toán & Trả phòng" }).click();
  await page
    .getByRole("dialog", { name: "Thanh toán & Trả phòng 201" })
    .getByRole("button", { name: "Lưu thay đổi" })
    .click();
  await expect(page.locator(".print-sheet")).toBeVisible();
  await expect(
    page.locator(".print-sheet").getByText("Nước suối", { exact: true }),
  ).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất CSV", exact: true }).click();
  expect((await dl).suggestedFilename()).toBe("hoa-don.csv");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".sidebar")).toBeHidden();
  await expect(page.locator(".print-controls")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.reload();
  const s = await state(page);
  expect(s.rooms.find((r: D.Room) => r.code === "201").status).toBe("dirty");
  expect(s.invoices).toHaveLength(2);
  expect(
    s.invoices
      .at(-1)
      .lines.filter((l: D.BillLine) => l.kind === "service")
      .reduce((total: number, l: D.BillLine) => total + l.total, 0),
  ).toBe(20000);
  expect(external).toEqual([]);
  expect(JSON.stringify(s)).not.toContain("blob:");
});
test("CSV import atomic, benchmark exports and role guard", async ({
  page,
}) => {
  await page.goto("/");
  await navigate(page, "Khách hàng", "Đặt phòng & Import CSV");
  const before = await state(page);
  const future = D.day(Date.now() + 5 * 86400000),
    end = D.day(Date.now() + 6 * 86400000);
  await page.locator("input[type=file][accept*=csv]").setInputFiles({
    name: "bad.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `room,name,arrival,departure\n201,TEST,${future},${end}\n999,NO,${future},${end}`,
    ),
  });
  await expect(page.getByRole("status")).toContainText("phòng không tồn tại");
  expect((await state(page)).bookings).toHaveLength(before.bookings.length);
  await page.locator("input[type=file][accept*=csv]").setInputFiles({
    name: "good.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(D.bookingCSV(before)),
  });
  await expect(page.getByRole("status")).toContainText("Đã nhập");
  expect((await state(page)).bookings).toHaveLength(
    before.bookings.length + 10,
  );
  await navigate(page, "AI & Cổng khách", "Benchmark Dashboard");
  await page.getByRole("button", { name: "Chạy 50 MRZ mẫu" }).click();
  await page.getByRole("button", { name: "Chạy 200 câu mẫu" }).click();
  await expect(page.locator(".benchmark-score")).toHaveCount(2);
  expect((await state(page)).benchmarks).toHaveLength(2);
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất báo cáo CSV" }).click();
  expect((await dl).suggestedFilename()).toContain("benchmark");
  await page.getByLabel("Chuyển vai trò").selectOption("staff");
  await expect(
    page.getByRole("heading", { name: "Sơ đồ khách sạn", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Phòng 201", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Nhận phòng + MRZ" }),
  ).toBeDisabled();
});
test("mobile navigation and management CRUD persistence", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".sidebar")).not.toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.getByRole("button", { name: "Mở menu" }).click();
  await navigate(page, "Dịch vụ & Kho", "Dịch vụ / Minibar");
  await page.getByRole("button", { name: "Thêm mới", exact: true }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Tên dịch vụ").fill("Bánh quy TEST");
  await form.getByLabel("Giá bán").fill("12000");
  await form.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Bánh quy TEST", { exact: true })).toBeVisible();
  await page.reload();
  expect(
    (await state(page)).services.some(
      (x: D.Service) => x.name === "Bánh quy TEST",
    ),
  ).toBe(true);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  );
  expect(overflow).toBe(false);
});
test("all management screens render without browser errors or missing assets", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  page.on("requestfailed", (request) =>
    errors.push(`${request.url()} ${request.failure()?.errorText}`),
  );
  await page.goto("/");
  const screens: [string, string[]][] = [
    ["Khách sạn", ["Thông tin cơ sở", "Lầu / Tầng & Phòng", "Nhật ký sử dụng"]],
    [
      "Loại phòng & Bảng giá",
      ["Loại phòng", "Bảng giá linh hoạt", "Cài đặt & Mẫu in"],
    ],
    ["Dịch vụ & Kho", ["Dịch vụ / Minibar", "Nhập kho", "Dịch vụ đã bán"]],
    ["Công nợ & Thu/Chi", ["Phiếu thu", "Phiếu chi", "Công nợ & Hóa đơn nợ"]],
    [
      "Doanh thu & Thống kê",
      [
        "Tổng quan doanh thu",
        "Doanh thu hóa đơn",
        "Kiểm tra tài khoản",
        "Dọn phòng & Bảo trì",
      ],
    ],
    [
      "Khách hàng",
      [
        "Khách đang ở",
        "Đặt phòng & Import CSV",
        "Khách theo ngày",
        "Đồ để quên",
        "Danh bạ lưu trú",
      ],
    ],
    [
      "Nhân viên & Ca trực",
      ["Nhân viên", "Nhóm phân quyền", "Lịch sử giao ca", "Lịch sử giao tiền"],
    ],
    [
      "AI & Cổng khách",
      [
        "Điều phối AI & SLA",
        "Cổng khách QR",
        "Benchmark Dashboard",
        "Hỗ trợ / Hướng dẫn",
      ],
    ],
  ];
  for (const [group, items] of screens)
    for (const item of items) {
      await navigate(page, group, item);
      await expect(page.locator("main h1")).toHaveText(item);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      ).toBe(false);
    }
  expect(errors).toEqual([]);
});
test("editing a room rate preserves deliberately configured zero amounts", async ({
  page,
}) => {
  await page.goto("/");
  await navigate(page, "Loại phòng & Bảng giá", "Loại phòng");
  const row = page.getByRole("row").filter({ hasText: "Tiêu chuẩn" });
  await row.getByRole("button", { name: "Sửa", exact: true }).click();
  for (const label of [
    "Giá ngày (VND)",
    "Giá gói 2 giờ (VND)",
    "Giá qua đêm (VND)",
    "Phụ thu mỗi giờ",
  ])
    await page.getByLabel(label, { exact: true }).fill("0");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await page.reload();
  await navigate(page, "Loại phòng & Bảng giá", "Loại phòng");
  await row.getByRole("button", { name: "Sửa", exact: true }).click();
  for (const label of [
    "Giá ngày (VND)",
    "Giá gói 2 giờ (VND)",
    "Giá qua đêm (VND)",
    "Phụ thu mỗi giờ",
  ])
    await expect(page.getByLabel(label, { exact: true })).toHaveValue("0");
});
test("domain safety: checksums, strict finance locks, stock, SLA escalation and CSV safety", () => {
  const s = D.seed();
  expect(D.parseMRZ(D.SAMPLE_MRZ).valid).toBe(true);
  const invalid = D.SAMPLE_MRZ.slice(0, -1) + "0";
  expect(D.parseMRZ(invalid).valid).toBe(false);
  expect(() => D.addService(s, "staff", "sample-stay", "svc0", 1)).toThrow();
  expect(() =>
    D.addService(s, "manager", "sample-stay", "svc0", 101),
  ).toThrow();
  const old = JSON.stringify(s.vouchers);
  D.sendRequest(s, "manager", "r301", "Thêm khăn và hoàn tiền");
  const t = s.tasks.find((x) => x.category === "refund")!;
  expect(t.status).toBe("approval");
  expect(() => D.taskAction(s, "reception", t.id, "approve")).toThrow();
  expect(() => D.taskAction(s, "manager", t.id, "assign")).toThrow();
  D.taskAction(s, "manager", t.id, "approve");
  expect(JSON.stringify(s.vouchers)).toBe(old);
  t.due = Date.now() - 1000;
  expect(D.monitor(s)).toBe(true);
  expect(t.escalatedAt).toBeTruthy();
  expect(D.monitor(s)).toBe(false);
  expect(D.classify("Có khói và xin thêm khăn")).toEqual([
    { category: "emergency", text: "Có khói và xin thêm khăn" },
  ]);
  expect(D.csv([["=2+2"]])).toContain("'=2+2");
  D.addService(s, "manager", "sample-stay", "svc0", 2);
  s.services[0].name = "Nước suối đã đổi tên";
  const lines = D.bill(s.stays.find((stay) => stay.id === "sample-stay")!);
  expect(
    lines
      .filter((line) => line.kind === "service")
      .reduce((total, line) => total + line.total, 0),
  ).toBe(20000);
  expect(
    s.invoices[0].lines
      .filter((line) => line.kind === "service")
      .reduce((total, line) => total + line.total, 0),
  ).toBe(20000);
  D.validateState(s);
});
