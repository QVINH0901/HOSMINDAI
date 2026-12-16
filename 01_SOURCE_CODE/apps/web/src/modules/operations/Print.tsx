import { useRef, useState, type ReactNode } from 'react'
import { Printer, Save } from 'lucide-react'
import { useApp } from '../../app/context'
import type { Booking, Charge, Details, Voucher } from '../../shared/types'
import { dateVN, ErrorNote, useAction } from '../../shared/ui'
import {
  Choice,
  Field,
  Flag,
  methods,
  modes,
  money,
  stamp,
  text,
} from '../../shared/operations'
import printCSS from './print.css?inline'

const defaults = {
  paper: '80mm',
  footer: 'Cảm ơn quý khách!',
  signature: true,
  mode: 'daily',
}
const prefKey = (hotel: string) => `hosmind.preferences.${hotel}`
export function preferences(hotel: string): typeof defaults {
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem(prefKey(hotel)) || '{}'),
    }
  } catch {
    return defaults
  }
}
export function Settings() {
  const { session, hotel, toast } = useApp(),
    a = useAction(),
    [prefs, set] = useState(() => preferences(session.hotel_id))
  return (
    <div className="settingsLayout">
      <form
        className="opForm"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          void a.run(async () => {
            const chosen = {
              paper: text(f, 'paper'),
              footer: text(f, 'footer'),
              signature: f.has('signature'),
              mode: text(f, 'mode'),
            }
            localStorage.setItem(
              prefKey(session.hotel_id),
              JSON.stringify(chosen),
            )
            set(chosen)
            toast('Đã lưu cài đặt trên thiết bị này.')
          })
        }}
      >
        <h2>Thiết bị tại quầy</h2>
        <fieldset>
          <Choice
            label="Cách tính khi nhận phòng"
            name="mode"
            value={prefs.mode}
            options={modes}
          />
          <Choice
            label="Khổ giấy"
            name="paper"
            options={{ '80mm': 'Cuộn 80 mm', A4: 'A4' }}
            value={prefs.paper}
          />
          <Field
            name="footer"
            label="Lời cuối phiếu"
            defaultValue={prefs.footer}
            maxLength={160}
            required={false}
          />
          <Flag
            name="signature"
            label="Chỗ ký xác nhận"
            checked={prefs.signature}
          />
        </fieldset>
        <p>
          Áp dụng cho {hotel?.name || session.hotel_id} trên trình duyệt này.
          Múi giờ Việt Nam (UTC+7), tiền tệ VND.
        </p>
        <ErrorNote error={a.error} />
        <button className="button primary">
          <Save size={16} />
          Lưu cài đặt
        </button>
      </form>
      <div className="previewSlip">
        <h2>{hotel?.name}</h2>
        <p>
          {hotel?.address} · {hotel?.phone}
        </p>
        <h3>Phiếu mẫu · {prefs.paper}</h3>
        <p>Phòng · Khách hàng · Ngày nhận</p>
        <hr />
        <b>Tổng cộng (VND)</b>
        <p>{prefs.footer}</p>
        {prefs.signature && <p>Khách hàng　　 Nhân viên</p>}
        <Print title="Phiếu mẫu" label="In thử">
          <p>Kiểm tra khổ in {prefs.paper}</p>
        </Print>
      </div>
    </div>
  )
}
function Print({
  title,
  label,
  children,
  header,
}: {
  title: string
  label: string
  children: ReactNode
  header?: Details['header']
}) {
  const { hotel, session } = useApp(),
    ref = useRef<HTMLDivElement>(null),
    prefs = preferences(session.hotel_id)
  function print() {
    const frame = document.createElement('iframe')
    frame.title = title
    frame.className = 'printFrame'
    document.body.appendChild(frame)
    const doc = frame.contentDocument!,
      win = frame.contentWindow!
    doc.title = title
    doc.documentElement.lang = 'vi'
    const style = doc.createElement('style')
    style.textContent = printCSS
    doc.head.append(style)
    doc.body.className = prefs.paper === '80mm' ? 'roll' : 'sheet'
    doc.body.append(ref.current!.cloneNode(true))
    win.addEventListener('afterprint', () => frame.remove(), { once: true })
    setTimeout(() => frame.remove(), 120000)
    win.focus()
    win.print()
  }
  return (
    <>
      <button type="button" className="button secondary" onClick={print}>
        <Printer size={16} />
        {label}
      </button>
      <div hidden>
        <div ref={ref}>
          <header>
            <strong>{header?.hotel ?? hotel?.name ?? session.hotel_id}</strong>
            <p>{header?.address ?? hotel?.address}</p>
            <p>{header?.phone ?? hotel?.phone}</p>
            <h1>{title}</h1>
          </header>
          {children}
          <footer>
            <p>{prefs.footer}</p>
            {prefs.signature && (
              <div className="sign">
                <span>Khách hàng</span>
                <span>Nhân viên</span>
              </div>
            )}
          </footer>
        </div>
      </div>
    </>
  )
}
export function CheckinPrint({
  booking,
  arrival,
}: {
  booking: Booking
  arrival: string
}) {
  return (
    <Print title="Phiếu nhận phòng" label="In phiếu nhận phòng">
      <p>Mã đặt phòng {booking.reference}</p>
      <h2>{booking.guest_name}</h2>
      <p>
        Phòng {booking.room} · {booking.guests} khách
      </p>
      <p>Nhận {stamp(arrival)}</p>
      <p>Dự kiến trả {dateVN(booking.departure)}</p>
      {booking.price_vnd != null && (
        <p>Giá thỏa thuận nếu tính theo ngày {money(booking.price_vnd)}</p>
      )}
    </Print>
  )
}
export function VoucherPrint({
  v,
  invoice,
}: {
  v: Voucher
  invoice?: Details
}) {
  const title = v.kind === 'income' ? 'Phiếu thu' : 'Phiếu chi'
  return (
    <Print
      title={title}
      header={invoice?.header}
      label={'In ' + title.toLowerCase()}
    >
      <p>Số phiếu {v.id}</p>
      <p>{stamp(v.created)}</p>
      {v.invoice_id && <p>Hóa đơn {v.invoice_id}</p>}
      {invoice && (
        <p>
          Phòng {invoice.header.room} · {invoice.header.guest}
        </p>
      )}
      <h2>{money(v.amount_vnd)}</h2>
      <p>
        {methods[v.method]} {v.bank_ref}
      </p>
      <p>{v.note}</p>
    </Print>
  )
}
export function Lines({ lines }: { lines: Charge[] }) {
  return (
    <div className="billLines">
      {lines.map((line, i) => (
        <div key={i}>
          <span>
            {line.name} {line.date && dateVN(line.date)}
            <small>
              {line.quantity} {line.unit} × {money(line.price_vnd)}
              {line.weekend_vnd
                ? ` + cuối tuần ${money(line.weekend_vnd)}`
                : ''}
              {line.rate_carried_forward ? ' · Giữ giá kỳ trước' : ''}
            </small>
          </span>
          <b>{money(line.total_vnd)}</b>
        </div>
      ))}
    </div>
  )
}
export function InvoicePrint({ invoice: i }: { invoice: Details }) {
  const h = i.header
  return (
    <Print title="Hóa đơn thanh toán nội bộ" label="In hóa đơn" header={h}>
      <p>
        Số {i.id} · {stamp(i.issued)}
      </p>
      <h2>
        {h.guest} · Phòng {h.room}
      </h2>
      <p>
        {h.reference} · {modes[h.mode]}
      </p>
      <p>Nhận {stamp(h.arrival)}</p>
      <p>Trả {stamp(h.departure)}</p>
      {h.transfers.map((t, n) => (
        <p key={n}>
          {t.previous} → {t.room} · {stamp(t.at)}
        </p>
      ))}
      <Lines lines={i.lines} />
      <h2>Tổng cộng {money(i.total_vnd)}</h2>
      {i.payments.map((v) => (
        <p key={v.id}>
          {methods[v.method]} · {money(v.amount_vnd)} · {stamp(v.created)}
        </p>
      ))}
      <p>Đã thu {money(i.paid_vnd)}</p>
      <b>Còn lại {money(i.balance_vnd)}</b>
      {i.balance_vnd > 0 && (
        <p>
          {i.debtor_name} · Hạn {dateVN(i.due_date)}
        </p>
      )}
    </Print>
  )
}
