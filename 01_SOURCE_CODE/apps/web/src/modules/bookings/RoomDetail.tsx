import { useState } from 'react'
import {
  ArrowDownToLine,
  CalendarPlus,
  Check,
  DoorOpen,
  MessageSquare,
  ReceiptText,
  ScanLine,
  ShoppingBasket,
  ArrowLeftRight,
} from 'lucide-react'
import { useApp } from '../../app/context'
import {
  dateKey,
  dateVN,
  ErrorNote,
  Modal,
  Timer,
  useAction,
} from '../../shared/ui'
import {
  Amount,
  Choice,
  Edit,
  Field,
  money,
  num,
  text,
  useData,
} from '../../shared/operations'
import type { Booking, Receipt, Service } from '../../shared/types'
import { guestUrl } from '../checkin/ScanModal'
import { CheckinPrint } from '../operations/Print'
import { Checkout } from '../operations/Ledger'

const titles = {
  services: 'Thêm dịch vụ / Minibar',
  extend: 'Gia hạn',
  transfer: 'Chuyển phòng',
  requests: 'Tạo yêu cầu hộ khách',
  declared: 'Ghi nhận đã khai báo',
}
export function RoomDetail({
  booking: b,
  close,
  scan,
}: {
  booking: Booking
  close: () => void
  scan: () => void
}) {
  const app = useApp(),
    action = useAction(),
    [mode, open] = useState<keyof typeof titles | 'checkout'>(),
    [item, setItem] = useState(''),
    [qty, setQty] = useState('1')
  const { data: services, state } = useData<Service[]>(
    mode === 'services' ? '/services' : null,
  )
  const stay = app.stays.find((s) => s.booking_id === b.id),
    pass = app.passes.find((p) => p.stayId === stay?.id),
    manager = app.session.role === 'manager'
  const back = () => open(undefined),
    selected = services?.find((s) => s.id === item)
  if (stay && mode) {
    if (mode === 'checkout')
      return <Checkout id={stay.id} room={b.room} close={back} finish={close} />
    if (mode === 'services' && state)
      return (
        <Modal title={titles[mode]} close={back}>
          {state}
        </Modal>
      )
    const choices = app.rooms.filter(
      (r) =>
        r.status === 'available' &&
        app.types.some(
          (t) => t.id === r.room_type_id && t.capacity >= b.guests,
        ),
    )
    return (
      <Edit
        title={`${titles[mode]} · ${b.room}`}
        close={back}
        submit="Xác nhận"
        save={async (f, key) => {
          const id = stay.id
          if (mode === 'services')
            await app.client.post('/stays/{stay_id}/services', {
              id,
              body: {
                request_id: key,
                service_id: item,
                quantity: num(f, 'quantity'),
              },
            })
          if (mode === 'transfer')
            await app.client.post('/stays/{stay_id}/transfer', {
              id,
              body: { room_id: text(f, 'room_id') },
            })
          if (mode === 'extend')
            await app.client.post('/stays/{stay_id}/extend', {
              id,
              body: { departure: text(f, 'departure') },
            })
          if (mode === 'declared')
            await app.client.post('/stays/{stay_id}/declared', { id })
          if (mode === 'requests') {
            const result = await app.client.post<Receipt>(
              '/stays/{stay_id}/requests',
              { id, body: { text: text(f, 'text') } },
            )
            app.toast(
              result.alert
                ? 'Cảnh báo khẩn cấp. Liên hệ hỗ trợ ngay.'
                : `Đã tạo ${result.tasks.length} công việc.`,
            )
            close()
            app.go('dispatch')
            return
          }
          app.toast(`Đã cập nhật phòng ${b.room}.`)
          close()
          void app.refresh()
        }}
      >
        {mode === 'services' && (
          <>
            <Choice
              name="service"
              label="Mặt hàng"
              value={item}
              onChange={setItem}
              options={Object.fromEntries(
                services
                  ?.filter((s) => s.active && (!s.tracked || s.stock > 0))
                  .map((s) => [s.id, `${s.name} · ${money(s.price_vnd)}`]) ||
                  [],
              )}
            />
            <Amount
              label="Số lượng"
              name="quantity"
              min={1}
              max={selected?.tracked ? Math.min(selected.stock, 1000) : 1000}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            {selected && (
              <p className="spanTwo">
                {selected.tracked
                  ? `Còn ${selected.stock} ${selected.unit} · `
                  : ''}
                Thành tiền {money(+qty * selected.price_vnd)}
              </p>
            )}
          </>
        )}
        {mode === 'requests' && (
          <label className="spanTwo">
            Nội dung yêu cầu
            <textarea name="text" maxLength={500} rows={4} required />
          </label>
        )}
        {mode === 'declared' && (
          <p className="spanTwo">
            Xác nhận đã khai báo trên hệ thống bên ngoài cho {b.guest_name}?
          </p>
        )}
        {mode === 'extend' && (
          <Field
            name="departure"
            type="date"
            label="Ngày trả mới"
            min={dateKey(new Date(b.departure), 1)}
          />
        )}
        {mode === 'transfer' && (
          <>
            <Choice
              name="room_id"
              label="Phòng trống"
              options={Object.fromEntries(
                choices.map((r) => [
                  r.id,
                  `${r.code} · ${app.types.find((t) => t.id === r.room_type_id)?.name}`,
                ]),
              )}
            />
            <p>
              {choices.length
                ? 'Giữ nguyên giá đã chốt, mã QR và mốc khai báo.'
                : 'Chưa có phòng trống đủ sức chứa.'}
            </p>
          </>
        )}
      </Edit>
    )
  }
  return (
    <Modal
      title={`Phòng ${b.room} · ${b.reference}`}
      close={close}
      busy={action.busy}
    >
      <div className="opStack">
        <h3>{b.guest_name}</h3>
        <p>
          {dateVN(b.arrival)} → {dateVN(b.departure)} · {b.guests} khách ·{' '}
          {b.source}
        </p>
        {b.status === 'reserved' && (
          <button className="button primary" onClick={scan}>
            <ScanLine size={17} />
            Nhận phòng & quét MRZ
          </button>
        )}
        {stay && (
          <>
            {!stay.closed_at && (
              <>
                <div className="quickGrid">
                  <button className="button" onClick={() => open('services')}>
                    <ShoppingBasket size={17} />
                    {titles.services}
                  </button>
                  <button className="button" onClick={() => open('extend')}>
                    <CalendarPlus size={17} />
                    Gia hạn
                  </button>
                  {manager && (
                    <button className="button" onClick={() => open('transfer')}>
                      <ArrowLeftRight size={17} />
                      Chuyển phòng
                    </button>
                  )}
                  <button className="button" onClick={() => open('requests')}>
                    <MessageSquare size={17} />
                    {titles.requests}
                  </button>
                </div>
                <button
                  className="button primary"
                  onClick={() => open('checkout')}
                >
                  <ReceiptText size={17} />
                  Thanh toán & trả phòng
                </button>
                {pass && (
                  <a
                    className="button"
                    href={guestUrl(pass.token, b.room, pass.stayId)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <DoorOpen size={17} />
                    Mở cổng khách phòng {b.room}
                  </a>
                )}
              </>
            )}
            <CheckinPrint booking={b} arrival={stay.arrived_at} />
            <div className="countdownPanel">
              <span>
                {stay.declared_at
                  ? 'Đã khai báo'
                  : 'Mốc nhắc hồ sơ giấy · 12 giờ'}
              </span>
              {!stay.declared_at && (
                <Timer until={stay.paper_reminder_at} warning={3600} />
              )}
            </div>
            <button
              className="button"
              disabled={action.busy}
              onClick={() =>
                void action.run(() =>
                  app.client.download(
                    '/stays/{stay_id}/declaration.csv',
                    { id: stay.id },
                    `tam-tru-${b.room}.csv`,
                  ),
                )
              }
            >
              <ArrowDownToLine size={16} />
              Xuất dữ liệu khai báo
            </button>
            {!stay.declared_at && (
              <button
                className="button secondary"
                onClick={() => open('declared')}
              >
                <Check size={16} />
                {titles.declared}
              </button>
            )}
          </>
        )}
        <ErrorNote error={action.error} />
      </div>
    </Modal>
  )
}
