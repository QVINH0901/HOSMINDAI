import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  Camera,
  CalendarDays,
  Check,
  DoorOpen,
  ImagePlus,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useApp } from '../../app/context'
import { fieldNames } from '../../shared/api'
import type { Booking, Confirmed, Scan } from '../../shared/types'
import {
  Empty,
  ErrorNote,
  Modal,
  Spinner,
  Timer,
  useAction,
} from '../../shared/ui'

import { CheckinPrint, preferences } from '../operations/Print'
import { Choice, modes } from '../../shared/operations'
export function guestUrl(token: string, room: string, stay: string) {
  return `${location.origin}/#${new URLSearchParams({ guest: token, room, stay })}`
}

export function ScanModal({
  booking,
  onClose,
}: {
  booking: Booking
  onClose: () => void
}) {
  const app = useApp(),
    action = useAction(),
    input = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null),
    measurementRequest = useRef<Promise<string | null> | null>(null)
  const [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(''),
    [result, setResult] = useState<Scan | null>(null),
    [manual, setManual] = useState(false),
    [confirmed, setConfirmed] = useState<Confirmed | null>(null),
    [values, setValues] = useState<Record<string, string>>({}),
    [permit, setPermit] = useState(''),
    [rate, setRate] = useState(() => preferences(app.session.hotel_id).mode),
    [arrival, setArrival] = useState(''),
    [measurementId, setMeasurementId] = useState<string | null>(null),
    [measurementWarning, setMeasurementWarning] = useState(false)
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  useEffect(() => {
    let active = true
    const pending = app.client
      .post<{ measurement_id: string }>('/checkin/{booking_id}/start', {
        id: booking.id,
      })
      .then((result) => {
        if (active) setMeasurementId(result.measurement_id)
        return result.measurement_id
      })
      .catch(() => {
        if (active) setMeasurementWarning(true)
        return null
      })
    measurementRequest.current = pending
    return () => {
      active = false
    }
  }, [app.client, booking.id])
  const addFile = (f?: File) => {
    if (!f) return
    if (f.size > 8_000_000 || !['image/png', 'image/jpeg'].includes(f.type)) {
      action.setError('Vui lòng chọn ảnh JPEG hoặc PNG tối đa 8 MB.')
      return
    }
    if (preview) URL.revokeObjectURL(preview)
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
    setManual(false)
    setValues({})
    action.setError('')
  }
  async function scan() {
    if (!file) return
    await action.run(async () => {
      const fd = new FormData()
      fd.append('file', file)
      const r = await app.client.post<Scan>('/checkin/{booking_id}/scan', {
        id: booking.id,
        body: fd,
      })
      setResult(r)
      setManual(false)
      setValues(r.fields)
      action.setError(
        r.review_fields.length
          ? 'Vui lòng đối chiếu các trường đang đánh dấu với hộ chiếu gốc.'
          : '',
      )
    })
  }
  async function confirm() {
    const identity = Object.fromEntries(
      [
        'full_name',
        'passport_number',
        'nationality',
        'birth_date',
        'expiry_date',
        'sex',
      ]
        .filter((k) => values[k] !== undefined)
        .map((k) => [k, values[k]]),
    )
    const complete = [
      'full_name',
      'passport_number',
      'nationality',
      'birth_date',
      'expiry_date',
      'sex',
    ].every((k) => identity[k])
    if (!result && !manual) {
      action.setError('Quét hộ chiếu hoặc chọn nhập thông tin thủ công.')
      return
    }
    if (!complete) {
      setManual(true)
      action.setError('Cần kiểm tra và điền đủ sáu trường trước khi xác nhận.')
      return
    }
    await action.run(async () => {
      const activeMeasurementId =
        measurementId || (await measurementRequest.current?.catch(() => null)) || undefined
      const res = await app.client.post<Confirmed>(
        '/checkin/{booking_id}/confirm',
        {
          id: booking.id,
          body: {
            scan_id: result?.scan_id,
            reviewed: true,
            rate_mode: rate,
            corrections: identity,
            measurement_id: activeMeasurementId,
            permit_until: permit || null,
            arrived_at: arrival ? arrival + '+07:00' : null,
          },
        },
      )
      setConfirmed(res)
      app.addPass({
        room: booking.room,
        stayId: res.stay_id,
        token: res.guest_token,
      })
      setFile(null)
      setResult(null)
      setValues({})
      setPreview('')
      setPermit('')
      setArrival('')
      action.setError('')
      await app.refresh()
      app.toast(`Đã xác nhận nhận phòng ${booking.room}.`)
    })
  }
  const tokenUrl = confirmed
    ? guestUrl(confirmed.guest_token, booking.room, confirmed.stay_id)
    : ''
  const update = (key: string, value: string) =>
    setValues((x) => ({
      ...x,
      [key]: ['passport_number', 'nationality'].includes(key)
        ? value.toUpperCase()
        : value,
    }))
  return (
    <Modal
      title={confirmed ? 'Đã xác nhận check-in' : 'Check-in thông minh'}
      close={onClose}
      busy={action.busy}
      wide
    >
      {confirmed ? (
        <div className="confirmedLayout">
          <section className="confirmSummary">
            <span className="successIcon">
              <Check size={23} />
            </span>
            <span className="eyebrow">HỒ SƠ LƯU TRÚ ĐÃ TẠO</span>
            <h3>
              Phòng {booking.room}
              <br />
              {booking.guest_name}
            </h3>
            <p>
              Đã đóng phiên quét và xóa ảnh tạm. Hồ sơ được lưu mã hóa trên máy
              chủ.
            </p>
            <ErrorNote error={action.error} />
            <div className="countdownPanel">
              <span>
                <CalendarDays size={17} /> MỐC NHẮC KHAI BÁO
              </span>
              <Timer until={confirmed.paper_reminder_at} warning={3600} />
              <small>
                Nhắc hồ sơ giấy · Khai trực tuyến ngay khi nhận khách.
              </small>
            </div>
            <button
              className="button primary block"
              onClick={() =>
                void action.run(() =>
                  app.client.download(
                    '/stays/{stay_id}/declaration.csv',
                    { id: confirmed.stay_id },
                    `tam-tru-${booking.room}.csv`,
                  ),
                )
              }
            >
              <ArrowDownToLine size={17} /> Xuất dữ liệu khai báo
            </button>
            <button
              className="button secondary block"
              onClick={() => {
                app.go('guest')
                onClose()
              }}
            >
              <DoorOpen size={17} /> Xem cổng khách <ArrowRight size={16} />
            </button>
            <CheckinPrint booking={booking} arrival={confirmed.arrival} />
            <button className="button ghost block" onClick={onClose}>
              Đóng hồ sơ
            </button>
          </section>
          <section className="qrPanel">
            <div className="qrCanvas">
              <QRCodeSVG
                value={tokenUrl}
                size={198}
                level="M"
                marginSize={4}
                fgColor="#10291f"
                bgColor="#ffffff"
              />
            </div>
            <span className="eyebrow">
              MÃ CỔNG LƯU TRÚ · PHÒNG {booking.room}
            </span>
            <p>Khách quét mã này để gửi yêu cầu và theo dõi tiến độ.</p>
            <button
              className="button secondary"
              onClick={() =>
                void action.run(async () => {
                  if (!navigator.clipboard)
                    throw Error(
                      'Trình duyệt chưa hỗ trợ sao chép. Vui lòng quét mã QR.',
                    )
                  await navigator.clipboard.writeText(tokenUrl)
                  app.toast('Đã sao chép liên kết cổng khách.')
                })
              }
            >
              Sao chép liên kết
            </button>
            <span className="qrSafety">
              <ShieldCheck size={14} /> Mã này cấp quyền cho lượt lưu trú đến
              khi trả phòng.
            </span>
          </section>
        </div>
      ) : (
        <>
          {measurementWarning ? (
            <div className="globalNotice amber" role="status">
              Phiên đo thời gian chưa kết nối được; hệ thống vẫn ghi nhận kết quả đối chiếu
              OCR nhưng thời lượng có thể để trống.
            </div>
          ) : null}
          <div className="scanGuestHead">
            <div className="scanRoom">
              <span className="roomTag">PHÒNG</span>
              <b>{booking.room}</b>
            </div>
            <div>
              <b>{booking.guest_name}</b>
              <span>
                {booking.arrival.split('-').reverse().join('/')} —{' '}
                {booking.departure.split('-').reverse().join('/')} ·{' '}
                {booking.guests} khách
              </span>
            </div>
            <span className="safeChip">
              <ShieldCheck size={14} /> Ảnh được mã hóa
            </span>
          </div>
          <div className="scanColumns">
            <section className="capturePane">
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png"
                aria-label="Tải ảnh hộ chiếu"
                className="visuallyHidden"
                onChange={(e) => {
                  addFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <input
                ref={camera}
                type="file"
                accept="image/jpeg,image/png"
                aria-label="Camera hộ chiếu"
                capture="environment"
                className="visuallyHidden"
                onChange={(e) => {
                  addFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              {preview ? (
                <div className="capturePreview">
                  <img src={preview} alt="Ảnh hộ chiếu cần đối chiếu" />
                  <button
                    type="button"
                    className="removeCapture"
                    aria-label="Xóa ảnh đã chọn"
                    disabled={action.busy}
                    onClick={() => {
                      URL.revokeObjectURL(preview)
                      setPreview('')
                      setFile(null)
                      setResult(null)
                      setValues({})
                      setManual(false)
                    }}
                  >
                    <X size={16} />
                  </button>
                  <span>
                    <ImagePlus size={14} /> Ảnh chỉ lưu tạm để nhân viên đối
                    chiếu
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  className="captureDrop"
                  onClick={() => input.current?.click()}
                >
                  <span>
                    <Camera size={25} />
                  </span>
                  <b>Chụp hoặc tải ảnh hộ chiếu</b>
                  <small>Ảnh JPEG/PNG · tối đa 8 MB</small>
                  <span className="captureAction">
                    <ImagePlus size={16} /> Chọn ảnh
                  </span>
                </button>
              )}
              {!file && (
                <div className="grid gap-2 mt-3">
                  <button
                    className="button secondary"
                    onClick={() => camera.current?.click()}
                  >
                    <Camera size={17} /> Chụp ảnh
                  </button>
                  {app.demo && (
                    <button
                      className="button secondary"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(async () => {
                          const res = await fetch('/synthetic-1.png')
                          if (!res.ok) throw Error('Không tải được ảnh mẫu.')
                          addFile(
                            new File([await res.blob()], 'synthetic-1.png', {
                              type: 'image/png',
                            }),
                          )
                        })
                      }
                    >
                      Dùng ảnh MRZ giả lập
                    </button>
                  )}
                </div>
              )}
              {!result && !manual && <ErrorNote error={action.error} />}
              <div className="captureActions">
                {file && (
                  <button
                    className="button primary block"
                    disabled={action.busy}
                    onClick={() => void scan()}
                  >
                    {action.busy ? <Spinner /> : <ScanLine size={17} />} Đọc
                    vùng MRZ
                  </button>
                )}
                <button
                  className="button ghost block"
                  disabled={action.busy || manual}
                  onClick={() => {
                    action.setError('')
                    setManual(true)
                    setValues({})
                    setResult(null)
                  }}
                >
                  <Check size={16} /> Nhập tay sáu trường
                </button>
              </div>
            </section>
            <section className="mrzPane">
              <div className="sectionMiniHead">
                <div>
                  <span className="eyebrow">ĐỐI CHIẾU NHÂN VIÊN</span>
                  <h3>
                    {result || manual
                      ? 'Thông tin hộ chiếu'
                      : 'Chưa có dữ liệu quét'}
                  </h3>
                </div>
                {result ? (
                  <span
                    className={`badge ${result.review_fields.length ? 'amber' : 'green'}`}
                  >
                    <ShieldAlert size={14} />
                    {result.review_fields.length
                      ? `${result.review_fields.length} trường cần xem`
                      : '4 check digit đã đạt'}
                  </span>
                ) : null}
              </div>
              {result || manual ? (
                <>
                  <div className="identityForm">
                    {(
                      [
                        { key: 'full_name' },
                        { key: 'passport_number' },
                        { key: 'nationality' },
                        { key: 'birth_date' },
                        { key: 'sex' },
                        { key: 'expiry_date' },
                      ] as const
                    ).map(({ key }) => (
                      <label
                        key={key}
                        className={
                          key === 'full_name' || key === 'passport_number'
                            ? 'spanTwo'
                            : ''
                        }
                      >
                        {fieldNames[key]}
                        {key === 'sex' ? (
                          <select
                            value={values[key] ?? ''}
                            onChange={(e) => update(key, e.target.value)}
                          >
                            <option value="">Chọn</option>
                            <option value="M">Nam</option>
                            <option value="F">Nữ</option>
                            <option value="X">Khác</option>
                          </select>
                        ) : (
                          <input
                            aria-label={fieldNames[key]}
                            value={values[key] ?? ''}
                            onChange={(e) => update(key, e.target.value)}
                            type={key.includes('date') ? 'date' : 'text'}
                            autoComplete="off"
                          />
                        )}
                      </label>
                    ))}
                  </div>
                  {result ? (
                    <>
                      <div className="passportCompare">
                        <span className="eyebrow">SỐ HỘ CHIẾU</span>
                        <div className="passportNumber">
                          {Array.from(values.passport_number || '').map(
                            (ch, i) =>
                              (
                                values.passport_number ===
                                result.fields.passport_number
                                  ? result.letter_positions.includes(i)
                                  : /[A-Z]/.test(ch)
                              ) ? (
                                <mark
                                  key={i}
                                  title={`Ký tự chữ tại vị trí ${i + 1}`}
                                >
                                  {ch}
                                </mark>
                              ) : (
                                <span key={i}>{ch}</span>
                              ),
                          )}
                        </div>
                        <small>
                          Vị trí tô vàng là chữ cái. Đối chiếu trực tiếp G / 6
                          với ảnh gốc.
                        </small>
                      </div>
                      <div className="eyebrow">
                        Kiểm tra trên kết quả OCR gốc
                      </div>
                      <div className="digitChecks">
                        {Object.entries(result.checks).map(([key, val]) => (
                          <div
                            key={key}
                            className={val.valid ? 'pass' : 'fail'}
                          >
                            <span>{fieldNames[key] || key}</span>
                            <b>{val.valid ? 'Đạt' : 'Cần xem'}</b>
                          </div>
                        ))}
                      </div>
                      <details className="mrzRaw">
                        <summary>Xem dòng MRZ nhận dạng</summary>
                        <code>{result.lines[0]}</code>
                        <code>{result.lines[1]}</code>
                      </details>
                    </>
                  ) : null}
                  <label className="permitField">
                    Hạn tạm trú nhân viên đã đối chiếu
                    <input
                      type="date"
                      value={permit}
                      onChange={(e) => setPermit(e.target.value)}
                    />
                    <small>
                      Để trống nếu chưa có dữ liệu. Không tự lấy hạn hộ chiếu
                      làm hạn tạm trú.
                    </small>
                  </label>
                  <div className="opTools">
                    <Choice
                      label="Cách tính tiền phòng"
                      name="rate_mode"
                      value={rate}
                      onChange={setRate}
                      options={modes}
                    />
                  </div>
                  <label className="permitField">
                    Giờ khách đến (UTC+7)
                    <input
                      aria-label="Giờ khách đến"
                      type="datetime-local"
                      value={arrival}
                      onChange={(e) => setArrival(e.target.value)}
                    />
                    <small>Bỏ trống để lấy giờ xác nhận hiện tại.</small>
                  </label>
                </>
              ) : (
                <Empty icon={ScanLine}>
                  Chọn ảnh để đọc MRZ. Nhân viên luôn xác nhận trước khi lưu.
                </Empty>
              )}
              {result?.review_fields.length ? (
                <div className="note amber">
                  <ShieldAlert size={17} />
                  Cần đối chiếu{' '}
                  {result.review_fields
                    .map((k) => fieldNames[k] || k)
                    .join(', ')}{' '}
                  với ảnh gốc.
                </div>
              ) : null}
              {result || manual ? (
                <div className="confirmActions">
                  <ErrorNote error={action.error} />
                  <button
                    className="button primary"
                    disabled={action.busy}
                    onClick={() => void confirm()}
                  >
                    {action.busy ? <Spinner /> : <Check size={17} />} Xác nhận
                    check-in
                  </button>
                  <span>
                    <ShieldCheck size={14} /> Xác nhận sẽ xóa ảnh gốc và đóng
                    phiên quét.
                  </span>
                </div>
              ) : null}
            </section>
          </div>
        </>
      )}
    </Modal>
  )
}
