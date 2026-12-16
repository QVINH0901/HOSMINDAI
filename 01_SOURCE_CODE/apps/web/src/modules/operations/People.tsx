import { useState } from 'react'
import { Pencil, UserRoundCheck } from 'lucide-react'
import { useApp } from '../../app/context'
import {
  dateKey,
  dateVN,
  departments,
  IconButton,
  roles,
} from '../../shared/ui'
import {
  Add,
  Amount,
  Choice,
  Edit,
  Field,
  Flag,
  money,
  num,
  SearchBox,
  stamp,
  Table,
  Tag,
  text,
  useData,
  useList,
} from '../../shared/operations'
import type { Booking, Session } from '../../shared/types'

type Staff = {
  id: string
  username: string
  role: Session['role']
  department: string
  shift_start: number
  shift_end: number
  active: boolean
}
type Recipient = Pick<Staff, 'id' | 'username' | 'department'>
type Handover = {
  id: string
  sender_id: string
  receiver_id: string
  note: string
  created: string
  accepted: string | null
  amount_vnd: number
  received_vnd: number | null
  difference_vnd: number | null
}
type Contact = {
  id: string
  name: string
  phone: string | null
  email: string | null
}
type Guest = Pick<
  Booking,
  'guest_name' | 'room' | 'guests' | 'status' | 'arrival' | 'departure'
> & {
  customer_id: string
  booking_id: string
  arrived_at: string | null
  closed_at: string | null
}
type Lost = {
  id: string
  room_id: string
  found: string
  storage: string
  description: string
  returned: string | null
  recipient?: string
  note?: string
}
type Event = {
  at: string
  actor: string
  subject: string
  action: string
  info: Record<string, unknown>
}
const options = {
  reserved: 'Đã đặt',
  checked_in: 'Đang ở',
  checked_out: 'Đã trả',
}
function StaffList() {
  const { client, refresh, session } = useApp(),
    staff = useData<Staff[]>('/staff'),
    [edit, set] = useState<Staff | 'new'>()
  const member = edit === 'new' ? undefined : edit
  return (
    <>
      <div className="opTools">
        <Add label="Thêm nhân viên" click={() => set('new')} />
      </div>
      <Table
        state={staff.state}
        heads={[
          'Tài khoản',
          'Vai trò',
          'Bộ phận',
          'Ca trực',
          'Trạng thái',
          'Sửa',
        ]}
        rows={(staff.data || []).map((s) => [
          s.username,
          roles[s.role],
          departments[s.department],
          `${s.shift_start}:00 → ${s.shift_end}:00`,
          <Tag ok={s.active} />,
          <IconButton
            title={'Sửa ' + s.username}
            icon={Pencil}
            onClick={() => set(s)}
          />,
        ])}
      />
      {edit && (
        <Edit
          title={member ? 'Cập nhật ' + member.username : 'Thêm nhân viên'}
          close={() => set(undefined)}
          save={async (f) => {
            const department = text(f, 'department'),
              password = String(f.get('password') || ''),
              role =
                department === 'management'
                  ? 'manager'
                  : department === 'reception'
                    ? 'reception'
                    : 'staff'
            const body = {
              role,
              department,
              shift_start: num(f, 'shift_start'),
              shift_end: num(f, 'shift_end'),
              active: f.has('active'),
              ...(password ? { password } : {}),
            }
            if (body.shift_start === body.shift_end)
              throw Error('Giờ bắt đầu và kết thúc phải khác nhau.')
            if (member)
              await client.put('/staff/{staff_id}', { id: member.id, body })
            else
              await client.post('/staff', {
                body: { ...body, username: text(f, 'username') },
              })
            set(undefined)
            void refresh()
          }}
        >
          {!member && (
            <Field
              label="Tên tài khoản"
              name="username"
              maxLength={80}
              pattern="[a-zA-Z0-9_.\-]+"
              autoComplete="off"
            />
          )}
          <Choice
            name="department"
            label="Bộ phận & quyền"
            options={departments}
            value={member?.department}
          />
          <Field
            label={member ? 'Mật khẩu mới (nếu đổi)' : 'Mật khẩu (từ 12 ký tự)'}
            type="password"
            name="password"
            minLength={12}
            maxLength={256}
            required={!member}
            autoComplete="new-password"
          />
          <Amount
            name="shift_start"
            label="Bắt đầu (giờ)"
            max={23}
            defaultValue={member?.shift_start ?? 8}
          />
          <Amount
            name="shift_end"
            label="Kết thúc (giờ)"
            max={24}
            defaultValue={member?.shift_end ?? 16}
          />
          <Flag
            name="active"
            label="Tài khoản hoạt động"
            checked={member?.active}
          />
          {member && (
            <p className="spanTwo">
              Đổi bộ phận, mật khẩu hoặc khóa tài khoản sẽ kết thúc các phiên
              đăng nhập{member.id === session.id ? ' của bạn' : ''}.
            </p>
          )}
        </Edit>
      )}
    </>
  )
}
function Handovers({ kind }: { kind: 'shift' | 'cash' }) {
  const app = useApp(),
    cash = kind === 'cash',
    [pending, filter] = useState(false),
    [edit, set] = useState<Handover | 'new'>()
  const list = useList<Handover>('/handovers', {
      kind,
      pending: String(pending),
    }),
    people = useData<Recipient[]>('/handovers/recipients')
  const choices = Object.fromEntries(
    (people.data || [])
      .filter(
        (s) => !cash || ['management', 'reception'].includes(s.department),
      )
      .map((s) => [s.id, s.username]),
  )
  const user = (id: string) =>
    id === app.session.id ? app.session.username : choices[id] || id.slice(0, 8)
  const title = cash ? 'giao tiền' : 'giao ca'
  return (
    <>
      <div className="opTools">
        <label className="opFlag">
          <input
            type="checkbox"
            checked={pending}
            onChange={(e) => filter(e.target.checked)}
          />
          Chờ nhận
        </label>
        <Add label={'Lập biên bản ' + title} click={() => set('new')} />
      </div>
      <Table
        state={people.state || list.state}
        heads={[
          'Thời điểm',
          'Người giao',
          'Người nhận',
          'Nội dung',
          ...(cash ? ['Số giao', 'Thực nhận', 'Chênh lệch'] : []),
          'Xác nhận',
        ]}
        rows={list.rows.map((h) => [
          stamp(h.created),
          user(h.sender_id),
          user(h.receiver_id),
          h.note,
          ...(cash
            ? [
                money(h.amount_vnd),
                h.received_vnd === null ? null : money(h.received_vnd),
                h.difference_vnd === null ? null : (
                  <span className={h.difference_vnd ? 'badge red' : ''}>
                    {money(h.difference_vnd)}
                  </span>
                ),
              ]
            : []),
          h.accepted ? (
            stamp(h.accepted)
          ) : h.receiver_id === app.session.id ? (
            <button className="button secondary small" onClick={() => set(h)}>
              Xác nhận nhận
            </button>
          ) : (
            'Đang chờ'
          ),
        ])}
      />
      {list.pager}
      {edit && (
        <Edit
          title={(edit === 'new' ? 'Lập biên bản ' : 'Xác nhận ') + title}
          submit={edit === 'new' ? 'Gửi biên bản' : 'Xác nhận nhận'}
          close={() => set(undefined)}
          save={async (f, key) => {
            if (edit === 'new')
              await app.client.post('/handovers', {
                body: {
                  request_id: key,
                  kind,
                  receiver_id: text(f, 'receiver_id'),
                  note: text(f, 'note'),
                  ...(cash ? { amount_vnd: num(f, 'amount') } : {}),
                },
              })
            else
              await app.client.post('/handovers/{handover_id}/accept', {
                id: edit.id,
                body: cash ? { received_vnd: num(f, 'amount') } : {},
              })
            set(undefined)
            list.reload()
            app.toast('Đã ghi biên bản ' + title + '.')
          }}
        >
          {edit === 'new' ? (
            <>
              <Choice name="receiver_id" label="Người nhận" options={choices} />
              <label className="spanTwo">
                Nội dung
                <textarea required name="note" rows={3} maxLength={1000} />
              </label>
            </>
          ) : (
            <p className="spanTwo">
              {user(edit.sender_id)} · {edit.note}{' '}
              {cash && money(edit.amount_vnd)}
            </p>
          )}
          {cash && (
            <Amount
              name="amount"
              label={edit === 'new' ? 'Số giao (VND)' : 'Thực nhận (VND)'}
            />
          )}
        </Edit>
      )}
    </>
  )
}
function Contacts() {
  const app = useApp(),
    list = useList<Contact>('/customers'),
    [edit, set] = useState<Contact | 'new'>(),
    [link, bind] = useState<Contact>(),
    [q, search] = useState('')
  const c = edit === 'new' ? undefined : edit
  const history = useData<Guest[]>(link ? '/guests' : null, {
    customer_id: link?.id || '',
  })
  return (
    <>
      <div className="opTools">
        <SearchBox
          value={q}
          set={search}
          placeholder="Tên, điện thoại, email trên trang"
        />
        <Add label="Thêm khách hàng" click={() => set('new')} />
      </div>
      <Table
        state={list.state}
        heads={['Khách hàng', 'Điện thoại', 'Email', 'Liên kết', 'Sửa']}
        rows={list.rows
          .filter((x) =>
            [x.name, x.phone, x.email]
              .join(' ')
              .toLowerCase()
              .includes(q.toLowerCase()),
          )
          .map((x) => [
            x.name,
            x.phone,
            x.email,
            <button className="button small" onClick={() => bind(x)}>
              <UserRoundCheck size={16} />
              Đặt phòng
            </button>,
            <IconButton
              icon={Pencil}
              title={'Sửa ' + x.name}
              onClick={() => set(x)}
            />,
          ])}
      />
      {list.pager}
      {edit && (
        <Edit
          title={c ? 'Cập nhật khách hàng' : 'Thêm khách hàng'}
          close={() => set(undefined)}
          save={async (f) => {
            const body = {
              name: text(f, 'name'),
              phone: text(f, 'phone') || null,
              email: text(f, 'email') || null,
            }
            if (c)
              await app.client.put('/customers/{customer_id}', {
                id: c.id,
                body,
              })
            else await app.client.post('/customers', { body })
            set(undefined)
            list.reload()
          }}
        >
          <Field
            name="name"
            label="Họ tên"
            maxLength={150}
            defaultValue={c?.name}
          />
          <Field
            name="phone"
            type="tel"
            label="Điện thoại"
            required={false}
            maxLength={32}
            defaultValue={c?.phone || ''}
          />
          <Field
            name="email"
            type="email"
            label="Email"
            required={false}
            maxLength={160}
            defaultValue={c?.email || ''}
          />
        </Edit>
      )}
      {link && (
        <Edit
          title={link.name}
          close={() => bind(undefined)}
          submit="Gắn đơn đặt phòng"
          save={async (f) => {
            await app.client.put('/bookings/{booking_id}/customer', {
              id: text(f, 'booking_id'),
              body: { customer_id: link.id },
            })
            bind(undefined)
            list.reload()
            app.toast('Đã liên kết đơn đặt phòng.')
          }}
        >
          <div className="spanTwo">
            <h3>Lịch sử lưu trú</h3>
            <Table
              state={history.state}
              heads={['Phòng', 'Ngày đến', 'Trạng thái']}
              rows={(history.data || []).map((b) => [
                b.room,
                dateVN(b.arrival),
                options[b.status],
              ])}
            />
          </div>
          <Choice
            label="Đơn cần liên kết"
            name="booking_id"
            options={Object.fromEntries(
              app.bookings
                .filter(
                  (b) => !history.data?.some((g) => g.booking_id === b.id),
                )
                .map((b) => [
                  b.id,
                  `${b.room} · ${b.reference} · ${b.guest_name}`,
                ]),
            )}
          />
          <label className="opFlag">
            <input type="checkbox" required />
            Đã đối chiếu đúng khách
          </label>
        </Edit>
      )}
    </>
  )
}
function Daily() {
  const [day, set] = useState(dateKey()),
    [status, filter] = useState(''),
    list = useList<Guest>('/guests', { day, status })
  return (
    <>
      <div className="opTools">
        <Field
          name="day"
          label="Ngày lưu trú"
          type="date"
          value={day}
          onChange={(e) => set(e.target.value)}
        />
        <Choice
          label="Trạng thái"
          name="status"
          value={status}
          onChange={filter}
          optional="Tất cả"
          options={options}
        />
      </div>
      <Table
        state={list.state}
        heads={['Khách', 'Phòng', 'Số người', 'Nhận', 'Trả', 'Trạng thái']}
        rows={list.rows.map((g) => [
          g.guest_name,
          g.room,
          g.guests,
          g.arrived_at ? stamp(g.arrived_at) : dateVN(g.arrival),
          g.closed_at ? stamp(g.closed_at) : dateVN(g.departure),
          options[g.status],
        ])}
      />
      {list.pager}
    </>
  )
}
function LostFound() {
  const app = useApp(),
    [returned, filter] = useState(''),
    [edit, set] = useState<Lost | 'new'>(),
    [room, select] = useState(''),
    list = useList<Lost>('/lost-found', { returned })
  const codes = Object.fromEntries(app.rooms.map((r) => [r.id, r.code]))
  return (
    <>
      <div className="opTools">
        <Choice
          label="Trạng thái"
          name="state"
          options={{ true: 'Đã trả', false: 'Đang giữ' }}
          value={returned}
          optional="Tất cả"
          onChange={filter}
        />
        <Add
          label="Ghi nhận đồ nhặt được"
          click={() => {
            select('')
            set('new')
          }}
        />
      </div>
      <Table
        state={list.state}
        heads={['Phòng', 'Ngày nhặt', 'Mô tả', 'Nơi lưu', 'Bàn giao']}
        rows={list.rows.map((l) => [
          codes[l.room_id],
          stamp(l.found),
          l.description,
          l.storage,
          l.returned ? (
            [stamp(l.returned), l.recipient, l.note].filter(Boolean).join(' · ')
          ) : app.session.role === 'staff' ? (
            'Đang giữ'
          ) : (
            <button className="button small" onClick={() => set(l)}>
              Trả đồ
            </button>
          ),
        ])}
      />
      {list.pager}
      {edit && (
        <Edit
          title={edit === 'new' ? 'Ghi nhận đồ nhặt được' : 'Trả đồ cho khách'}
          close={() => set(undefined)}
          save={async (f) => {
            if (edit === 'new')
              await app.client.post('/lost-found', {
                body: {
                  room_id: room,
                  description: text(f, 'description'),
                  storage: text(f, 'storage'),
                  stay_id: text(f, 'stay_id') || null,
                },
              })
            else
              await app.client.post('/lost-found/{item_id}/return', {
                id: edit.id,
                body: {
                  recipient: text(f, 'recipient'),
                  note: text(f, 'note'),
                },
              })
            set(undefined)
            list.reload()
          }}
        >
          {edit === 'new' ? (
            <>
              <Choice
                name="room_id"
                label="Phòng"
                options={codes}
                value={room}
                onChange={select}
              />
              {app.session.role !== 'staff' && (
                <Choice
                  key={room}
                  name="stay_id"
                  label="Lượt lưu trú"
                  optional="Chưa xác định"
                  options={Object.fromEntries(
                    app.stays.flatMap((s) => {
                      const b = app.bookings.find(
                        (b) => b.id === s.booking_id && b.room === codes[room],
                      )
                      return b
                        ? [[s.id, `${b.reference} · ${b.guest_name}`]]
                        : []
                    }),
                  )}
                />
              )}
              <Field name="description" label="Mô tả" maxLength={300} />
              <Field name="storage" label="Nơi cất giữ" maxLength={150} />
            </>
          ) : (
            <>
              <p className="spanTwo">
                {edit.description} · {edit.storage}
              </p>
              <Field name="recipient" label="Người nhận" maxLength={150} />
              <Field name="note" label="Ghi chú bàn giao" maxLength={300} />
            </>
          )}
        </Edit>
      )}
    </>
  )
}
function Audit() {
  const { setup } = useApp(),
    [query, set] = useState({ actor: '', action: '', subject: '' }),
    list = useList<Event>('/events', query)
  const names = Object.fromEntries(setup.staff.map((s) => [s.id, s.name]))
  return (
    <>
      <form
        className="opTools"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          set({
            actor: text(f, 'actor'),
            action: text(f, 'action'),
            subject: text(f, 'subject'),
          })
        }}
      >
        <Choice
          label="Nhân viên"
          name="actor"
          optional="Tất cả"
          options={names}
        />
        <Field
          name="action"
          label="Mã hành động"
          placeholder="reconciled"
          required={false}
        />
        <Field label="Mã đối tượng" name="subject" required={false} />
        <button className="button primary">Lọc nhật ký</button>
      </form>
      <Table
        state={list.state}
        heads={[
          'Thời điểm',
          'Người dùng',
          'Hành động',
          'Đối tượng',
          'Chi tiết',
        ]}
        rows={list.rows.map((r) => [
          stamp(r.at),
          names[r.actor] || r.actor,
          r.action,
          r.subject,
          Object.keys(r.info).length ? (
            <details>
              <summary>Xem</summary>
              <code>{JSON.stringify(r.info)}</code>
            </details>
          ) : null,
        ])}
      />
      {list.pager}
    </>
  )
}
export function People({
  page,
}: {
  page:
    | 'staff'
    | 'permissions'
    | 'cash'
    | 'shift'
    | 'contacts'
    | 'daily'
    | 'lost'
    | 'audit'
    | 'help'
}) {
  const app = useApp()
  switch (page) {
    case 'audit':
      return <Audit />
    case 'staff':
      return <StaffList />
    case 'cash':
    case 'shift':
      return <Handovers kind={page} />
    case 'contacts':
      return <Contacts />
    case 'daily':
      return <Daily />
    case 'lost':
      return <LostFound />
    case 'permissions':
      return (
        <>
          <Table
            heads={['Nghiệp vụ', 'Quản lý', 'Lễ tân', 'Buồng phòng / Kỹ thuật']}
            rows={[
              ['Cơ sở, phòng và loại phòng', 'Quản trị', 'Xem', 'Xem'],
              ['Giá và dịch vụ', 'Quản trị', 'Xem, báo giá', 'Không'],
              ['Đặt, nhận, gia hạn, trả phòng', 'Có', 'Có', 'Không'],
              ['Chuyển phòng, duyệt Cấp 3', 'Có', 'Không', 'Không'],
              ['Thu tiền, công nợ, hóa đơn', 'Có', 'Có', 'Không'],
              ['Kho, chi tiền, báo cáo, nhật ký', 'Có', 'Không', 'Không'],
              ['Công việc', 'Giao, xác nhận', 'Giao', 'Việc được giao'],
              ['Đồ để quên', 'Ghi nhận, trả', 'Ghi nhận, trả', 'Ghi nhận'],
              ['Bàn giao', 'Ca và tiền', 'Ca và tiền', 'Ca'],
              ['Nhân sự và benchmark', 'Có', 'Không', 'Không'],
            ]}
          />
          {app.session.role === 'manager' && (
            <button className="button primary" onClick={() => app.go('staff')}>
              Phân quyền theo bộ phận
            </button>
          )}
        </>
      )
    case 'help':
      return (
        <div className="opHelp">
          {[
            [
              'Nhận phòng',
              'Tại Sơ đồ khách sạn, chọn phòng trống để tạo đơn hoặc nhập CSV/XLSX. Mở đơn chờ nhận, đối chiếu MRZ và cách tính tiền. Xác nhận để lấy mã QR và in phiếu nhận phòng.',
            ],
            [
              'Khai báo và mã QR',
              'Khai trực tuyến ngay khi nhận khách. Đồng hồ 12 giờ là nhắc hồ sơ giấy. Tệp CSV dùng đối chiếu. Chỉ ghi nhận đã khai sau khi hoàn tất trên hệ thống bên ngoài. Trao QR cho đúng khách trước khi đóng phiên.',
            ],
            [
              'Trong ca',
              'Mở Điều phối & SLA để nhận việc và báo hoàn tất. Xem lịch dọn phòng và bảo trì riêng. Khi có khẩn cấp, liên hệ người phụ trách ngay. Chỉ quản lý duyệt Cấp 3. Việc duyệt không thay đổi tiền hoặc phòng.',
            ],
            [
              'Thanh toán',
              'Kiểm tra từng dòng, ghi số thực nhận và mã giao dịch. Số thiếu được ghi nợ khách hoặc OTA. Mở Hóa đơn & tiền phòng để thu tiếp, in lại hoặc tải phiếu nội bộ. Nếu mất kết nối khi lưu, kiểm tra sổ trước khi thử lại.',
            ],
            [
              'Kết ca',
              'Tạo biên bản giao ca, chọn người nhận. Giao tiền có biên bản riêng. Người nhận kiểm đếm và nhập số thực nhận bằng tài khoản của mình. Đăng xuất trước khi rời quầy.',
            ],
            [
              'Mẫu in và hỗ trợ',
              'Chọn khổ giấy trong Cài đặt & mẫu in, rồi chọn khổ tương ứng trên máy in. Liên hệ quản lý cơ sở khi cần điều chỉnh tài khoản. Không gửi ảnh hộ chiếu hay mã QR qua kênh hỗ trợ.',
            ],
          ].map(([title, body]) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>{body}</p>
            </details>
          ))}
        </div>
      )
  }
}
