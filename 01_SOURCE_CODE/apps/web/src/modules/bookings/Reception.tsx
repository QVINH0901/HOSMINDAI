import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ScanModal } from '../checkin/ScanModal'
import { RoomDetail } from './RoomDetail'
import { SearchBox, Choice } from '../../shared/operations'

import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Plus,
  Check,
  DoorOpen,
  FileSpreadsheet,
  BedDouble,
  Clock3,
  LockKeyhole,
  Building2,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useApp } from '../../app/context'
import { ApiError, bookingError, fieldNames } from '../../shared/api'
import type { Booking, Preview, Room } from '../../shared/types'
import {
  dateKey,
  dateVN,
  Empty,
  ErrorNote,
  IconButton,
  Modal,
  Spinner,
  useAction,
} from '../../shared/ui'

const blank = (room = '') => ({
  source: 'DIRECT',
  reference: '',
  guest_name: '',
  room,
  arrival: dateKey(),
  departure: dateKey(new Date(), 1),
  guests: 1,
  price_vnd: '',
})
function BookingModal({
  initialRoom,
  initialTab,
  onClose,
}: {
  initialRoom?: string
  initialTab: 'manual' | 'import'
  onClose: () => void
}) {
  const app = useApp(),
    action = useAction()
  const [values, setValues] = useState(blank(initialRoom)),
    [preview, setPreview] = useState<Preview | null>(null),
    [file, setFile] = useState<File | null>(null),
    [rows, setRows] = useState<string[][]>([]),
    [serverHeaders, setServerHeaders] = useState<string[]>([]),
    [mapping, setMapping] = useState<Record<string, string>>({}),
    [step, setStep] = useState<'choose' | 'preview' | 'done'>('choose'),
    [created, setCreated] = useState(0),
    [tab, setTab] = useState(initialTab)
  const sourceRows = rows[0] || serverHeaders,
    headers = [
      'source',
      'reference',
      'guest_name',
      'room',
      'arrival',
      'departure',
      'guests',
      'price_vnd',
    ] as const
  function csv(raw: string) {
    const lines = raw
      .replace(/^\uFEFF/, '')
      .trim()
      .split(/\r?\n/)
    const sep =
      (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length
        ? ';'
        : ','
    return lines.map((line) => {
      const out: string[] = []
      let value = '',
        quoted = false
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"' && quoted && line[i + 1] === '"') {
          value += '"'
          i++
        } else if (line[i] === '"') {
          quoted = !quoted
        } else if (line[i] === sep && !quoted) {
          out.push(value)
          value = ''
        } else value += line[i]
      }
      out.push(value)
      return out
    })
  }
  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(null)
    setPreview(null)
    setRows([])
    setServerHeaders([])
    setStep('choose')
    setMapping({})
    action.setError('')
    try {
      if (f.size > 4_000_000) throw Error('Tệp tối đa 4 MB.')
      if (!f.size) throw Error('Tệp trống.')
      if (f.name.toLowerCase().endsWith('.csv')) {
        const table = csv(await f.text())
        setRows(table.slice(0, 1001))
        setStep('preview')
      } else if (f.name.toLowerCase().endsWith('.xlsx')) setStep('preview')
      else throw Error('Chỉ hỗ trợ tệp CSV hoặc XLSX.')
      setFile(f)
    } catch (e) {
      action.setError(e instanceof Error ? e.message : 'Không đọc được tệp.')
    } finally {
      e.target.value = ''
    }
  }
  async function inspect() {
    if (!file) return
    setPreview(null)
    const data = new FormData()
    data.append('file', file)
    data.append('mapping', JSON.stringify(mapping))
    await action.run(async () => {
      try {
        const result = await app.client.post<Preview>('/bookings/import', {
          body: data,
        })
        setPreview(result)
        setStep('preview')
        if (result.valid < 1)
          action.setError(
            'Tệp không có dòng nào hợp lệ. Hãy kiểm tra lỗi theo từng dòng.',
          )
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 422 &&
          error.detail?.headers
        ) {
          setServerHeaders(error.detail.headers)
          setRows([])
          setPreview(null)
          setStep('preview')
          action.setError(
            'Ghép các cột bên dưới với trường booking rồi kiểm tra lại.',
          )
          return
        }
        throw error
      }
    })
  }
  async function confirmImport() {
    if (!preview) return
    await action.run(async () => {
      const result = await app.client.post<{ created: number }>(
        '/bookings/import/{batch_id}/confirm',
        {
          id: preview.batch_id,
        },
      )
      setCreated(result.created)
      setStep('done')
      await app.refresh()
      app.toast(`Đã thêm ${result.created} booking.`)
    })
  }
  async function manual(e: FormEvent) {
    e.preventDefault()
    await action.run(async () => {
      await app.client.post('/bookings', {
        body: {
          ...values,
          guests: Number(values.guests),
          price_vnd: values.price_vnd ? Number(values.price_vnd) : null,
        },
      })
      setStep('done')
      setCreated(1)
      await app.refresh()
      app.toast(`Đã tạo booking phòng ${values.room}.`)
    })
  }
  const issues = preview?.rows.filter((r) => r.error) || []
  return (
    <Modal
      title={
        step === 'done'
          ? tab === 'manual'
            ? 'Đã tạo booking'
            : 'Đã nhập booking'
          : 'Thêm đặt phòng'
      }
      close={onClose}
      busy={action.busy}
      wide
    >
      {step === 'done' ? (
        <div className="importComplete">
          <span>
            <Check size={21} />
          </span>
          <h3>{created} booking đã sẵn sàng</h3>
          <p>Đã cập nhật danh sách đặt phòng và sơ đồ phòng.</p>
          <button className="button primary" onClick={onClose}>
            Xong <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <>
          <div className="tabs" role="tablist">
            <button
              className={tab === 'import' ? 'active' : ''}
              onClick={() => {
                setTab('import')
                setStep('choose')
              }}
              role="tab"
            >
              Import PMS/OTA
            </button>
            <button
              className={tab === 'manual' ? 'active' : ''}
              onClick={() => {
                setTab('manual')
                setStep('choose')
              }}
              role="tab"
            >
              Tạo thủ công
            </button>
          </div>
          {tab === 'manual' ? (
            <form className="bookingForm" onSubmit={manual}>
              <label>
                Nguồn đặt
                <select
                  value={values.source}
                  onChange={(e) =>
                    setValues({ ...values, source: e.target.value })
                  }
                >
                  <option>DIRECT</option>
                  <option>OTA</option>
                  <option>PMS</option>
                  <option>PHONE</option>
                </select>
              </label>
              <label>
                Mã đặt phòng
                <input
                  required
                  value={values.reference}
                  onChange={(e) =>
                    setValues({ ...values, reference: e.target.value })
                  }
                  maxLength={96}
                  placeholder="VD. OTA-2026-001"
                />
              </label>
              <label className="spanTwo">
                Tên khách
                <input
                  required
                  value={values.guest_name}
                  onChange={(e) =>
                    setValues({ ...values, guest_name: e.target.value })
                  }
                  maxLength={140}
                />
              </label>
              <label>
                Số phòng
                <input
                  required
                  value={values.room}
                  list="room-options"
                  onChange={(e) =>
                    setValues({ ...values, room: e.target.value })
                  }
                  maxLength={24}
                />
                <datalist id="room-options">
                  {app.rooms
                    .filter((r) => r.active)
                    .map((r) => (
                      <option key={r.id} value={r.code} />
                    ))}
                </datalist>
              </label>
              <label>
                Số khách
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={values.guests}
                  onChange={(e) =>
                    setValues({ ...values, guests: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                Ngày đến
                <input
                  type="date"
                  required
                  value={values.arrival}
                  onChange={(e) =>
                    setValues({ ...values, arrival: e.target.value })
                  }
                />
              </label>
              <label>
                Ngày đi
                <input
                  type="date"
                  required
                  value={values.departure}
                  onChange={(e) =>
                    setValues({ ...values, departure: e.target.value })
                  }
                />
              </label>
              <label className="spanTwo">
                Giá thỏa thuận mỗi ngày · VND{' '}
                <span className="optionalField">tùy chọn</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  max="2000000000"
                  value={values.price_vnd}
                  onChange={(e) =>
                    setValues({ ...values, price_vnd: e.target.value })
                  }
                  placeholder="Để trống để dùng bảng giá"
                />
              </label>
              <ErrorNote error={action.error} />
              <button className="button primary spanTwo" disabled={action.busy}>
                {action.busy ? <Spinner /> : <Check size={17} />} Tạo booking
                thủ công
              </button>
            </form>
          ) : (
            <section className="importContent">
              <div className="importActions">
                <div className="templateDownload">
                  <FileSpreadsheet size={21} />
                  <span>
                    <b>Mẫu CSV của nhóm</b>
                    <small>10 booking giả lập · 8 trường</small>
                  </span>
                  <a
                    className="iconBtn"
                    href="/bookings-10.csv"
                    download
                    aria-label="Tải CSV mẫu"
                    title="Tải CSV mẫu"
                  >
                    <ArrowDownToLine size={18} />
                  </a>
                </div>
                <label className="button secondary importFileLabel">
                  <input
                    disabled={action.busy}
                    type="file"
                    accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={choose}
                  />
                  Chọn tệp CSV/XLSX <FileSpreadsheet size={17} />
                </label>
              </div>
              <ErrorNote error={action.error} />
              {file ? (
                <>
                  <div className="selectedFile">
                    <FileSpreadsheet size={18} />
                    <b>{file.name}</b>
                    <span>{(file.size / 1024).toFixed(0)} KB</span>
                    <IconButton
                      title="Bỏ tệp"
                      disabled={action.busy}
                      icon={X}
                      onClick={() => {
                        setFile(null)
                        setRows([])
                        setServerHeaders([])
                        setPreview(null)
                        setStep('choose')
                        action.setError('')
                      }}
                    />
                  </div>
                  {sourceRows.length || preview ? (
                    <div className="mappingTable">
                      <div className="sectionMiniHead">
                        <div>
                          <span className="eyebrow">
                            {preview
                              ? `${preview.valid} DÒNG HỢP LỆ`
                              : `${Math.max(rows.length - 1, 0)} DÒNG · ${sourceRows.length} CỘT`}
                          </span>
                          <h3>
                            {preview
                              ? 'Kết quả xem trước'
                              : 'Đối chiếu tên cột'}
                          </h3>
                        </div>
                        <button
                          className="button ghost small"
                          onClick={() => void inspect()}
                          disabled={action.busy}
                        >
                          <ArrowUpRight size={15} /> Kiểm tra lại
                        </button>
                      </div>
                      {sourceRows.length ? (
                        <div className="mappingHeaders">
                          {sourceRows.map((header, index) => (
                            <div key={`${header}-${index}`}>
                              <span title={header}>
                                {header || `Cột ${index + 1}`}
                              </span>
                              <select
                                aria-label={`Ghép cột ${header || index + 1}`}
                                disabled={action.busy}
                                value={mapping[header] ?? 'auto'}
                                onChange={(e) => {
                                  const next = { ...mapping }
                                  if (e.target.value === 'auto')
                                    delete next[header]
                                  else next[header] = e.target.value
                                  setMapping(next)
                                  setPreview(null)
                                }}
                              >
                                <option value="auto">Tự nhận diện</option>
                                <option value="">Bỏ qua</option>
                                {headers.map((field) => (
                                  <option key={field} value={field}>
                                    {fieldNames[field]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {preview ? (
                        <div className="tableScroll">
                          <table className="dataTable importTable">
                            <thead>
                              <tr>
                                <th>Dòng</th>
                                <th>Mã booking</th>
                                <th>Khách</th>
                                <th>Phòng</th>
                                <th>Ngày đến</th>
                                <th>Trạng thái</th>
                              </tr>
                            </thead>
                            <tbody>
                              {preview.rows.map((row) => (
                                <tr key={row.line}>
                                  <td>{row.line}</td>
                                  <td>{row.data?.reference || '—'}</td>
                                  <td>{row.data?.guest_name || '—'}</td>
                                  <td>{row.data?.room || '—'}</td>
                                  <td>{row.data?.arrival || '—'}</td>
                                  <td>
                                    {row.error ? (
                                      <span className="badge red">
                                        {typeof row.error === 'string'
                                          ? bookingError[row.error] || row.error
                                          : row.error
                                              .map((x) => x.reason)
                                              .join(', ')}
                                      </span>
                                    ) : (
                                      <span className="badge green">
                                        Hợp lệ
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : rows.length > 1 ? (
                        <div className="tableScroll">
                          <table className="dataTable importTable">
                            <thead>
                              <tr>
                                {sourceRows.slice(0, 6).map((header, index) => (
                                  <th key={index}>{header}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.slice(1, 5).map((row, index) => (
                                <tr key={index}>
                                  {sourceRows.slice(0, 6).map((_, i) => (
                                    <td key={`${index}-${i}`}>
                                      {row[i] || '—'}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="note amber">
                          <ShieldAlert size={17} />
                          Tệp XLSX sẽ được đọc an toàn trên máy chủ khi bạn bấm
                          kiểm tra.
                        </p>
                      )}
                      {issues.length ? (
                        <p className="note amber">
                          <ShieldAlert size={17} />
                          {issues.length} dòng cần sửa hoặc đã trùng. Backend
                          chỉ xác nhận các dòng hợp lệ.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {!preview ? (
                    <button
                      className="button primary block"
                      disabled={!file || action.busy}
                      onClick={() => void inspect()}
                    >
                      {action.busy ? <Spinner /> : <ShieldCheck size={17} />}{' '}
                      Kiểm tra và xem trước
                    </button>
                  ) : (
                    <button
                      className="button primary block"
                      disabled={action.busy || !preview.valid}
                      onClick={() => void confirmImport()}
                    >
                      {action.busy ? <Spinner /> : <Check size={17} />} Xác nhận
                      nhập {preview.valid} booking
                    </button>
                  )}
                </>
              ) : null}
            </section>
          )}
        </>
      )}
    </Modal>
  )
}

const states = {
  available: ['Trống', 'free', DoorOpen],
  checked_in: ['Đang ở', 'in', BedDouble],
  reserved: ['Chờ nhận', 'arrival', LogIn],
  disabled: ['Tạm khóa', 'locked', LockKeyhole],
} as const
export function Reception({
  page,
}: {
  page: 'reception' | 'bookings' | 'inhouse'
}) {
  const app = useApp(),
    desk = app.session.role !== 'staff',
    today = dateKey(),
    map = page === 'reception'
  const [search, setSearch] = useState(''),
    [floor, setFloor] = useState(''),
    [status, setStatus] = useState(''),
    [tab, setTab] = useState(
      page === 'bookings'
        ? 'reserved'
        : page === 'inhouse'
          ? 'checked_in'
          : 'today',
    )
  const [create, setCreate] = useState<{
      tab: 'manual' | 'import'
      room?: string
    }>(),
    [scan, setScan] = useState<Booking>(),
    [detail, show] = useState<Booking>(),
    [limit, setLimit] = useState(30)
  const current = app.bookings.filter(
    (b) => b.status === 'reserved' && b.arrival <= today && b.departure > today,
  )
  const occupied = new Map(
    [...current, ...app.bookings.filter((b) => b.status === 'checked_in')].map(
      (b) => [b.room, b],
    ),
  )
  const rooms: Room[] = [...app.rooms]
  for (const [code, b] of occupied)
    if (!rooms.some((r) => r.code === code))
      rooms.push({
        code,
        id: code,
        active: true,
        status: b.status === 'reserved' ? 'reserved' : 'checked_in',
        room_type_id: '',
        floor_id: 'external',
      })
  const floors = [
    ...app.floors,
    { id: 'external', name: 'Ngoài danh mục', number: 0 },
  ].filter((f) => rooms.some((r) => r.floor_id === f.id))
  const match = (room: string, b?: Booking) =>
    `${room} ${b?.guest_name || ''} ${b?.reference || ''}`
      .toLocaleLowerCase('vi')
      .includes(search.trim().toLocaleLowerCase('vi'))
  const filtered = rooms.filter(
    (r) =>
      (!floor || floor === r.floor_id) &&
      (!status || status === r.status) &&
      match(r.code, occupied.get(r.code)),
  )
  const rows = (
    tab === 'today'
      ? current
      : app.bookings.filter((b) => tab === 'all' || b.status === tab)
  )
    .filter((b) => match(b.room, b))
    .sort(
      (a, b) =>
        a.arrival.localeCompare(b.arrival) || a.room.localeCompare(b.room),
    )
  const urgent = app.alerts.filter(
    (a) => a.severity === 'red' && !a.acknowledged_at,
  ).length
  return (
    <div className="deskMap">
      <div className="deskHead">
        {map && (
          <div>
            <h1>Sơ đồ khách sạn</h1>
            <p>
              <CalendarDays size={15} />
              {dateVN(today)} · {app.rooms.length} phòng · {app.floors.length}{' '}
              tầng
            </p>
          </div>
        )}
        {desk && (
          <div className="deskButtons">
            <a
              className="iconBtn"
              href="/bookings-10.csv"
              download
              title="Tải CSV mẫu"
              aria-label="Tải CSV mẫu"
            >
              <ArrowDownToLine size={18} />
            </a>
            <button
              className="button"
              aria-label="Import Booking CSV/XLSX"
              onClick={() => setCreate({ tab: 'import' })}
            >
              <FileSpreadsheet size={17} />
              Import CSV/XLSX
            </button>
            <button
              className="button primary"
              onClick={() => setCreate({ tab: 'manual' })}
            >
              <Plus size={17} />
              Tạo booking
            </button>
          </div>
        )}
      </div>
      {urgent > 0 && (
        <div className="globalNotice red">
          <ShieldAlert size={17} />
          <span>{urgent} cảnh báo khẩn</span>
          <button onClick={() => app.go('dispatch')}>Mở điều phối</button>
        </div>
      )}
      {map && (
        <>
          <div className="stateBar" aria-label="Lọc trạng thái phòng">
            {(Object.keys(states) as Room['status'][]).map((s) => {
              const [label, css, Icon] = states[s]
              return (
                <button
                  key={s}
                  className={css}
                  aria-pressed={status === s}
                  onClick={() => setStatus(status === s ? '' : s)}
                >
                  <span>
                    <Icon size={19} />
                  </span>
                  <div>
                    <small>{label}</small>
                    <strong>
                      {rooms.filter((r) => r.status === s).length}
                    </strong>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="opTools mapTools">
            <h2>Sơ đồ trạng thái phòng</h2>
            <SearchBox
              value={search}
              set={setSearch}
              placeholder={desk ? 'Tìm phòng, khách, mã đặt' : 'Tìm phòng'}
            />
            <Choice
              label=""
              name="floor"
              value={floor}
              onChange={setFloor}
              options={Object.fromEntries(floors.map((f) => [f.id, f.name]))}
              optional="Tất cả tầng"
            />
            {(floor || status || search) && (
              <button
                className="button ghost"
                onClick={() => {
                  setStatus('')
                  setSearch('')
                  setFloor('')
                }}
              >
                Xóa lọc
              </button>
            )}
          </div>
          {!filtered.length && (
            <Empty icon={Building2}>Không có phòng phù hợp.</Empty>
          )}
          {floors.map((f) => {
            const list = filtered.filter((r) => r.floor_id === f.id)
            return (
              list.length > 0 && (
                <section key={f.id} className="deskFloor">
                  <h3>
                    <Building2 size={16} />
                    {f.name}
                    <small>{list.length} phòng</small>
                  </h3>
                  <div className="deskRooms">
                    {list.map((r) => {
                      const [label, css, Icon] = states[r.status],
                        b = occupied.get(r.code),
                        type = app.types.find((t) => t.id === r.room_type_id),
                        stay =
                          b &&
                          app.stays.find(
                            (s) => s.booking_id === b.id && !s.closed_at,
                          )
                      return (
                        <button
                          key={r.id}
                          className={'roomTile ' + css}
                          disabled={
                            desk &&
                            (!r.active || (!b && r.status !== 'available'))
                          }
                          onClick={() => {
                            if (!desk) {
                              app.go('cleaning')
                              return
                            }
                            if (b) show(b)
                            else setCreate({ tab: 'manual', room: r.code })
                          }}
                        >
                          <div className="tileHead">
                            <strong>{r.code}</strong>
                            <span>
                              <Icon size={14} />
                              {label}
                            </span>
                          </div>
                          <div className="tileName">
                            {b?.guest_name || type?.name || 'PMS / OTA'}
                          </div>
                          <div className="tileFoot">
                            {b ? (
                              <>
                                <CalendarDays size={13} />
                                {dateVN(b.arrival).slice(0, 5)} →{' '}
                                {dateVN(b.departure).slice(0, 5)}
                                {stay && !stay.declared_at && (
                                  <Clock3 size={15} aria-label="Chờ khai báo" />
                                )}
                              </>
                            ) : (
                              <>
                                <BedDouble size={14} />
                                {type?.capacity ?? '–'} khách
                              </>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </section>
              )
            )
          })}
        </>
      )}
      {desk && (
        <section className="bookingBoard">
          <div className="opTools">
            <h2>Danh sách đặt phòng</h2>
            {!map && (
              <SearchBox
                value={search}
                set={setSearch}
                placeholder="Tìm phòng, khách, mã đặt"
              />
            )}
            <Choice
              label=""
              name="booking-filter"
              value={tab}
              onChange={setTab}
              options={{
                today: 'Chờ nhận hôm nay',
                reserved: 'Khách đặt phòng',
                checked_in: 'Đang lưu trú',
                checked_out: 'Đã trả',
                all: 'Tất cả',
              }}
            />
          </div>
          {rows.slice(0, limit).map((b) => (
            <button
              key={b.id}
              className="deskBooking"
              onClick={() => (b.status === 'reserved' ? setScan(b) : show(b))}
            >
              <strong>{b.room}</strong>
              <div>
                <b>{b.guest_name}</b>
                <small>
                  {b.reference} · {b.source} · {b.guests} khách
                </small>
              </div>
              <span>
                {dateVN(b.arrival)} → {dateVN(b.departure)}
              </span>
              <span
                className={
                  'badge ' + (b.status === 'reserved' ? 'amber' : 'green')
                }
              >
                {b.status === 'reserved'
                  ? 'Nhận phòng'
                  : b.status === 'checked_in'
                    ? 'Đang ở'
                    : 'Đã trả'}
              </span>
              <ArrowRight size={16} />
            </button>
          ))}
          {!rows.length && <Empty>Chưa có đơn phù hợp.</Empty>}
          {limit < rows.length && (
            <button className="button" onClick={() => setLimit(limit + 30)}>
              Xem thêm
            </button>
          )}
        </section>
      )}
      {create && (
        <BookingModal
          initialTab={create.tab}
          initialRoom={create.room}
          onClose={() => setCreate(undefined)}
        />
      )}
      {scan && <ScanModal booking={scan} onClose={() => setScan(undefined)} />}
      {detail && (
        <RoomDetail
          booking={app.bookings.find((b) => b.id === detail.id) || detail}
          close={() => show(undefined)}
          scan={() => {
            show(undefined)
            setScan(detail)
          }}
        />
      )}
    </div>
  )
}
