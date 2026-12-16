import { api, readBookings, signIn } from '../../shared/api'
import { dateKey } from '../../shared/ui'
import type {
  Booking,
  Confirmed,
  GuestPass,
  Session,
  Room,
} from '../../shared/types'

const fixtures = [
  ['201', 'Nguyễn Hoàng Anh', 'in'],
  ['202', 'Sophie Martin', 'wait'],
  ['204', 'Trần Minh Quân', 'out'],
  ['301', 'Kim Ji Won', 'in'],
  ['302', 'Eriksson Anna Maria', 'wait'],
  ['303', 'Lê Anh Thư', 'in'],
  ['402', 'Daniel Lee', 'out'],
  ['403', 'Vũ Thùy Trang', 'in'],
  ['404', 'Nguyễn Hải Nam', 'wait'],
  ['205', 'Emma Wilson', 'in'],
  ['305', 'Đặng Thanh Hà', 'wait'],
  ['405', 'Trần Gia Bảo', 'in'],
]
export async function startDemo(
  onPass: (p: GuestPass) => void,
): Promise<Session> {
  if (!(await api().get<{ demo: boolean }>('/health')).demo)
    throw Error('Máy chủ chưa bật chế độ demo.')
  const account = await signIn('demo', 'manager', 'Demo-manager-27')
  const client = api(account.access_token)
  const existing = await readBookings(client)
  if (existing.some((b) => b.source === 'DEMO' || b.status !== 'checked_out'))
    return account
  const roomCodes = new Set(
    (await client.get<Room[]>('/rooms')).map((r) => r.code),
  )
  for (const [index, [room, guest_name, stage]] of fixtures
    .filter(([code]) => roomCodes.has(code))
    .entries()) {
    const booking = await client.post<Booking>('/bookings', {
      body: {
        source: 'DEMO',
        reference: `WEB-${room}`,
        room,
        guest_name,
        guests: 1 + (index % 2),
        arrival: dateKey(new Date(), stage === 'wait' ? 0 : -1),
        departure: dateKey(new Date(), stage === 'out' ? 0 : 2),
      },
    })
    if (stage === 'wait') continue
    const elapsed =
      room === '301'
        ? 39420
        : room === '403'
          ? 28636
          : room === '405'
            ? 15221
            : 42000
    const stay = await client.post<Confirmed>('/checkin/{booking_id}/confirm', {
      id: booking.id,
      body: {
        reviewed: true,
        arrived_at: new Date(Date.now() - elapsed * 1000).toISOString(),
        corrections: {
          full_name: guest_name,
          passport_number: `X00000${room}`,
          nationality: 'UTO',
          birth_date: '1996-08-23',
          expiry_date: '2032-06-05',
          sex: 'X',
        },
      },
    })
    onPass({ room, stayId: stay.stay_id, token: stay.guest_token })
    if (!['301', '403', '405'].includes(room))
      await client.post('/stays/{stay_id}/declared', { id: stay.stay_id })
    if (['301', '403'].includes(room))
      await client.post('/guest/requests', {
        guest: stay.guest_token,
        body: {
          text:
            room === '301'
              ? 'Máy lạnh kêu to, cho mình thêm 2 khăn tắm'
              : 'Tôi muốn hoàn tiền vì phòng ồn',
        },
      })
  }
  return account
}
