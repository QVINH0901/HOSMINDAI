export type Role = "manager" | "reception" | "staff";
export type Mode = "daily" | "hourly" | "overnight";
export type RoomStatus =
  "available" | "occupied" | "reserved" | "dirty" | "maintenance";
export interface Floor {
  id: string;
  name: string;
  number: number;
}
export interface RoomType {
  id: string;
  name: string;
  capacity: number;
  daily: number;
  hourly: number;
  overnight: number;
  overtime: number;
  weekend: number;
}
export interface Room {
  id: string;
  code: string;
  floorId: string;
  typeId: string;
  status: RoomStatus;
}
export interface Service {
  id: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
  tracked: boolean;
}
export interface Booking {
  id: string;
  roomId: string;
  name: string;
  phone: string;
  arrival: string;
  departure: string;
  status: "reserved" | "checked_in" | "cancelled" | "checked_out";
  source: string;
}
export interface Sale {
  id: string;
  serviceId: string;
  name: string;
  quantity: number;
  price: number;
  at: number;
}
export interface Stay {
  id: string;
  roomId: string;
  bookingId?: string;
  name: string;
  document: string;
  nationality: string;
  birth: string;
  sex: string;
  expiry: string;
  mode: Mode;
  rate: RoomType;
  start: number;
  plannedEnd: number;
  due: number;
  declaredAt?: number;
  end?: number;
  sales: Sale[];
  scanMs: number;
  editedFields: number;
  totalFields: number;
  origin: "sample" | "entered";
  moves: string[];
}
export interface Invoice {
  id: string;
  stayId: string;
  name: string;
  room: string;
  created: number;
  lines: BillLine[];
  total: number;
}
export interface BillLine {
  kind?: "room" | "service";
  name: string;
  quantity: number;
  price: number;
  total: number;
}
export interface Voucher {
  id: string;
  kind: "income" | "expense";
  amount: number;
  method: "cash" | "transfer";
  note: string;
  at: number;
  invoiceId?: string;
}
export interface Staff {
  id: string;
  name: string;
  role: Role;
  department: string;
  start: number;
  end: number;
  active: boolean;
}
export interface Lost {
  id: string;
  roomId: string;
  description: string;
  storage: string;
  found: number;
  returnedAt?: number;
  receiver?: string;
}
export interface Handover {
  id: string;
  kind: "shift" | "cash";
  sender: string;
  receiver: string;
  note: string;
  amount: number;
  at: number;
  acceptedAt?: number;
}
export interface Work {
  id: string;
  roomId: string;
  kind: "cleaning" | "maintenance";
  note: string;
  assigned: string;
  scheduled: number;
  completedAt?: number;
}
export interface Task {
  id: string;
  roomId: string;
  text: string;
  category: string;
  risk: number;
  department: string;
  assignee: string;
  created: number;
  due: number;
  status: "approval" | "proposed" | "assigned" | "done" | "rejected";
  approvedBy?: string;
  doneAt?: number;
  agentMs: number;
  emergency: boolean;
  escalatedAt?: number;
  logs: string[];
}
export interface Benchmark {
  id: string;
  kind: "MRZ" | "Agent";
  correct: number;
  total: number;
  ms: number;
  at: number;
  details: {
    input: string;
    expected: string;
    actual: string;
    correct: boolean;
    ms: number;
  }[];
}
export interface Audit {
  id: string;
  at: number;
  actor: string;
  action: string;
}
export interface State {
  version: 3;
  revision: number;
  updatedAt: number;
  hotel: { name: string; address: string; phone: string; invoiceNote: string };
  floors: Floor[];
  types: RoomType[];
  rooms: Room[];
  services: Service[];
  bookings: Booking[];
  stays: Stay[];
  invoices: Invoice[];
  vouchers: Voucher[];
  staff: Staff[];
  lost: Lost[];
  handovers: Handover[];
  works: Work[];
  tasks: Task[];
  benchmarks: Benchmark[];
  audit: Audit[];
}
export const KEY = "hosmind.standalone.v3";
export const roles: Record<Role, string> = {
  manager: "Quản lý",
  reception: "Lễ tân",
  staff: "Buồng phòng / Kỹ thuật",
};
export const statuses: Record<RoomStatus, string> = {
  available: "Trống",
  occupied: "Đang ở",
  reserved: "Đặt trước",
  dirty: "Chờ dọn",
  maintenance: "Bảo trì",
};
export const modeNames: Record<Mode, string> = {
  daily: "Theo ngày",
  hourly: "Theo giờ",
  overnight: "Qua đêm",
};
export const money = (n: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
export const dt = (n: number) => new Date(n).toLocaleString("vi-VN");
export const day = (n = Date.now()) =>
  new Date(n).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
export const uid = () => crypto.randomUUID();
export const clone = <T>(v: T): T => structuredClone(v);
export function need(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
export function desk(role: Role) {
  need(role !== "staff", "Cần quyền Lễ tân hoặc Quản lý.");
}
export function manager(role: Role) {
  need(role === "manager", "Chỉ Quản lý được thực hiện thao tác này.");
}
export function positive(value: number, zero = false) {
  need(
    Number.isSafeInteger(value) && (zero ? value >= 0 : value > 0),
    "Số tiền / số lượng phải là số nguyên hợp lệ.",
  );
  return value;
}
export function audit(s: State, role: Role, action: string) {
  s.audit.unshift({ id: uid(), at: Date.now(), actor: roles[role], action });
}
export function onShift(p: Staff) {
  const hour =
    Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        hour12: false,
      }).format(Date.now()),
    ) % 24;
  return (
    p.active &&
    (p.start === p.end ||
      (p.start < p.end
        ? hour >= p.start && hour < p.end
        : hour >= p.start || hour < p.end))
  );
}
export function seed(): State {
  const now = Date.now();
  const floors = [2, 3, 4].map((n) => ({
    id: `f${n}`,
    name: `Tầng ${n}`,
    number: n,
  }));
  const types: RoomType[] = [
    {
      id: "standard",
      name: "Tiêu chuẩn",
      capacity: 2,
      daily: 500000,
      hourly: 100000,
      overnight: 300000,
      overtime: 50000,
      weekend: 10,
    },
    {
      id: "family",
      name: "Gia đình",
      capacity: 4,
      daily: 800000,
      hourly: 160000,
      overnight: 480000,
      overtime: 50000,
      weekend: 10,
    },
  ];
  const rooms: Room[] = floors.flatMap((f) =>
    Array.from({ length: 5 }, (_, i) => ({
      id: `r${f.number}0${i + 1}`,
      code: `${f.number}0${i + 1}`,
      floorId: f.id,
      typeId: i >= 3 ? "family" : "standard",
      status: "available" as RoomStatus,
    })),
  );
  const items: [string, string, number, number][] = [
    ["Nước suối", "chai", 10000, 100],
    ["Nước ngọt", "lon", 25000, 50],
    ["Trà đóng chai", "chai", 20000, 36],
    ["Cà phê", "gói", 15000, 50],
    ["Mì ly", "ly", 25000, 30],
    ["Khoai tây lát", "gói", 35000, 20],
    ["Hạt điều", "hộp", 45000, 20],
    ["Sữa tươi", "hộp", 20000, 15],
    ["Giặt ủi", "kg", 40000, 0],
    ["Ăn sáng", "suất", 75000, 0],
  ];
  const s: State = {
    version: 3,
    revision: 0,
    updatedAt: now,
    hotel: {
      name: "HOSMIND Demo Hotel",
      address: "Cơ sở minh họa · dữ liệu giả lập",
      phone: "0000000000",
      invoiceNote:
        "Cảm ơn quý khách. Phiếu nội bộ, không thay thế hóa đơn điện tử.",
    },
    floors,
    types,
    rooms,
    services: items.map(([name, unit, price, stock], i) => ({
      id: `svc${i}`,
      name,
      unit,
      price,
      stock,
      tracked: stock > 0,
    })),
    bookings: [],
    stays: [],
    invoices: [],
    vouchers: [],
    staff: [
      {
        id: "manager",
        name: "Minh · Quản lý mẫu",
        role: "manager",
        department: "management",
        start: 0,
        end: 24,
        active: true,
      },
      {
        id: "desk",
        name: "An · Lễ tân mẫu",
        role: "reception",
        department: "reception",
        start: 0,
        end: 24,
        active: true,
      },
      {
        id: "linen",
        name: "Linh · Buồng phòng mẫu",
        role: "staff",
        department: "housekeeping",
        start: 0,
        end: 24,
        active: true,
      },
      {
        id: "tech",
        name: "Nam · Kỹ thuật mẫu",
        role: "staff",
        department: "engineering",
        start: 0,
        end: 24,
        active: true,
      },
    ],
    lost: [
      {
        id: uid(),
        roomId: "r302",
        description: "Ô màu xanh (mẫu)",
        storage: "Tủ A",
        found: now - 86400000,
      },
    ],
    handovers: [
      {
        id: uid(),
        kind: "shift",
        sender: "desk",
        receiver: "manager",
        note: "Bàn giao mẫu: kiểm tra minibar tầng 3",
        amount: 0,
        at: now - 86400000,
        acceptedAt: now - 86300000,
      },
    ],
    works: [
      {
        id: uid(),
        roomId: "r305",
        kind: "maintenance",
        note: "Vệ sinh lưới lọc máy lạnh (mẫu)",
        assigned: "tech",
        scheduled: now + 86400000,
      },
    ],
    tasks: [],
    benchmarks: [],
    audit: [
      {
        id: uid(),
        at: now,
        actor: "Hệ thống",
        action: "Khởi tạo dữ liệu giả lập: 15 phòng / 3 tầng / 10 dịch vụ",
      },
    ],
  };
  const occupied = s.rooms.find((r) => r.code === "301")!;
  occupied.status = "occupied";
  s.stays.push({
    id: "sample-stay",
    roomId: occupied.id,
    name: "KHÁCH MẪU A",
    document: "SAMPLE-001",
    nationality: "UTO",
    birth: "1990-01-01",
    sex: "X",
    expiry: "2035-01-01",
    mode: "daily",
    rate: clone(types[0]),
    start: now - 7200000,
    plannedEnd: now + 86400000,
    due: now + 36000000,
    sales: [],
    scanMs: 0,
    editedFields: 0,
    totalFields: 6,
    origin: "sample",
    moves: [],
  });
  s.rooms.find((r) => r.code === "202")!.status = "dirty";
  s.rooms.find((r) => r.code === "405")!.status = "maintenance";
  s.bookings.push({
    id: "sample-booking",
    roomId: "r303",
    name: "KHÁCH ĐẶT MẪU B",
    phone: "",
    arrival: day(now),
    departure: day(now + 86400000),
    status: "reserved",
    source: "Mẫu",
  });
  refreshRooms(s);
  const invoice: Invoice = {
    id: "HD-MAU-001",
    stayId: "closed-sample",
    name: "KHÁCH MẪU C",
    room: "201",
    created: now - 86400000,
    lines: [
      {
        kind: "room",
        name: "Tiền phòng mẫu",
        quantity: 1,
        price: 500000,
        total: 500000,
      },
      {
        kind: "service",
        name: "Nước suối mẫu",
        quantity: 2,
        price: 10000,
        total: 20000,
      },
    ],
    total: 520000,
  };
  s.invoices.push(invoice);
  s.vouchers.push({
    id: uid(),
    kind: "income",
    amount: 400000,
    method: "transfer",
    note: "Thanh toán mẫu một phần",
    at: invoice.created,
    invoiceId: invoice.id,
  });
  return s;
}
export function validateState(v: unknown): State {
  need(v && typeof v === "object", "Tệp sao lưu không hợp lệ.");
  const s = v as State;
  need(s.version === 3, "Sai phiên bản dữ liệu.");
  for (const k of [
    "floors",
    "types",
    "rooms",
    "services",
    "bookings",
    "stays",
    "invoices",
    "vouchers",
    "staff",
    "lost",
    "handovers",
    "works",
    "tasks",
    "benchmarks",
    "audit",
  ] as const) {
    need(Array.isArray(s[k]), `Thiếu danh sách ${k}`);
    const ids = s[k].map((v) => v.id);
    need(
      ids.every((x) => typeof x === "string") &&
        new Set(ids).size === ids.length,
      `Trùng mã trong ${k}`,
    );
  }
  need(
    s.hotel && typeof s.hotel.name === "string" && Number.isFinite(s.revision),
    "Thiếu cấu hình khách sạn.",
  );
  for (const r of s.rooms) {
    need(
      s.floors.some((f) => f.id === r.floorId) &&
        s.types.some((t) => t.id === r.typeId) &&
        r.status in statuses,
      "Liên kết phòng không hợp lệ.",
    );
  }
  need(
    new Set(s.rooms.map((r) => r.code)).size === s.rooms.length,
    "Trùng số phòng.",
  );
  for (const t of s.types)
    for (const k of [
      "daily",
      "hourly",
      "overnight",
      "overtime",
      "weekend",
    ] as const)
      positive(t[k], true);
  for (const a of s.services) {
    positive(a.stock, true);
    positive(a.price, true);
  }
  for (const a of s.stays) {
    need(
      s.rooms.some((r) => r.id === a.roomId) &&
        a.rate &&
        Number.isFinite(a.start) &&
        Number.isFinite(a.due),
      "Lượt ở bị lỗi.",
    );
    need(
      typeof a.name === "string" &&
        Array.isArray(a.sales) &&
        Array.isArray(a.moves),
      "Thiếu dữ liệu lưu trú.",
    );
    for (const x of a.sales) {
      positive(x.quantity);
      positive(x.price, true);
    }
  }
  const live = s.stays.filter((x) => !x.end).map((x) => x.roomId);
  need(new Set(live).size === live.length, "Một phòng có nhiều lượt ở.");
  for (const i of s.invoices) {
    positive(i.total, true);
    need(
      Array.isArray(i.lines) &&
        i.lines.reduce((a, x) => a + x.total, 0) === i.total,
      "Tổng hóa đơn không khớp.",
    );
  }
  for (const v of s.vouchers) {
    positive(v.amount);
    need(
      ["income", "expense"].includes(v.kind) &&
        ["cash", "transfer"].includes(v.method),
      "Phiếu thu chi không hợp lệ.",
    );
    if (v.invoiceId)
      need(
        s.invoices.some((i) => i.id === v.invoiceId),
        "Phiếu thu không có hóa đơn.",
      );
  }
  for (const p of s.staff)
    need(
      p.role in roles &&
        typeof p.active === "boolean" &&
        p.start >= 0 &&
        p.start <= 23 &&
        p.end >= 0 &&
        p.end <= 24,
      "Nhân viên / ca trực không hợp lệ.",
    );
  for (const t of s.tasks)
    need(
      s.rooms.some((r) => r.id === t.roomId) &&
        Number.isFinite(t.due) &&
        Array.isArray(t.logs),
      "Công việc không hợp lệ.",
    );
  for (const b of s.bookings)
    need(
      s.rooms.some((r) => r.id === b.roomId) &&
        /^\d{4}-\d{2}-\d{2}$/.test(b.arrival) &&
        b.departure > b.arrival,
      "Booking không hợp lệ.",
    );
  for (const w of s.works)
    need(
      s.rooms.some((r) => r.id === w.roomId) && Number.isFinite(w.scheduled),
      "Lịch công việc không hợp lệ.",
    );
  for (const l of s.lost)
    need(
      s.rooms.some((r) => r.id === l.roomId) &&
        typeof l.description === "string",
      "Đồ để quên không hợp lệ.",
    );
  return s;
}
export function refreshRooms(s: State) {
  for (const r of s.rooms) {
    if (s.stays.some((x) => x.roomId === r.id && !x.end)) r.status = "occupied";
    else if (["available", "reserved", "occupied"].includes(r.status))
      r.status = s.bookings.some(
        (b) =>
          b.roomId === r.id &&
          b.status === "reserved" &&
          b.arrival <= day() &&
          b.departure > day(),
      )
        ? "reserved"
        : "available";
  }
}
export const activeStay = (s: State, id: string) =>
  s.stays.find((x) => x.roomId === id && !x.end);
export function reserve(
  s: State,
  role: Role,
  b: Omit<Booking, "id" | "status">,
) {
  desk(role);
  need(b.name.trim(), "Cần tên khách.");
  need(
    s.rooms.some((r) => r.id === b.roomId),
    "Phòng không tồn tại.",
  );
  need(
    /^\d{4}-\d{2}-\d{2}$/.test(b.arrival) && b.departure > b.arrival,
    "Ngày trả phải sau ngày đến.",
  );
  need(
    !s.bookings.some(
      (x) =>
        x.roomId === b.roomId &&
        ["reserved", "checked_in"].includes(x.status) &&
        x.arrival < b.departure &&
        x.departure > b.arrival,
    ),
    "Booking trùng khoảng ngày.",
  );
  const stay = activeStay(s, b.roomId);
  need(
    !stay ||
      stay.plannedEnd <= new Date(`${b.arrival}T14:00:00+07:00`).getTime(),
    "Phòng đang ở trùng ngày đặt.",
  );
  s.bookings.push({ ...b, id: uid(), status: "reserved" });
  refreshRooms(s);
  audit(
    s,
    role,
    `Đặt phòng ${s.rooms.find((r) => r.id === b.roomId)!.code}: ${b.name}`,
  );
}
export function checkIn(
  s: State,
  role: Role,
  roomId: string,
  fields: Identity,
  mode: Mode,
  started: number,
  edited: number,
  origin: "sample" | "entered",
  bookingId?: string,
) {
  desk(role);
  const r = s.rooms.find((x) => x.id === roomId);
  need(
    r && ["available", "reserved"].includes(r.status),
    "Phòng chưa sẵn sàng nhận khách.",
  );
  need(
    fields.name.trim() && fields.document.trim(),
    "Cần tên và số giấy tờ đã đối chiếu.",
  );
  const booking = bookingId
    ? s.bookings.find(
        (x) =>
          x.id === bookingId && x.roomId === roomId && x.status === "reserved",
      )
    : undefined;
  need(!bookingId || booking, "Booking không hợp lệ.");
  const now = Date.now();
  const plannedEnd = booking
    ? new Date(`${booking.departure}T12:00:00+07:00`).getTime()
    : now + 86400000;
  need(
    !s.bookings.some(
      (b) =>
        b.roomId === roomId &&
        b.id !== bookingId &&
        b.status === "reserved" &&
        new Date(`${b.arrival}T14:00:00+07:00`).getTime() < plannedEnd &&
        new Date(`${b.departure}T12:00:00+07:00`).getTime() > now,
    ),
    "Trùng booking; hãy chọn đúng booking hoặc phòng khác.",
  );
  s.stays.push({
    id: uid(),
    roomId,
    ...fields,
    mode,
    rate: clone(s.types.find((t) => t.id === r.typeId)!),
    start: now,
    plannedEnd,
    due: now + 43200000,
    sales: [],
    scanMs: now - started,
    editedFields: edited,
    totalFields: 6,
    origin,
    bookingId,
    moves: [],
  });
  if (booking) booking.status = "checked_in";
  r.status = "occupied";
  audit(
    s,
    role,
    `Xác nhận nhận phòng ${r.code}; hẹn khai báo nội bộ sau 12 giờ; ảnh chỉ giữ trong bộ nhớ tạm và đã xóa.`,
  );
}
export function addService(
  s: State,
  role: Role,
  stayId: string,
  serviceId: string,
  quantity: number,
) {
  desk(role);
  positive(quantity);
  const stay = s.stays.find((x) => x.id === stayId && !x.end);
  const item = s.services.find((x) => x.id === serviceId);
  need(stay && item, "Lượt ở / dịch vụ không hợp lệ.");
  need(!item.tracked || item.stock >= quantity, "Không đủ tồn kho.");
  if (item.tracked) item.stock -= quantity;
  stay.sales.push({
    id: uid(),
    serviceId,
    name: item.name,
    price: item.price,
    quantity,
    at: Date.now(),
  });
  audit(s, role, `Thêm ${quantity} ${item.unit} ${item.name}; đã cập nhật kho`);
}
function vnParts(ms: number) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(ms);
  const get = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  return {
    y: get("year"),
    m: get("month"),
    d: get("day"),
    h: get("hour") % 24,
  };
}
export function bill(stay: Stay, end = Date.now()): BillLine[] {
  const r = stay.rate,
    start = vnParts(stay.start),
    finish = vnParts(end);
  const midnight = Date.UTC(start.y, start.m - 1, start.d);
  const endMidnight = Date.UTC(finish.y, finish.m - 1, finish.d);
  const morning = stay.mode === "overnight" && start.h < 10;
  const units =
    stay.mode === "hourly"
      ? 1
      : Math.max(
          1,
          Math.round((endMidnight - midnight) / 86400000) + Number(morning),
        );
  const lines: BillLine[] = [];
  for (let i = 0; i < units; i++) {
    const weekday = new Date(midnight + i * 86400000).getUTCDay();
    const price =
      r[stay.mode] +
      (weekday === 0 || weekday === 6
        ? Math.round((r[stay.mode] * r.weekend) / 100)
        : 0);
    lines.push({
      kind: "room",
      name: `${modeNames[stay.mode]} · ${new Date(midnight + i * 86400000).toLocaleDateString("vi-VN", { timeZone: "UTC" })}`,
      quantity: 1,
      price,
      total: price,
    });
  }
  const cutoff =
    stay.mode === "hourly"
      ? stay.start + 7200000
      : midnight +
        (units - Number(morning)) * 86400000 +
        (stay.mode === "overnight" ? 10 : 12) * 3600000 -
        7 * 3600000;
  const overtime = Math.max(0, Math.ceil((end - cutoff - 900000) / 3600000));
  if (overtime)
    lines.push({
      kind: "room",
      name: "Phụ thu quá giờ (ân hạn 15 phút)",
      quantity: overtime,
      price: r.overtime,
      total: overtime * r.overtime,
    });
  return [
    ...lines,
    ...stay.sales.map((x) => ({
      kind: "service" as const,
      name: x.name,
      quantity: x.quantity,
      price: x.price,
      total: x.quantity * x.price,
    })),
  ];
}
export function checkout(
  s: State,
  role: Role,
  stayId: string,
  paid: number,
  method: "cash" | "transfer",
) {
  desk(role);
  const stay = s.stays.find((x) => x.id === stayId && !x.end);
  need(stay, "Khách đã trả phòng hoặc không tồn tại.");
  const lines = bill(stay);
  const total = lines.reduce((a, x) => a + x.total, 0);
  positive(paid, true);
  need(paid <= total, "Tiền thu không được vượt tổng hóa đơn.");
  const room = s.rooms.find((r) => r.id === stay.roomId)!;
  const inv: Invoice = {
    id: `HD-${Date.now()}-${uid().slice(0, 4)}`,
    stayId,
    name: stay.name,
    room: room.code,
    created: Date.now(),
    lines,
    total,
  };
  s.invoices.unshift(inv);
  if (paid)
    s.vouchers.push({
      id: uid(),
      kind: "income",
      amount: paid,
      method,
      note: `Thanh toán ${inv.id}`,
      invoiceId: inv.id,
      at: Date.now(),
    });
  stay.end = Date.now();
  room.status = "dirty";
  if (stay.bookingId)
    s.bookings.find((b) => b.id === stay.bookingId)!.status = "checked_out";
  s.works.push({
    id: uid(),
    roomId: room.id,
    kind: "cleaning",
    note: "Dọn sau trả phòng",
    assigned:
      s.staff.find((p) => p.department === "housekeeping" && onShift(p))?.id ||
      "",
    scheduled: Date.now(),
  });
  audit(s, role, `Trả phòng ${room.code}; lập ${inv.id}; thu ${money(paid)}`);
  return inv;
}
export function debt(s: State, i: Invoice) {
  return (
    i.total -
    s.vouchers
      .filter((v) => v.kind === "income" && v.invoiceId === i.id)
      .reduce((a, x) => a + x.amount, 0)
  );
}
export function moveStay(
  s: State,
  role: Role,
  stayId: string,
  destination: string,
) {
  desk(role);
  const stay = s.stays.find((x) => x.id === stayId && !x.end),
    r = s.rooms.find((x) => x.id === destination);
  need(stay && r && r.status === "available", "Phòng đến phải trống.");
  need(
    !s.bookings.some(
      (b) =>
        b.roomId === destination &&
        b.status === "reserved" &&
        new Date(`${b.arrival}T14:00:00+07:00`).getTime() < stay.plannedEnd,
    ),
    "Phòng đến có booking trùng lịch.",
  );
  const old = s.rooms.find((x) => x.id === stay.roomId)!;
  old.status = "dirty";
  stay.moves.push(`${old.code} → ${r.code} (${dt(Date.now())})`);
  stay.roomId = r.id;
  r.status = "occupied";
  if (stay.bookingId)
    s.bookings.find((b) => b.id === stay.bookingId)!.roomId = r.id;
  audit(s, role, `Chuyển ${old.code} → ${r.code}; giữ biểu giá đã nhận phòng`);
}
export interface Identity {
  name: string;
  document: string;
  nationality: string;
  birth: string;
  sex: string;
  expiry: string;
}
export interface MRZResult {
  fields: Identity;
  checks: { label: string; valid: boolean; expected: string; actual: string }[];
  valid: boolean;
  letters: number[];
}
export const SAMPLE_MRZ =
  "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F3204153ZE184226B<<<<<16";
export function digit(s: string) {
  return String(
    [...s].reduce(
      (sum, c, i) =>
        sum +
        (c === "<" ? 0 : /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 55) *
          [7, 3, 1][i % 3],
      0,
    ) % 10,
  );
}
const dateMRZ = (s: string, birth: boolean) => {
  need(/^\d{6}$/.test(s), "Ngày MRZ không hợp lệ.");
  let y = 2000 + Number(s.slice(0, 2));
  if (birth && y > new Date().getFullYear()) y -= 100;
  const m = Number(s.slice(2, 4)),
    d = Number(s.slice(4));
  const date = new Date(Date.UTC(y, m - 1, d));
  need(
    date.getUTCMonth() === m - 1 && date.getUTCDate() === d,
    "Ngày MRZ không tồn tại.",
  );
  return `${y}-${s.slice(2, 4)}-${s.slice(4)}`;
};
export function parseMRZ(text: string): MRZResult {
  const ls = text
    .trim()
    .toUpperCase()
    .split(/\r?\n/)
    .map((l) => l.trim());
  let name = "",
    doc = "",
    nationality = "",
    birth = "",
    sex = "",
    expiry = "";
  let pieces: [string, string, string][] = [];
  if (
    ls.length === 2 &&
    ls.every((l) => /^[A-Z0-9<]{44}$/.test(l)) &&
    ls[0].startsWith("P")
  ) {
    const a = ls[0],
      b = ls[1];
    name = a.slice(5);
    doc = b.slice(0, 9);
    nationality = b.slice(10, 13);
    birth = b.slice(13, 19);
    sex = b[20];
    expiry = b.slice(21, 27);
    pieces = [
      ["Số hộ chiếu", b.slice(0, 9), b[9]],
      ["Ngày sinh", birth, b[19]],
      ["Ngày hết hạn", expiry, b[27]],
      ["Tổng hợp", b.slice(0, 10) + b.slice(13, 20) + b.slice(21, 43), b[43]],
    ];
  } else if (ls.length === 3 && ls.every((l) => /^[A-Z0-9<]{30}$/.test(l))) {
    const [a, b, c] = ls;
    name = c;
    doc = a.slice(5, 14);
    nationality = b.slice(15, 18);
    birth = b.slice(0, 6);
    sex = b[7];
    expiry = b.slice(8, 14);
    pieces = [
      ["Số giấy tờ", doc, a[14]],
      ["Ngày sinh", birth, b[6]],
      ["Ngày hết hạn", expiry, b[14]],
      [
        "Tổng hợp",
        a.slice(5, 30) + b.slice(0, 7) + b.slice(8, 15) + b.slice(18, 29),
        b[29],
      ],
    ];
  } else
    throw Error(
      "Cần MRZ TD3: 2 dòng × 44 ký tự, hoặc TD1: 3 dòng × 30 ký tự. CCCD QR không phải MRZ; hãy nhập thông tin đã đối chiếu.",
    );
  const checks = pieces.map(([label, value, actual]) => ({
    label,
    expected: digit(value),
    actual,
    valid: digit(value) === actual,
  }));
  doc = doc.replace(/<+$/, "");
  return {
    fields: {
      name: name.replace(/</g, " ").replace(/\s+/g, " ").trim(),
      document: doc,
      nationality,
      birth: dateMRZ(birth, true),
      sex,
      expiry: dateMRZ(expiry, false),
    },
    checks,
    valid: checks.every((c) => c.valid),
    letters: [...doc].flatMap((c, i) => (/[A-Z]/.test(c) ? [i] : [])),
  };
}
export function cccdSample(): Identity {
  return {
    name: "NGUYỄN KHÁCH MẪU",
    document: "SAMPLE-CCCD-01",
    nationality: "VNM",
    birth: "1995-03-08",
    sex: "F",
    expiry: "2035-03-08",
  };
}
export const policies: Record<
  string,
  {
    label: string;
    dept: string;
    minutes: number;
    risk: number;
    rule: RegExp;
    instruction: string;
  }
> = {
  emergency: {
    label: "Khẩn cấp",
    dept: "reception",
    minutes: 1,
    risk: 3,
    rule: /cháy|khói|cấp cứu|ngộ độc|té ngã|fire|smoke|emergency|poison|collapsed/i,
    instruction: "Báo ngay người trực và xử lý khẩn cấp theo quy trình cơ sở.",
  },
  refund: {
    label: "Hoàn tiền",
    dept: "management",
    minutes: 10,
    risk: 3,
    rule: /hoàn tiền|refund/i,
    instruction: "Quản lý xem xét yêu cầu hoàn tiền.",
  },
  discount: {
    label: "Giảm giá",
    dept: "management",
    minutes: 10,
    risk: 3,
    rule: /giảm giá|discount|giảm.*%/i,
    instruction: "Quản lý xem xét giá; Agent không sửa tiền.",
  },
  room_change: {
    label: "Đổi phòng",
    dept: "management",
    minutes: 10,
    risk: 3,
    rule: /đổi phòng|nâng hạng|change room|room change|upgrade/i,
    instruction: "Quản lý xét duyệt đề nghị đổi phòng.",
  },
  compensation: {
    label: "Bồi thường",
    dept: "management",
    minutes: 10,
    risk: 3,
    rule: /bồi thường|compensation/i,
    instruction: "Quản lý xem xét bồi thường.",
  },
  payment: {
    label: "Thanh toán",
    dept: "management",
    minutes: 10,
    risk: 3,
    rule: /thanh toán|chuyển khoản|payment|bank transfer/i,
    instruction: "Chuyển Quản lý kiểm tra; không giao dịch tự động.",
  },
  towels: {
    label: "Khăn tắm",
    dept: "housekeeping",
    minutes: 15,
    risk: 1,
    rule: /khăn|towel/i,
    instruction: "Xác nhận số lượng, giao khăn sạch.",
  },
  water: {
    label: "Nước uống",
    dept: "housekeeping",
    minutes: 10,
    risk: 1,
    rule: /nước uống|nước suối|water/i,
    instruction: "Xác nhận số chai trước khi giao.",
  },
  cleaning: {
    label: "Dọn phòng",
    dept: "housekeeping",
    minutes: 30,
    risk: 1,
    rule: /dọn|vệ sinh phòng|clean/i,
    instruction: "Hẹn giờ vào phòng với khách.",
  },
  maintenance: {
    label: "Kỹ thuật",
    dept: "engineering",
    minutes: 20,
    risk: 1,
    rule: /máy lạnh|điều hòa|kêu to|hỏng|rò nước|air.?con|broken|leak/i,
    instruction: "Kiểm tra thiết bị và báo kết quả.",
  },
  wifi: {
    label: "Wi-Fi",
    dept: "reception",
    minutes: 10,
    risk: 1,
    rule: /wifi|wi-fi|internet/i,
    instruction: "Hướng dẫn kết nối Wi-Fi.",
  },
  breakfast: {
    label: "Ăn sáng",
    dept: "reception",
    minutes: 10,
    risk: 1,
    rule: /ăn sáng|breakfast/i,
    instruction: "Đối chiếu lịch phục vụ.",
  },
  late_checkout: {
    label: "Trả muộn",
    dept: "reception",
    minutes: 15,
    risk: 2,
    rule: /trả.*muộn|gia hạn|late checkout/i,
    instruction: "Lễ tân kiểm tra điều kiện gia hạn.",
  },
  early_checkin: {
    label: "Nhận sớm",
    dept: "reception",
    minutes: 15,
    risk: 2,
    rule: /nhận.*sớm|early check/i,
    instruction: "Lễ tân kiểm tra khả năng nhận sớm.",
  },
  other: {
    label: "Cần xác minh",
    dept: "reception",
    minutes: 10,
    risk: 2,
    rule: /.*/,
    instruction: "Hỏi lại khách, xác minh trước khi làm.",
  },
};
export function classify(input: string) {
  if (policies.emergency.rule.test(input))
    return [{ text: input, category: "emergency" }];
  return input
    .split(/\s+(?:và|and|also|rồi)\s+|[;\n]|,(?!\d)/i)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((text) => ({
      text,
      category:
        Object.keys(policies).find(
          (k) => k !== "emergency" && policies[k].rule.test(text),
        ) || "other",
    }));
}
export function sendRequest(
  s: State,
  role: Role,
  roomId: string,
  text: string,
) {
  need(
    s.rooms.some((r) => r.id === roomId),
    "Chọn phòng hợp lệ.",
  );
  need(text.trim() && text.length <= 2000, "Yêu cầu cần từ 1–2000 ký tự.");
  const started = performance.now();
  const parts = classify(text);
  const ms = performance.now() - started;
  for (const part of parts) {
    const p = policies[part.category];
    const person = s.staff.find((x) => x.department === p.dept && onShift(x));
    s.tasks.unshift({
      id: uid(),
      roomId,
      text: part.text,
      category: part.category,
      risk: p.risk,
      department: p.dept,
      assignee: person?.id || "",
      created: Date.now(),
      due: Date.now() + p.minutes * 60000,
      status:
        p.risk === 3 && !["emergency"].includes(part.category)
          ? "approval"
          : "proposed",
      emergency: part.category === "emergency",
      agentMs: ms,
      logs: [
        `Agent 1 · ${part.category === "emergency" ? "Bộ lọc khẩn cấp kích hoạt trước phân loại." : "Fallback cục bộ; tách " + parts.length + " việc; " + p.label + "."}`,
        `Agent 2 · SOP: ${p.instruction} SLA ${p.minutes} phút. Đề xuất ${person?.name || "Chưa có người trong ca; cần gán thủ công"}.`,
        `Agent 3 · Theo dõi SLA; ${p.risk === 3 && part.category !== "emergency" ? "khóa Cấp 3, chờ Quản lý duyệt." : "chờ lễ tân xác nhận giao việc."}`,
      ],
    });
  }
  audit(
    s,
    role,
    `Tiếp nhận ${parts.length} việc phòng ${s.rooms.find((r) => r.id === roomId)!.code}; fallback cục bộ`,
  );
  return parts.length;
}
export function taskAction(
  s: State,
  role: Role,
  id: string,
  action: "approve" | "reject" | "assign" | "done",
  assignee?: string,
) {
  const t = s.tasks.find((x) => x.id === id);
  need(t, "Không tìm thấy việc.");
  if (action === "approve" || action === "reject") {
    manager(role);
    need(t.status === "approval", "Yêu cầu không chờ duyệt.");
    t.status = action === "approve" ? "proposed" : "rejected";
    t.approvedBy = roles[role];
    t.logs.push(
      `Quản lý ${action === "approve" ? "chấp thuận xem xét xử lý" : "từ chối"}; không thay đổi giá, hóa đơn hoặc tiền.`,
    );
  } else if (action === "assign") {
    desk(role);
    need(t.status === "proposed", "Cần duyệt trước khi giao việc.");
    const person = s.staff.find(
      (x) => x.id === (assignee || t.assignee) && onShift(x),
    );
    need(
      person && person.department === t.department,
      "Chọn người đúng bộ phận và đang trong ca.",
    );
    t.assignee = person.id;
    t.status = "assigned";
    t.logs.push(`Lễ tân xác nhận giao ${person.name}.`);
  } else {
    need(t.status === "assigned", "Chưa giao việc.");
    if (role === "staff")
      need(
        t.department === "housekeeping" || t.department === "engineering",
        "Nhân viên chỉ hoàn thành việc buồng phòng / kỹ thuật.",
      );
    t.status = "done";
    t.doneAt = Date.now();
    t.logs.push(
      `Agent 3 · Hoàn thành sau ${Math.round((t.doneAt - t.created) / 1000)} giây.`,
    );
  }
  audit(s, role, `${action}: ${policies[t.category]?.label || t.category}`);
}
export function monitor(s: State) {
  let changed = false;
  for (const t of s.tasks)
    if (
      !["done", "rejected"].includes(t.status) &&
      t.due < Date.now() &&
      !t.escalatedAt
    ) {
      t.escalatedAt = Date.now();
      t.logs.push("Agent 3 · Quá hạn SLA: chuyển cảnh báo cho Quản lý.");
      changed = true;
    }
  return changed;
}
export function parseCSV(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  const data = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < data.length; i++) {
    const c = data[i];
    if (c === '"') {
      if (quoted && data[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (!quoted && cell !== "")
        throw Error("Dấu nháy CSV không hợp lệ.");
      else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && data[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim())) out.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  need(!quoted, "Dấu nháy CSV chưa đóng.");
  row.push(cell);
  if (row.some((x) => x.trim())) out.push(row);
  return out;
}
export function importBookings(s: State, role: Role, text: string) {
  desk(role);
  const rows = parseCSV(text);
  need(rows.length > 1 && rows.length <= 1001, "CSV cần 1–1000 booking.");
  const header = rows.shift()!.map((x) => x.trim().toLowerCase());
  for (const k of ["room", "name", "arrival", "departure"])
    need(header.includes(k), `CSV thiếu cột ${k}`);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const val = (k: string) => row[header.indexOf(k)]?.trim() || "";
    const room = s.rooms.find((r) => r.code === val("room"));
    need(room, `Dòng ${i + 2}: phòng không tồn tại`);
    try {
      reserve(s, role, {
        roomId: room.id,
        name: val("name"),
        phone: val("phone"),
        arrival: val("arrival"),
        departure: val("departure"),
        source: "CSV",
      });
    } catch (e) {
      throw Error(`Dòng ${i + 2}: ${(e as Error).message}`);
    }
  }
  return rows.length;
}
export function bookingCSV(s: State) {
  const date = day(Date.now() + 3 * 86400000),
    end = day(Date.now() + 4 * 86400000);
  return (
    "room,name,phone,arrival,departure\r\n" +
    s.rooms
      .slice(0, 10)
      .map((r, i) => `${r.code},KHACH MAU ${i + 1},,${date},${end}`)
      .join("\r\n")
  );
}
export function csv(rows: unknown[][]) {
  return (
    "\uFEFF" +
    rows
      .map((r) =>
        r
          .map((x) => {
            let str = String(x ?? "");
            if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
            return '"' + str.replace(/"/g, '""') + '"';
          })
          .join(","),
      )
      .join("\r\n")
  );
}
export function runBenchmark(kind: "MRZ" | "Agent"): Benchmark {
  const details: Benchmark["details"] = [];
  const start = performance.now();
  if (kind === "MRZ") {
    const base = parseMRZ(SAMPLE_MRZ);
    for (let i = 0; i < 50; i++) {
      const bad = i % 5 === 0;
      const input = bad ? SAMPLE_MRZ.slice(0, -1) + "0" : SAMPLE_MRZ;
      const t = performance.now();
      const result = parseMRZ(input);
      const actual = result.valid ? "valid" : "invalid";
      details.push({
        input: `MRZ mẫu #${i + 1}`,
        expected: bad ? "invalid" : "valid",
        actual,
        correct:
          actual === (bad ? "invalid" : "valid") &&
          (!result.valid || result.fields.document === base.fields.document),
        ms: performance.now() - t,
      });
    }
  } else {
    const cases: [string, string][] = [
      ["Thêm 2 khăn tắm và giảm giá 20%", "towels|discount"],
      ["Two towels and refund please", "towels|refund"],
      ["Phòng có khói", "emergency"],
      ["Máy lạnh kêu to", "maintenance"],
      ["WiFi không vào được", "wifi"],
      ["Dọn phòng giúp tôi", "cleaning"],
      ["I want breakfast", "breakfast"],
      ["Cho đổi phòng", "room_change"],
      ["Cho nước suối", "water"],
      ["Xin hoa tươi", "other"],
    ];
    for (let i = 0; i < 200; i++) {
      const [input, expected] = cases[i % cases.length];
      const t = performance.now(),
        actual = classify(input)
          .map((p) => p.category)
          .join("|");
      details.push({
        input,
        expected,
        actual,
        correct: actual === expected,
        ms: performance.now() - t,
      });
    }
  }
  return {
    id: uid(),
    kind,
    total: details.length,
    correct: details.filter((d) => d.correct).length,
    ms: performance.now() - start,
    at: Date.now(),
    details,
  };
}
