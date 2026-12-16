import type contract from '../../../../packages/contracts/openapi.json'
import type {
  Booking,
  Session,
  Setup,
  Task,
  Stay,
  Alert,
  Overview,
  Room,
  Floor,
  RoomType,
  Hotel,
} from './types'

type Paths = typeof contract.paths
export type Route<M extends string> = {
  [K in keyof Paths]: M extends keyof Paths[K] ? K : never
}[keyof Paths]
type Args = {
  id?: string
  query?: Record<string, string>
  body?: unknown
  guest?: string
  signal?: AbortSignal
}
export const publicDemo = document.documentElement.dataset.publicDemo === '1'
const hostedDemo = import.meta.env.VITE_DEMO_MODE === '1'
export const isDemo =
  import.meta.env.MODE === 'demo' || publicDemo || hostedDemo
export const apiBaseUrl = (
  import.meta.env.MODE === 'demo'
    ? '/api'
    : import.meta.env.VITE_API_URL?.trim() ||
      (import.meta.env.DEV ? 'http://localhost:8000' : '/api')
).replace(/\/+$/, '')
export const staffKey = `hosmind.${publicDemo || hostedDemo ? 'public-demo' : import.meta.env.MODE}.staff`
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: { headers?: string[]; check_mapping?: string[] },
  ) {
    super(message)
  }
}
export const fieldNames: Record<string, string> = {
  guest_name: 'Tên khách',
  source: 'Nguồn',
  reference: 'Mã đặt phòng',
  room: 'Phòng',
  arrival: 'Ngày đến',
  departure: 'Ngày đi',
  guests: 'Số khách',
  price_vnd: 'Giá phòng',
  passport_number: 'Số hộ chiếu',
  full_name: 'Họ và tên',
  nationality: 'Quốc tịch',
  sex: 'Giới tính',
  birth_date: 'Ngày sinh',
  expiry_date: 'Ngày hết hạn',
  composite: 'Tổng hợp',
  permit_until: 'Hạn tạm trú',
  arrived_at: 'Giờ khách đến',
}
export const bookingError: Record<string, string> = {
  unknown_room: 'Mã phòng chưa có trong danh mục',
  room_disabled: 'Phòng đang tạm khóa',
  room_capacity: 'Số khách vượt sức chứa',
  room_overlap: 'Trùng lịch phòng',
  duplicate_reference: 'Trùng mã đặt phòng',
  invalid_date_or_source: 'Thiếu nguồn hoặc sai ngày',
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : 'Không thể thực hiện thao tác.'
}
export const api = (token?: string) => {
  async function request(method: string, path: string, args: Args = {}) {
    const url =
      apiBaseUrl +
      path.replace(/\{\w+\}/, () => encodeURIComponent(args.id ?? '')) +
      (args.query ? '?' + new URLSearchParams(args.query) : '')
    const headers = new Headers()
    if (args.guest) headers.set('X-Guest-Token', args.guest)
    else if (token) headers.set('Authorization', 'Bearer ' + token)
    let body: BodyInit | undefined
    if (args.body instanceof FormData) body = args.body
    else if (args.body !== undefined) {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(args.body)
    }
    let res: Response
    try {
      res = await fetch(url, {
        method,
        body,
        headers,
        cache: 'no-store',
        signal: args.signal,
      })
    } catch {
      throw new ApiError(0, 'Mất kết nối đến máy chủ. Vui lòng thử lại.')
    }
    if (!res.ok) {
      const detail = (await res.json().catch(() => ({}))).detail
      if (res.status === 401 && token && !args.guest)
        window.dispatchEvent(
          new CustomEvent('session-ended', { detail: token }),
        )
      const fields =
        detail?.review_fields ||
        (Array.isArray(detail)
          ? detail.map((d) => d.field || d.loc || [])
          : null)
      const note =
        typeof detail === 'string'
          ? bookingError[detail] || detail
          : detail?.reason ||
            (fields
              ? 'Kiểm tra lại dữ liệu ' +
                fields
                  .map(
                    (f: string[]) => fieldNames[f.at(-1) ?? ''] || f.join(' '),
                  )
                  .join(', ')
              : null) ||
            (detail?.check_mapping
              ? 'Cần ghép lại tên cột.'
              : res.status === 413
                ? 'Tệp vượt quá dung lượng cho phép.'
                : `Không thể xử lý yêu cầu (${res.status}).`)
      throw new ApiError(res.status, note, detail)
    }
    return res
  }
  return {
    async get<T>(path: Route<'get'>, args?: Args): Promise<T> {
      return (await request('GET', path, args)).json()
    },
    async post<T = void>(path: Route<'post'>, args?: Args): Promise<T> {
      return (await request('POST', path, args)).json()
    },
    async put<T = void>(path: Route<'put'>, args: Args): Promise<T> {
      return (await request('PUT', path, args)).json()
    },
    async download(path: Route<'get'>, args: Args, filename: string) {
      const file = await (await request('GET', path, args)).blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(file)
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    },
  }
}
export type Client = ReturnType<typeof api>
export function signIn(hotel_id: string, username: string, password: string) {
  return api()
    .post<Session>('/auth/login', { body: { hotel_id, username, password } })
    .then((s) => ({ ...s, username, hotel_id }))
}
export async function readBookings(client: Client) {
  const rows: Booking[] = []
  for (;;) {
    const page = await client.get<Booking[]>('/bookings', {
      query: { offset: String(rows.length) },
    })
    rows.push(...page)
    if (page.length < 500) return rows
  }
}
export async function readOverview(
  client: Client,
  staff: boolean,
): Promise<Overview> {
  const [bookings, stays, tasks, alerts, setup, hotel, floors, rooms, types] =
    await Promise.all([
      staff ? [] : readBookings(client),
      staff ? [] : client.get<Stay[]>('/stays'),
      client.get<Task[]>('/tasks'),
      staff ? [] : client.get<Alert[]>('/alerts'),
      staff ? { staff: [], sop: [] } : client.get<Setup>('/setup'),
      client.get<Hotel | null>('/hotel'),
      client.get<Floor[]>('/floors'),
      client.get<Room[]>('/rooms'),
      client.get<RoomType[]>('/room-types'),
    ])
  return { bookings, stays, tasks, alerts, setup, hotel, floors, rooms, types }
}
