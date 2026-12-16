import { useState } from 'react'
import { Scale } from 'lucide-react'
import { useApp } from '../../app/context'
import { dateKey, ErrorNote, useAction } from '../../shared/ui'
import {
  Add,
  Amount,
  Choice,
  Edit,
  Field,
  localTime,
  methods,
  money,
  num,
  stamp,
  Stats,
  Table,
  text,
  useData,
  useList,
} from '../../shared/operations'
type Flow = { income_vnd: number; expense_vnd: number; net_vnd: number }
type Summary = {
  invoices: number
  room_vnd: number
  service_vnd: number
  revenue_vnd: number
  remaining_on_period_invoices_vnd: number
  cash: Flow
  transfer: Flow
  cleaning_completed: number
  guest_cleaning_verified: number
  maintenance_scheduled: number
  maintenance_completed: number
}
type Sale = {
  service_id: string
  name: string
  quantity: number
  total_vnd: number
}
type Work = {
  id: string
  room_id: string
  equipment: string | null
  instructions: string
  assignee_id: string
  scheduled: string
  completed: string | null
  overdue: boolean
}
type Result = Flow & {
  expected_closing_vnd: number
  difference_vnd: number
  matched: boolean
}

function Reconcile() {
  const { client } = useApp(),
    action = useAction(),
    [method, setMethod] = useState('cash'),
    [result, set] = useState<Result>()
  return (
    <>
      <form
        className="opForm"
        onChange={() => set(undefined)}
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          void action.run(async () => {
            set(undefined)
            set(
              await client.post<Result>('/reports/reconcile', {
                body: {
                  start: text(f, 'start'),
                  end: text(f, 'end'),
                  method,
                  account: text(f, 'account') || null,
                  opening_vnd: num(f, 'opening'),
                  closing_vnd: num(f, 'closing'),
                },
              }),
            )
          })
        }}
      >
        <fieldset disabled={action.busy}>
          <Field
            name="start"
            label="Từ ngày"
            type="date"
            defaultValue={dateKey()}
          />
          <Field
            name="end"
            label="Đến ngày"
            type="date"
            defaultValue={dateKey()}
          />
          <Choice
            label="Hình thức"
            name="method"
            options={methods}
            value={method}
            onChange={setMethod}
          />
          {method === 'transfer' && (
            <Field label="Mã tài khoản" name="account" maxLength={50} />
          )}
          <Amount
            name="opening"
            label="Số dư đầu kỳ (VND)"
            min={-1e15}
            max={1e15}
          />
          <Amount
            name="closing"
            label="Số dư cuối kỳ thực tế (VND)"
            min={-1e15}
            max={1e15}
          />
        </fieldset>
        <ErrorNote error={action.error} />
        <button disabled={action.busy} className="button primary">
          <Scale size={17} />
          Đối soát & ghi nhật ký
        </button>
      </form>
      {result && (
        <>
          <Stats
            items={[
              ['Tổng thu', money(result.income_vnd)],
              ['Tổng chi', money(result.expense_vnd)],
              ['Cuối kỳ dự kiến', money(result.expected_closing_vnd)],
            ]}
          />
          <p className={'note ' + (result.matched ? 'green' : 'red')}>
            {result.matched
              ? 'Khớp số dư'
              : 'Chênh lệch ' + money(result.difference_vnd)}
          </p>
        </>
      )}
    </>
  )
}
function Orders({ kind }: { kind: 'cleaning' | 'maintenance' }) {
  const app = useApp(),
    [day, setDay] = useState(''),
    [pending, filter] = useState(false),
    [room, select] = useState(''),
    [edit, set] = useState<Work | 'new'>()
  const list = useList<Work>('/work-orders', {
    kind,
    day,
    pending: String(pending),
    room_id: room,
  })
  const maintenance = kind === 'maintenance',
    staff = app.session.role === 'staff',
    rooms = Object.fromEntries(app.rooms.map((r) => [r.id, r.code]))
  const assignees = Object.fromEntries(
    app.setup.staff
      .filter(
        (s) => s.department === (maintenance ? 'engineering' : 'housekeeping'),
      )
      .map((s) => [s.id, s.name]),
  )
  const work = maintenance ? 'bảo trì' : 'dọn phòng'
  return (
    <>
      <div className="opTools">
        <Field
          type="date"
          label="Ngày thực hiện"
          name="day"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          required={false}
        />
        <Choice
          label="Phòng"
          name="room"
          value={room}
          optional="Tất cả"
          options={rooms}
          onChange={select}
        />
        <label className="opFlag">
          <input
            type="checkbox"
            checked={pending}
            onChange={(e) => filter(e.target.checked)}
          />
          Chưa xong
        </label>
        {!staff && <Add label={'Lập lịch ' + work} click={() => set('new')} />}
      </div>
      <Table
        state={list.state}
        heads={[
          'Phòng',
          'Lịch hẹn',
          'Nội dung',
          'Phụ trách',
          'Trạng thái',
          'Thao tác',
        ]}
        rows={list.rows.map((r) => [
          rooms[r.room_id],
          stamp(r.scheduled),
          [r.equipment, r.instructions].filter(Boolean).join(' · '),
          r.assignee_id === app.session.id
            ? 'Tôi'
            : assignees[r.assignee_id] || r.assignee_id.slice(0, 8),
          <span
            className={
              'badge ' + (r.completed ? 'green' : r.overdue ? 'red' : 'amber')
            }
          >
            {r.completed
              ? 'Đã xong ' + stamp(r.completed)
              : r.overdue
                ? 'Quá hạn'
                : 'Đã giao'}
          </span>,
          !r.completed &&
          (app.session.role === 'manager' ||
            r.assignee_id === app.session.id) ? (
            <button className="button secondary small" onClick={() => set(r)}>
              Hoàn thành
            </button>
          ) : null,
        ])}
      />
      {list.pager}
      {edit && (
        <Edit
          title={edit === 'new' ? 'Lập lịch ' + work : 'Xác nhận hoàn thành'}
          close={() => set(undefined)}
          submit={edit === 'new' ? 'Giao việc' : 'Hoàn thành'}
          save={async (f) => {
            if (edit === 'new')
              await app.client.post('/work-orders', {
                body: {
                  kind,
                  room_id: text(f, 'room_id'),
                  equipment: text(f, 'equipment') || null,
                  instructions: text(f, 'instructions'),
                  scheduled: text(f, 'scheduled') + '+07:00',
                  assignee_id: text(f, 'assignee_id'),
                },
              })
            else
              await app.client.post('/work-orders/{order_id}/complete', {
                id: edit.id,
              })
            set(undefined)
            void app.refresh()
            app.toast('Đã cập nhật lịch ' + work + '.')
          }}
        >
          {edit === 'new' ? (
            <>
              <Choice
                label="Phòng"
                name="room_id"
                options={rooms}
                value={room}
              />
              <Choice
                label="Người phụ trách"
                name="assignee_id"
                options={assignees}
              />
              <Field
                name="scheduled"
                type="datetime-local"
                label="Thời điểm (UTC+7)"
                defaultValue={day ? day + 'T09:00' : localTime(1)}
              />
              {maintenance && (
                <Field name="equipment" label="Thiết bị" maxLength={120} />
              )}
              <Field name="instructions" label="Nội dung" maxLength={300} />
            </>
          ) : (
            <p className="spanTwo">
              Phòng {rooms[edit.room_id]} · {edit.instructions}
            </p>
          )}
        </Edit>
      )}
    </>
  )
}
function SummaryView({ data: s }: { data: Summary }) {
  return (
    <>
      <Stats
        items={[
          ['Doanh thu hóa đơn', money(s.revenue_vnd)],
          ['Số hóa đơn', s.invoices],
          ['Dư nợ của kỳ', money(s.remaining_on_period_invoices_vnd)],
        ]}
      />
      <div className="revenueChart">
        <h2>Doanh thu theo nguồn</h2>
        {(['room_vnd', 'service_vnd'] as const).map((key, i) => {
          const pct = s.revenue_vnd ? (s[key] * 100) / s.revenue_vnd : 0
          return (
            <div key={key}>
              <div className="opPair">
                <b>{i ? 'Dịch vụ' : 'Bán phòng'}</b>
                <span>
                  {money(s[key])} · {pct.toFixed(1)}%
                </span>
              </div>
              <div className="revenueTrack">
                <div
                  style={{
                    width: pct + '%',
                    background: i ? '#ce821c' : '#087959',
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
      <h2>Dòng tiền theo ngày lập phiếu</h2>
      <Table
        heads={['Hình thức', 'Thu', 'Chi', 'Thu ròng']}
        rows={(['cash', 'transfer'] as const).map((k) => [
          methods[k],
          money(s[k].income_vnd),
          money(s[k].expense_vnd),
          money(s[k].net_vnd),
        ])}
      />
    </>
  )
}
export function Reports({
  page,
}: {
  page: 'revenue' | 'sales' | 'reconcile' | 'cleaning' | 'maintenance'
}) {
  const app = useApp(),
    [start, setStart] = useState(dateKey(new Date(), -6)),
    [end, setEnd] = useState(dateKey())
  const work = page === 'cleaning' || page === 'maintenance',
    manager = app.session.role === 'manager'
  const range = start && end && start <= end ? { start, end } : null
  const summary = useData<Summary>(
    range && manager && (work || page === 'revenue')
      ? '/reports/summary'
      : null,
    range || {},
  )
  const sales = useData<Sale[]>(
    page === 'sales' && range ? '/reports/services' : null,
    range || {},
  )
  if (page === 'reconcile') return <Reconcile />
  return (
    <div className="opStack">
      {manager && (
        <>
          <div className="opTools">
            <Field
              name="start"
              type="date"
              label="Thống kê từ"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <Field
              name="end"
              type="date"
              label="Đến ngày"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
            <button
              className="button"
              onClick={() => {
                setStart(dateKey())
                setEnd(dateKey())
              }}
            >
              Hôm nay
            </button>
            <button
              className="button"
              onClick={() => {
                setStart(dateKey(new Date(), -6))
                setEnd(dateKey())
              }}
            >
              7 ngày
            </button>
          </div>
          {!range && <ErrorNote error="Kiểm tra ngày bắt đầu và kết thúc." />}
          {summary.state}
          {summary.data &&
            (page === 'revenue' ? (
              <SummaryView data={summary.data} />
            ) : (
              <Stats
                items={
                  page === 'cleaning'
                    ? [
                        [
                          'Lượt dọn theo lịch đã xong',
                          summary.data.cleaning_completed,
                        ],
                        [
                          'Lượt dọn từ QR đã xác nhận',
                          summary.data.guest_cleaning_verified,
                        ],
                      ]
                    : [
                        [
                          'Lịch bảo trì trong kỳ',
                          summary.data.maintenance_scheduled,
                        ],
                        [
                          'Bảo trì hoàn thành trong kỳ',
                          summary.data.maintenance_completed,
                        ],
                      ]
                }
              />
            ))}
        </>
      )}
      {page === 'sales' && range && (
        <>
          {sales.data && (
            <Stats
              items={[
                [
                  'Số lượng đã bán',
                  sales.data.reduce((n, s) => n + s.quantity, 0),
                ],
                [
                  'Giá trị khi thêm vào phòng',
                  money(sales.data.reduce((n, s) => n + s.total_vnd, 0)),
                ],
              ]}
            />
          )}
          <Table
            state={sales.state}
            heads={['Mặt hàng', 'Số lượng', 'Thành tiền']}
            rows={(sales.data || []).map((s) => [
              s.name,
              s.quantity,
              money(s.total_vnd),
            ])}
          />
        </>
      )}
      {work && (
        <>
          <h2>{manager ? 'Lịch công việc' : 'Công việc theo lịch'}</h2>
          <Orders kind={page} />
        </>
      )}
    </div>
  )
}
