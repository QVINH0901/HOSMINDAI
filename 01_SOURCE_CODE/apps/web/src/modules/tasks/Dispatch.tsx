import { useEffect, useState } from 'react'
import { Trace } from '../requests/Trace'

import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserRoundCheck,
  Users,
} from 'lucide-react'
import { useApp } from '../../app/context'
import type { Alert, RequestDetail, Task } from '../../shared/types'
import {
  departments,
  displayModes,
  Empty,
  ErrorNote,
  labels,
  Modal,
  Spinner,
  statuses,
  timeVN,
  duration,
  late,
  useAction,
  useClock,
} from '../../shared/ui'

function TaskCard({
  task,
  request,
  onOpen,
}: {
  task: Task
  request?: RequestDetail
  onOpen: () => void
}) {
  const app = useApp(),
    action = useAction(),
    expired = late(task),
    person = app.setup.staff.find((p) => p.id === task.proposed_staff_id || p.id === task.assignee_id)
  const [assignee, setAssignee] = useState(
      task.proposed_staff_id ||
        task.assignee_id ||
        (app.session.role === 'manager' ? app.session.id : ''),
    ),
    canApprove = app.session.role === 'manager' || (app.session.role === 'reception' && task.risk < 3),
    candidates = app.setup.staff.filter(
      (p) => p.on_shift && (p.department === task.department || p.role === 'manager'),
    )
  async function decision(value: 'approve' | 'reject') {
    await action.run(async () => {
      await app.client.post(`/tasks/{task_id}/decision`, {
        id: task.id,
        body: { decision: value, assignee_id: assignee || null },
      })
      await app.refresh()
      app.toast(value === 'approve' ? 'Đã xác nhận giao việc.' : 'Đã từ chối đề xuất.')
    })
  }
  async function progress(value: 'start' | 'done' | 'verify' | 'reopen') {
    await action.run(async () => {
      await app.client.post('/tasks/{task_id}/progress', { id: task.id, query: { action: value } })
      await app.refresh()
      app.toast(value === 'done' ? 'Đã báo hoàn tất.' : 'Đã cập nhật trạng thái công việc.')
    })
  }
  const tag = task.risk === 3 ? 'CẤP 3 · QUẢN LÝ' : `CẤP ${task.risk}`
  return (
    <article className={`taskCard ${expired ? 'overdue' : ''} ${task.risk === 3 ? 'highRisk' : ''}`}>
      <div className="taskCardTop">
        <span className={`taskCategory ${task.risk === 3 ? 'urgent' : ''}`}>
          {task.risk === 3 ? <ShieldAlert size={14} /> : <Activity size={14} />}{' '}
          {labels[task.category] || task.category}
        </span>
        <span className={`riskPill ${task.risk === 3 ? 'critical' : ''}`}>{tag}</span>
      </div>
      <button className="taskRequestLink" disabled={app.session.role === 'staff'} onClick={onOpen}>
        Phòng {task.room} · {request?.text || task.instructions}{' '}
        {app.session.role !== 'staff' && (
          <span>
            Chi tiết <ArrowRight size={13} />
          </span>
        )}
      </button>
      {request?.text && <p className="sopText">{task.instructions}</p>}
      <div className="taskRoute">
        <span className="routeNode">
          <Users size={14} />
          {departments[task.department] || task.department}
        </span>
        <ArrowRight size={14} />
        <span className="routePerson">
          <UserRoundCheck size={14} />
          {person
            ? `${person.name} · ${person.on_shift ? 'Trong ca' : 'Ngoài ca'}`
            : task.assignee_id === app.session.id
              ? 'Bạn'
              : 'Chờ phân công'}
        </span>
      </div>
      <div className={`taskDeadline ${expired ? 'danger' : ''}`}>
        <Clock3 size={14} />
        <span>
          {expired ? 'ĐÃ QUÁ HẠN · ' : 'HẠN XỬ LÝ · '}
          {timeVN(task.due_at)}
        </span>
        <span className="deadlineTimer">
          {task.status === 'reported_done'
            ? 'Đã báo xong'
            : `${expired ? 'Trễ ' : ''}${duration((Date.parse(task.due_at) - Date.now()) / 1000)}`}
        </span>
      </div>
      <div className="taskCardFooter">
        <span className={`taskState ${task.status}`}>{statuses[task.status]}</span>
        <div className="taskButtons">
          {['pending_review', 'manager_review'].includes(task.status) ? (
            canApprove ? (
              <>
                <select
                  aria-label={`Chọn nhân viên cho ${labels[task.category]}`}
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                >
                  <option value="">Chọn nhân viên đề xuất</option>
                  {candidates.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {departments[p.department] || p.department}
                    </option>
                  ))}
                </select>
                <button
                  className="button approve"
                  disabled={action.busy || !candidates.some((p) => p.id === assignee)}
                  onClick={() => void decision('approve')}
                >
                  {action.busy ? <Spinner /> : <Check size={15} />}{' '}
                  {task.risk === 3 ? 'Phê duyệt và giao việc' : 'Giao việc'}
                </button>
                <button
                  className="button reject"
                  disabled={action.busy}
                  onClick={() => void decision('reject')}
                >
                  Từ chối
                </button>
              </>
            ) : (
              <span className="managerOnly">
                <ShieldCheck size={14} /> Chỉ tài khoản quản lý
              </span>
            )
          ) : task.status === 'assigned' && task.assignee_id === app.session.id ? (
            <button
              className="button secondary small"
              disabled={action.busy}
              onClick={() => void progress('start')}
            >
              Bắt đầu
            </button>
          ) : task.status === 'in_progress' && task.assignee_id === app.session.id ? (
            <button
              className="button secondary small"
              disabled={action.busy}
              onClick={() => void progress('done')}
            >
              Báo hoàn tất
            </button>
          ) : task.status === 'reported_done' && app.session.role !== 'staff' ? (
            <>
              <button
                className="button approve small"
                disabled={action.busy}
                onClick={() => void progress('verify')}
              >
                <CheckCircle2 size={15} /> Xác nhận
              </button>
              <button
                className="button reject small"
                disabled={action.busy}
                onClick={() => void progress('reopen')}
              >
                <RotateCcw size={14} /> Làm lại
              </button>
            </>
          ) : null}
        </div>
      </div>
      <ErrorNote error={action.error} />
    </article>
  )
}
function EmergencyCard({ alert, onAcknowledge }: { alert: Alert; onAcknowledge: (id: string) => void }) {
  const app = useApp()
  const room = app.tasks.find((t) => t.request_id === alert.subject)?.room
  return (
    <article className="emergencyCard">
      <div className="emergencyTop">
        <span>
          <Flame size={17} />
        </span>
        <span className="eyebrow">HÀNH ĐỘNG KHẨN CẤP</span>
        <time>{timeVN(alert.at)}</time>
      </div>
      <h3>{alert.kind === 'emergency' ? 'Có tín hiệu khẩn cần hỗ trợ ngay' : 'Cảnh báo khẩn cấp'}</h3>
      <p>{room ? `Phòng ${room}` : `Mã yêu cầu ${alert.subject.slice(0, 8)}`} · Ưu tiên xử lý ngay</p>
      <div className="emergencyFooter">
        <span className="redLive">
          <i /> ƯU TIÊN CA TRỰC
        </span>
        <button onClick={() => onAcknowledge(alert.id)}>
          <Check size={15} /> Đã tiếp nhận
        </button>
      </div>
    </article>
  )
}
export function Dispatch() {
  const app = useApp(),
    now = useClock(1000),
    [details, setDetails] = useState<Record<string, RequestDetail>>({}),
    [chosen, setChosen] = useState<string | null>(null),
    [filter, setFilter] = useState<'all' | 'pending' | 'active' | 'late'>('all'),
    action = useAction()
  const [shift, setShift] = useState('all')
  const [failed, setFailed] = useState<string[]>([])
  const [retry, setRetry] = useState(0)
  const requests = Array.from(new Set(app.tasks.map((t) => t.request_id).reverse())).slice(0, 12)
  const ids = Array.from(new Set(chosen ? [chosen, ...requests] : requests))
  useEffect(() => {
    if (app.session.role === 'staff') return
    const controller = new AbortController()
    const { signal } = controller
    setFailed([])
    for (const id of ids) {
      if (details[id]) continue
      void app.client
        .get<RequestDetail>('/requests/{request_id}', { id, signal })
        .then((item) => {
          if (!signal.aborted) setDetails((prev) => ({ ...prev, [id]: item }))
        })
        .catch(() => {
          if (!signal.aborted) setFailed((prev) => [...prev, id])
        })
    }
    return () => controller.abort()
  }, [app.client, app.session.role, ids.join('|'), retry])
  const tasks = app.tasks
    .filter((t) => !['closed', 'rejected'].includes(t.status))
    .filter((t) => {
      const person = app.setup.staff.find((p) => p.id === (t.assignee_id || t.proposed_staff_id))
      return (
        shift === 'all' ||
        (shift === 'unassigned'
          ? !person
          : shift === 'on'
            ? person?.on_shift
            : shift === 'off'
              ? person && !person.on_shift
              : person?.id === shift)
      )
    })
    .filter(
      (t) =>
        filter === 'all' ||
        (filter === 'pending' && ['pending_review', 'manager_review'].includes(t.status)) ||
        (filter === 'active' && ['assigned', 'in_progress', 'reported_done'].includes(t.status)) ||
        (filter === 'late' && late(t)),
    )
  const alertItems = app.alerts.filter((a) => !a.acknowledged_at),
    urgent = alertItems.filter((a) => a.severity === 'red'),
    pendingHigh = app.tasks.filter((t) => t.risk === 3 && t.status === 'manager_review')
  const grouped = new Map<string, Task[]>()
  for (const task of tasks) {
    const rows = grouped.get(task.request_id) || []
    rows.push(task)
    grouped.set(task.request_id, rows)
  }
  const pendingCount = app.tasks.filter((t) =>
      ['pending_review', 'manager_review'].includes(t.status),
    ).length,
    activeCount = app.tasks.filter((t) =>
      ['assigned', 'in_progress', 'reported_done'].includes(t.status),
    ).length,
    overdue = app.tasks.filter(late).length
  const emergencyPhone = (import.meta.env.VITE_FRONT_DESK_PHONE || '').replace(/[^+\d]/g, '')
  async function acknowledge(id: string) {
    await action.run(async () => {
      await app.client.post('/alerts/{alert_id}/ack', { id })
      await app.refresh()
      app.toast('Đã tiếp nhận cảnh báo.')
    })
  }
  const selected = chosen ? details[chosen] : null
  return (
    <>
      {urgent.map((alert) => (
        <EmergencyCard key={alert.id} alert={alert} onAcknowledge={(id) => void acknowledge(id)} />
      ))}
      {urgent.length ? (
        <section className="dispatchAlertStrip" aria-live="assertive">
          <span className="alertPulse">
            <Flame size={19} />
          </span>
          <div>
            <b>PHẢN HỒI NGAY · {urgent.length} TÍN HIỆU KHẨN</b>
            <small>Cảnh báo đã được phát trước LLM. Hệ thống không tự gọi khẩn cấp.</small>
          </div>
          <span className="alertClock">{urgent.map((a) => timeVN(a.at)).join(' · ')}</span>
          {emergencyPhone ? (
            <a href={`tel:${emergencyPhone}`} className="button alertCall">
              Gọi lễ tân
            </a>
          ) : (
            <span className="alertNoPhone">Chưa cấu hình số lễ tân</span>
          )}
          <button className="ackAlert" onClick={() => void acknowledge(urgent[0].id)}>
            <Check size={15} />
            <span>Đã tiếp nhận</span>
          </button>
        </section>
      ) : null}
      <div className="dispatchStats">
        <button onClick={() => setFilter('pending')} className={filter === 'pending' ? 'selected' : ''}>
          <span className="statIcon amber">
            <Clock3 size={19} />
          </span>
          <span>
            <b>{pendingCount.toString().padStart(2, '0')}</b>
            <small>chờ giao việc</small>
          </span>
        </button>
        <button onClick={() => setFilter('active')} className={filter === 'active' ? 'selected' : ''}>
          <span className="statIcon teal">
            <Activity size={19} />
          </span>
          <span>
            <b>{activeCount.toString().padStart(2, '0')}</b>
            <small>đang thực hiện</small>
          </span>
        </button>
        <button onClick={() => setFilter('late')} className={filter === 'late' ? 'selected' : ''}>
          <span className={`statIcon ${overdue ? 'redIcon' : 'green'}`}>
            <ShieldAlert size={19} />
          </span>
          <span>
            <b>{overdue.toString().padStart(2, '0')}</b>
            <small>quá hạn SLA</small>
          </span>
        </button>
        <div className="dispatchStatNote">
          <span className="onlineIndicator" />
          CẬP NHẬT{' '}
          {new Intl.DateTimeFormat('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
            hour: '2-digit',
            minute: '2-digit',
          }).format(now)}
        </div>
      </div>
      <section className="agentBand">
        <div className="agentBandHeading">
          <div>
            <span className="eyebrow">CONTROLLED REACT · HUMAN-IN-THE-LOOP</span>
            <h2>Ba vai trò, một ca trực liền mạch.</h2>
            <p>Quy tắc khẩn chạy trước. AI chỉ phân loại. Nhân viên luôn giữ quyền phê duyệt.</p>
          </div>
          <div className="agentLegend">
            <span>
              <i className="agentDot one" /> 01 · Tiếp nhận
            </span>
            <span>
              <i className="agentDot two" /> 02 · Phân công
            </span>
            <span>
              <i className="agentDot three" /> 03 · Giám sát
            </span>
          </div>
        </div>
        <div className="agentJourney">
          <div>
            <span className="agentNumber">01</span>
            <span className="agentAvatar emerald">
              <Activity size={20} />
            </span>
            <span className="agentDescription">
              <b>Hiểu yêu cầu</b>
              <small>Khẩn cấp · LLM · dự phòng</small>
            </span>
          </div>
          <i />
          <div>
            <span className="agentNumber">02</span>
            <span className="agentAvatar violet">
              <Users size={20} />
            </span>
            <span className="agentDescription">
              <b>Đề xuất công việc</b>
              <small>SOP · ca trực · rủi ro</small>
            </span>
          </div>
          <i />
          <div>
            <span className="agentNumber">03</span>
            <span className="agentAvatar blue">
              <CheckCircle2 size={20} />
            </span>
            <span className="agentDescription">
              <b>Theo dõi kết quả</b>
              <small>SLA · nhắc hạn · xác nhận</small>
            </span>
          </div>
        </div>
        <div className="agentBandFooter">
          <ShieldCheck size={15} /> KHÔNG CÓ CÔNG CỤ THANH TOÁN · KHÔNG TỰ ĐỘNG PHÊ DUYỆT CẤP 3
        </div>
      </section>
      {pendingHigh.length && app.session.role === 'manager' ? (
        <section className="managerPanel">
          <div className="managerPanelHead">
            <span className="managerBadge">
              <ShieldAlert size={18} />
            </span>
            <span>
              <b>Không gian duyệt của quản lý</b>
              <small>
                {pendingHigh.length} đề xuất cấp 3 · không thay đổi phòng, giá hoặc giao dịch
              </small>
            </span>
            <strong>{pendingHigh.length.toString().padStart(2, '0')}</strong>
          </div>
          <div className="managerQueue">
            {pendingHigh.map((t) => (
              <button key={t.id} onClick={() => setChosen(t.request_id)}>
                <span className="riskPill critical">CẤP 3</span>
                <span>{labels[t.category] || t.category}</span>
                <span>Phòng {t.room}</span>
                <span>{timeVN(t.due_at)}</span>
                <b>
                  Xem xét <ArrowRight size={14} />
                </b>
              </button>
            ))}
          </div>
        </section>
      ) : null}
      {alertItems.filter((a) => a.severity !== 'red').length ? (
        <section className="warningStrip">
          <ShieldAlert size={17} />
          <b>{alertItems.filter((a) => a.severity !== 'red').length} nhắc việc đang chờ</b>
          <span>Nhắc SLA và hạn tạm trú</span>
          <details>
            <summary>Xem danh sách</summary>
            {alertItems
              .filter((a) => a.severity !== 'red')
              .map((a) => {
                const stay = app.stays.find((s) => s.id === a.subject)
                const room =
                  app.tasks.find((t) => t.id === a.subject || t.request_id === a.subject)?.room ||
                  app.bookings.find((b) => b.id === stay?.booking_id)?.room
                const title: Record<string, string> = {
                  manager_review: 'Chờ quản lý',
                  sla_overdue: 'Quá SLA',
                  sla_warning: 'Sắp đến SLA',
                  declaration_warning: 'Sắp hạn khai báo',
                  declaration_overdue: 'Quá hạn khai báo',
                }
                return (
                  <div key={a.id} className="flex flex-wrap gap-2 items-center">
                    <span>
                      {title[a.kind] || a.kind} · {room ? `Phòng ${room}` : 'Ca trực'} · {timeVN(a.at)}
                    </span>
                    <button
                      className="button small"
                      disabled={action.busy}
                      onClick={() => void acknowledge(a.id)}
                    >
                      Đã đọc
                    </button>
                  </div>
                )
              })}
          </details>
        </section>
      ) : null}
      <section className="panel taskBoard" id="work-list">
        <div className="panelTitle">
          <div>
            <span className="eyebrow">LIVE WORK QUEUE · BY SHIFT</span>
            <h2>Bảng công việc</h2>
            <p>Phân theo bộ phận, SLA và người đang trực.</p>
          </div>
          <div className="taskFilter">
            {(
              [
                ['all', 'Tất cả'],
                ['pending', 'Chờ giao'],
                ['active', 'Đang làm'],
                ['late', 'Quá hạn'],
              ] as const
            ).map(([id, title]) => (
              <button key={id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>
                {title}
                {id === 'late' && overdue > 0 ? <b>{overdue}</b> : null}
              </button>
            ))}
          </div>
        </div>
        {app.session.role !== 'staff' && (
          <label className="shiftControl">
            Ca trực
            <select value={shift} onChange={(e) => setShift(e.target.value)}>
              <option value="all">Tất cả nhân viên</option>
              <option value="on">Trong ca</option>
              <option value="off">Ngoài ca</option>
              <option value="unassigned">Chưa phân công</option>
              {app.setup.staff.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {departments[p.department]} · {p.on_shift ? 'Trong ca' : 'Ngoài ca'}
                </option>
              ))}
            </select>
          </label>
        )}
        <ErrorNote error={action.error} />
        {tasks.length === 0 ? (
          <Empty icon={CheckCircle2}>
            {filter === 'late'
              ? 'Không có việc nào quá hạn.'
              : 'Ca trực đang được theo dõi. Chưa có việc nào cần xử lý trong mục này.'}
          </Empty>
        ) : (
          <div className="taskBoardGrid">
            {Array.from(grouped.entries()).map(([id, items]) =>
              items.map((task) => (
                <TaskCard key={task.id} task={task} request={details[id]} onOpen={() => setChosen(id)} />
              )),
            )}
          </div>
        )}
      </section>
      {app.session.role !== 'staff' && (
        <section className="agentTraceList">
          <div className="panelTitle">
            <div>
              <span className="eyebrow">OBSERVABILITY · READ ONLY</span>
              <h2>Nhật ký suy luận</h2>
              <p>Thứ tự công cụ có thể kiểm tra lại. Không hiển thị nội dung PII cho LLM.</p>
            </div>
            <span className="badge green">
              <Activity size={13} /> {requests.length} yêu cầu
            </span>
          </div>
          {requests.length ? (
            <div className="traceRows">
              {requests.map((id) => {
                const item = details[id]
                const related = app.tasks.filter((t) => t.request_id === id)
                return (
                  <button className="traceRow" key={id} onClick={() => setChosen(id)}>
                    <span className={`tracePill ${related.some((t) => t.risk === 3) ? 'amber' : ''}`}>
                      <Activity size={14} />
                      {related.some((t) => t.risk === 3) ? 'Cấp 3' : 'Agent trace'}
                    </span>
                    <span className="traceText">
                      Phòng {related[0].room} ·{' '}
                      {item
                        ? item.text || related.map((t) => labels[t.category]).join(', ')
                        : failed.includes(id)
                          ? 'Không tải được nhật ký'
                          : 'Đang tải yêu cầu…'}
                    </span>
                    <span className="traceMode">
                      {displayModes[item?.mode || ''] || item?.mode || 'LLM / quy tắc'}
                    </span>
                    <span className="traceCount">{item?.trace.length || 0} bước</span>
                    <ArrowRight size={16} />
                  </button>
                )
              })}
            </div>
          ) : (
            <Empty icon={Activity}>Yêu cầu mới sẽ hiển thị ở đây cùng lịch sử Agent.</Empty>
          )}
        </section>
      )}
      {chosen && selected ? (
        <Modal title="Luồng ReAct · kiểm soát nhân viên" close={() => setChosen(null)} wide>
          <div className="traceModalHead">
            <span className="eyebrow">REQUEST ID · {chosen}</span>
            <h3>
              {selected.text ||
                app.tasks
                  .filter((t) => t.request_id === chosen)
                  .map((t) => labels[t.category])
                  .join(', ')}
            </h3>
            <div>
              <span className="badge teal">{displayModes[selected.mode] || selected.mode}</span>
              <span className="badge">
                {app.tasks.filter((t) => t.request_id === chosen).length} việc riêng
              </span>
            </div>
          </div>
          <Trace detail={selected} />
          <div className="traceHumanRule">
            <ShieldCheck size={17} />
            <span>
              <b>Human-in-the-loop</b>
              <small>
                Đề xuất được ghi nhận. Việc cấp 3 cần quản lý quyết định bằng tài khoản riêng.
              </small>
            </span>
          </div>
          <div className="traceTaskTable">
            {app.tasks
              .filter((t) => t.request_id === chosen)
              .map((t) => (
                <div key={t.id}>
                  <b>{labels[t.category] || t.category}</b>
                  <span>{departments[t.department] || t.department}</span>
                  <span className={`taskState ${t.status}`}>{statuses[t.status]}</span>
                  <span className={late(t) ? 'overdueText' : ''}>{timeVN(t.due_at)}</span>
                </div>
              ))}
          </div>
          {app.session.role === 'manager' ? (
            <section className="approvalModalSection">
              <div className="eyebrow">QUYẾT ĐỊNH CỦA QUẢN LÝ</div>
              {app.tasks.filter(
                (t) =>
                  t.request_id === chosen &&
                  t.risk === 3 &&
                  ['pending_review', 'manager_review'].includes(t.status),
              ).length ? (
                app.tasks
                  .filter(
                    (t) =>
                      t.request_id === chosen &&
                      t.risk === 3 &&
                      ['pending_review', 'manager_review'].includes(t.status),
                  )
                  .map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      request={selected}
                      onOpen={() => setChosen(t.request_id)}
                    />
                  ))
              ) : (
                <p className="note">Không còn việc Cấp 3 chờ duyệt trong yêu cầu này.</p>
              )}
            </section>
          ) : null}
        </Modal>
      ) : chosen ? (
        <Modal title="Nhật ký yêu cầu" close={() => setChosen(null)}>
          {failed.includes(chosen) ? (
            <>
              <ErrorNote error="Không tải được nhật ký yêu cầu." />
              <button className="button secondary" onClick={() => setRetry((n) => n + 1)}>
                Thử lại
              </button>
            </>
          ) : (
            <div className="loadingScreen">
              <div className="miniSpin" />
              Đang tải nhật ký yêu cầu…
            </div>
          )}
        </Modal>
      ) : null}
    </>
  )
}
