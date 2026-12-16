export type Session = {
  access_token: string
  id: string
  role: 'manager' | 'reception' | 'staff'
  expires: string
  hotel_id: string
  username: string
}
export type BookingInput = {
  source: string
  reference: string
  guest_name: string
  room: string
  arrival: string
  departure: string
  guests: number
  price_vnd?: number | null
}
export type Booking = BookingInput & {
  id: string
  status: 'reserved' | 'checked_in' | 'checked_out'
  batch_id: string | null
}
export type Preview = {
  batch_id: string
  valid: number
  expires: string
  rows: {
    line: number
    data?: BookingInput
    error: null | string | { field: string[]; reason: string }[]
  }[]
}
export type Identity = {
  full_name: string
  birth_date: string
  expiry_date: string
  passport_number: string
  sex: string
  nationality: string
}
export type Scan = {
  scan_id: string
  fields: Identity
  letter_positions: number[]
  review_fields: string[]
  checks: Record<string, { valid: boolean; expected: string; actual: string }>
  lines: string[]
  all_checks_pass: boolean
  expires: string
  confidence: number
}
export type Confirmed = {
  stay_id: string
  guest_token: string
  paper_reminder_at: string
  arrival: string
}
export type Stay = {
  id: string
  booking_id: string
  arrived_at: string
  paper_reminder_at: string
  declared_at: string | null
  exported_at: string | null
  closed_at: string | null
}
export type GuestPass = { room: string; token: string; stayId: string }
export type Person = {
  id: string
  department: string
  role: string
  name: string
  on_shift: boolean
}
export type Setup = {
  staff: Person[]
  sop: {
    category: string
    minutes: number
    risk: number
    department: string
    instructions: string
  }[]
}
export type TaskStatus =
  | 'pending_review'
  | 'manager_review'
  | 'assigned'
  | 'in_progress'
  | 'reported_done'
  | 'closed'
  | 'rejected'
export type GuestTask = {
  id: string
  category: string
  status: TaskStatus
  due_at: string
}
export type Task = GuestTask & {
  room: string
  request_id: string
  department: string
  instructions: string
  risk: number
  proposed_staff_id: string | null
  assignee_id: string | null
  approved_by: string | null
  approved_at: string | null
  finished_at: string | null
  verified_at: string | null
}
export type RequestDetail = {
  id: string
  text: string
  mode: string
  trace: {
    tool?: string
    gate?: string
    outcome?: string
    observed?: string[]
    category?: string
    minutes?: number
    found?: boolean
    status?: string
  }[]
}
export type Receipt = {
  request_id: string
  alert: 'red' | null
  contact_reception: string | null
  tasks: GuestTask[]
}
export type Alert = {
  id: string
  kind: string
  severity: 'red' | 'warning'
  subject: string
  at: string
  acknowledged_at: string | null
}
export type Overview = {
  hotel: Hotel | null
  floors: Floor[]
  rooms: Room[]
  types: RoomType[]
  bookings: Booking[]
  stays: Stay[]
  tasks: Task[]
  alerts: Alert[]
  setup: Setup
}
export type Kind = 'requests' | 'mrz'
export type Report = {
  id: string
  source: string
  at: string
  kind: Kind
  summary: {
    total: number
    correct: number
    accuracy: number
    mean_ms: number
    p95_ms: number
    field_accuracy?: Record<string, number>
    raw_accuracy?: number
    unreadable?: number
    emergency_recall?: number | null
  }
  rows: {
    sample: number
    correct: boolean
    latency_ms: number
    expected?: string[]
    predicted?: string[]
    mode?: string
    attempts?: number
    fields?: Record<string, boolean>
    checks_pass?: boolean
    readable?: boolean
  }[]
}
export type Hotel = {
  id: string
  name: string
  address: string
  phone: string
}
export type Floor = { id: string; number: number; name: string }
export type RoomType = { id: string; name: string; capacity: number }
export type Room = {
  id: string
  code: string
  floor_id: string
  room_type_id: string
  active: boolean
  status: 'available' | 'reserved' | 'checked_in' | 'disabled'
}
export type RateMode = 'daily' | 'hourly' | 'overnight'
export type Rate = {
  id: string
  mode: RateMode
  room_type_id: string
  price_vnd: number
  valid_from: string
  valid_until: string | null
  included_hours: number
  checkout_hour: number
  overtime_vnd: number
  weekend_percent: number
  grace_minutes: number
  active: boolean
}
export type Service = {
  id: string
  sku: string
  name: string
  unit: string
  price_vnd: number
  tracked: boolean
  stock: number
  active: boolean
}
export type Charge = {
  kind: 'service' | 'room' | 'overtime'
  name: string
  quantity: number
  price_vnd: number
  weekend_vnd?: number
  total_vnd: number
  date?: string
  unit?: string
  rate_carried_forward?: boolean
}
export type Quote = {
  mode: RateMode
  arrival: string
  departure: string
  cutoff: string
  lines: Charge[]
  room_vnd: number
}
export type Bill = Quote & {
  room: string
  service_vnd: number
  total_vnd: number
}
export type Voucher = {
  id: string
  created: string
  actor: string
  kind: 'income' | 'expense'
  method: 'cash' | 'transfer'
  invoice_id: string | null
  amount_vnd: number
  note: string
  account: string | null
  bank_ref: string | null
}
export type Invoice = {
  id: string
  stay_id: string
  issued: string
  room_vnd: number
  service_vnd: number
  total_vnd: number
  paid_vnd: number
  balance_vnd: number
  debtor_kind: 'guest' | 'ota'
  debtor_name: string
  due_date: string
  overdue: boolean
  status: 'paid' | 'partial' | 'unpaid'
}
export type Details = Invoice & {
  header: {
    hotel: string
    address: string
    phone: string
    guest: string
    reference: string
    arrival: string
    departure: string
    room: string
    mode: RateMode
    transfers: { previous: string; room: string; at: string }[]
  }
  lines: Charge[]
  payments: Voucher[]
}
export type Page =
  | 'reception'
  | 'guest'
  | 'dispatch'
  | 'benchmark'
  | 'help'
  | 'hotel'
  | 'floors'
  | 'rooms'
  | 'audit'
  | 'types'
  | 'rates'
  | 'settings'
  | 'services'
  | 'stock'
  | 'sales'
  | 'income'
  | 'expenses'
  | 'debts'
  | 'unpaid'
  | 'revenue'
  | 'invoices'
  | 'reconcile'
  | 'cleaning'
  | 'maintenance'
  | 'inhouse'
  | 'bookings'
  | 'daily'
  | 'lost'
  | 'contacts'
  | 'staff'
  | 'permissions'
  | 'shift'
  | 'cash'
