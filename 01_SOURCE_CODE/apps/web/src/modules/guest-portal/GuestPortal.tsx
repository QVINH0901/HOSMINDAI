import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  DoorOpen,
  Globe2,
  LifeBuoy,
  MessageSquareText,
  Send,
  ShieldAlert,
  Sparkles,
  Wifi,
} from 'lucide-react'
import { useApp } from '../../app/context'
import { api, ApiError, isDemo } from '../../shared/api'
import type { GuestPass, GuestTask, Receipt } from '../../shared/types'
import { ErrorNote, labels, useAction } from '../../shared/ui'

const choices = [
  'towels',
  'water',
  'wifi',
  'maintenance',
  'cleaning',
  'breakfast',
  'late_checkout',
  'early_checkin',
  'other',
  'emergency',
]
const i18n = {
  vi: {
    back: 'Quay về',
    step: 'KỲ LƯU TRÚ CỦA BẠN',
    hello: 'Xin chào',
    lead: 'Phòng đã sẵn sàng. Bạn cần chúng tôi giúp gì hôm nay?',
    choose: 'Yêu cầu nhanh',
    custom: 'Hoặc mô tả bằng lời',
    placeholder: 'Mô tả điều bạn cần…',
    send: 'Gửi yêu cầu',
    sending: 'Đang gửi…',
    track: 'Yêu cầu của bạn',
    updates: 'Trạng thái được cập nhật trực tiếp',
    empty: 'Bạn chưa có yêu cầu nào. Những điều nhỏ, chúng tôi luôn sẵn lòng.',
    received: 'Đã gửi yêu cầu',
    questions: 'Đang có khói hoặc tình huống khẩn cấp?',
    call: 'Gọi ngay lễ tân',
    examples: 'Ví dụ: “Máy lạnh hơi ồn, cho mình xin thêm khăn nhé.”',
    processing: 'Đã tiếp nhận',
    pending: 'Đang chờ khách sạn',
    waiting: 'Đang chờ khách sạn',
    working: 'Nhân viên đang hỗ trợ',
    done: 'Đã hoàn tất?',
    verify: 'Xong rồi',
    reopen: 'Chưa, cần thêm hỗ trợ',
    opened: 'Đã mở lại yêu cầu',
    footer: 'ĐỐI TÁC CỦA BẠN TRONG KỲ LƯU TRÚ',
    notfound: 'Mã lưu trú không hợp lệ',
    reset: 'Quét lại mã QR của phòng hoặc liên hệ lễ tân.',
    room: 'PHÒNG',
    saved: 'Đã ghi nhận. Nhân viên khách sạn sẽ theo dõi yêu cầu của bạn.',
    wait: 'Đang gửi yêu cầu…',
    noPhone: 'Gọi số lễ tân được niêm yết tại khách sạn.',
  },
  en: {
    back: 'Go back',
    step: 'YOUR STAY',
    hello: 'Welcome',
    lead: 'Your room is ready. How can we help you today?',
    choose: 'Quick requests',
    custom: 'Or tell us what you need',
    placeholder: 'Describe what you need…',
    send: 'Send request',
    sending: 'Sending…',
    track: 'Your requests',
    updates: 'Status is refreshed live',
    empty: 'Nothing here yet. We are here for the little things.',
    received: 'Request received',
    questions: 'Smoke or an emergency?',
    call: 'Call reception now',
    examples: 'For example: “The AC sounds a little loud. Could I get extra towels?”',
    processing: 'Received',
    pending: 'Awaiting confirmation',
    waiting: 'Hotel team has been notified',
    working: 'A team member is on it',
    done: 'Has this been resolved?',
    verify: 'Yes, thank you',
    reopen: 'Not yet, I need help',
    opened: 'Your request is reopened',
    footer: 'HERE FOR YOU DURING YOUR STAY',
    notfound: 'This guest link is invalid',
    reset: 'Please scan the room QR code again or contact reception.',
    room: 'ROOM',
    saved: 'Thank you. The hotel team is following up.',
    wait: 'Sending request…',
    noPhone: 'Please call the reception number displayed at the property.',
  },
}
const statusText: Record<string, { vi: string; en: string }> = {
  pending_review: { vi: 'Đang chờ lễ tân giao việc', en: 'Awaiting reception assignment' },
  manager_review: { vi: 'Quản lý đang xem xét', en: 'Awaiting manager review' },
  assigned: { vi: 'Nhân viên chuẩn bị hỗ trợ', en: 'A team member is on the way' },
  in_progress: { vi: 'Đang được hỗ trợ', en: 'Your request is in progress' },
  reported_done: { vi: 'Khách sạn đang kiểm tra', en: 'The team is confirming completion' },
  closed: { vi: 'Đã hoàn tất', en: 'Completed' },
  rejected: { vi: 'Đã trao đổi với khách sạn', en: 'Reviewed with the hotel' },
}

function getSelectedGuest(): GuestPass | null {
  const fragment = new URLSearchParams(location.hash.slice(1))
  const params = fragment.has('guest') ? fragment : new URLSearchParams(location.search)
  const token = params.get('guest')
  if (!token) return null
  return { token, room: params.get('room') || '—', stayId: params.get('stay') || '' }
}
function GuestInterface({
  pass,
  standalone,
  onBack,
}: {
  pass: GuestPass
  standalone: boolean
  onBack: () => void
}) {
  const client = useMemo(() => api(), []),
    action = useAction(),
    [language, setLanguage] = useState<'vi' | 'en'>('vi'),
    [tasks, setTasks] = useState<GuestTask[]>([]),
    [text, setText] = useState(''),
    [button, setButton] = useState(''),
    [notice, setNotice] = useState(''),
    [receipt, setReceipt] = useState<Receipt | null>(null),
    [loaded, setLoaded] = useState(false),
    [offline, setOffline] = useState(false),
    [invalid, setInvalid] = useState(false),
    version = useRef(0)
  const t = i18n[language],
    labelsMap =
      language === 'vi'
        ? labels
        : Object.fromEntries(
            Object.entries(labels).map(([k, v]) => [
              k,
              (
                {
                  towels: 'Extra towels',
                  water: 'Drinking water',
                  wifi: 'Wi-Fi',
                  maintenance: 'Maintenance',
                  cleaning: 'Room cleaning',
                  breakfast: 'Breakfast',
                  late_checkout: 'Late checkout',
                  early_checkin: 'Early check-in',
                  other: 'Something else',
                  emergency: 'Emergency',
                  refund: 'Refund',
                  discount: 'Discount',
                  compensation: 'Compensation',
                  payment: 'Payment',
                  room_change: 'Room change',
                } as Record<string, string>
              )[k] || v,
            ]),
          )
  const fetchTasks = useCallback(async () => {
    if (!pass.token) return
    const current = ++version.current
    try {
      const records = await client.get<GuestTask[]>('/guest/tasks', { guest: pass.token })
      if (current !== version.current) return
      setTasks(records)
      setOffline(false)
      setLoaded(true)
    } catch (e) {
      if (current !== version.current) return
      if (e instanceof ApiError && e.status === 401) {
        setInvalid(true)
        setTasks([])
      } else setOffline(true)
    }
  }, [client, pass.token])
  useEffect(() => {
    if (invalid) return
    void fetchTasks()
    const poll = setInterval(fetchTasks, 5000)
    return () => {
      version.current++
      clearInterval(poll)
    }
  }, [fetchTasks, invalid])
  async function send(e: FormEvent) {
    e.preventDefault()
    if (!text.trim() && !button) return
    setNotice('')
    await action.run(async () => {
      const item = await client.post<Receipt>('/guest/requests', {
        guest: pass.token,
        body: { text: text.trim(), button: button || null },
      })
      version.current++
      setReceipt(item)
      setLoaded(true)
      setOffline(false)
      setTasks((old) => [
        ...item.tasks,
        ...old.filter((t) => !item.tasks.some((fresh) => fresh.id === t.id)),
      ])
      setText('')
      setButton('')
      setNotice(
        item.alert === 'red'
          ? language === 'vi'
            ? 'Đã bật cảnh báo đỏ. Hãy gọi lễ tân ngay nếu cần trợ giúp khẩn cấp.'
            : 'A red alert has been raised. Call reception now for urgent assistance.'
          : t.saved,
      )
    })
  }
  async function verify(task: GuestTask, decision: 'verify' | 'reopen') {
    await action.run(async () => {
      await client.post(`/guest/tasks/{task_id}/verify`, {
        guest: pass.token,
        id: task.id,
        query: { decision },
      })
      await fetchTasks()
      setNotice(
        decision === 'verify'
          ? language === 'vi'
            ? 'Cảm ơn bạn đã xác nhận.'
            : 'Thank you for confirming.'
          : language === 'vi'
            ? 'Đã gửi yêu cầu hỗ trợ thêm.'
            : 'We have asked the team to follow up.',
      )
    })
  }
  const property = isDemo ? 'MỘC STAY DEMO' : 'HOSMIND AI'
  if (invalid)
    return (
      <section className="guestInvalid" role="alert">
        <DoorOpen size={24} />
        <h2>{t.notfound}</h2>
        <p>{t.reset}</p>
        {!standalone && (
          <button className="button ghost" onClick={onBack}>
            {t.back}
          </button>
        )}
      </section>
    )
  return (
    <section className="guestExperience" lang={language} data-standalone={standalone}>
      <header className="guestHeader">
        {!standalone && (
          <button className="guestBack" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>{t.back}</span>
          </button>
        )}
        <span className="guestBrand">
          <img src="/hosmind.svg" alt="" /> {property}
        </span>
        <button
          className="guestLang"
          onClick={() => setLanguage((x) => (x === 'vi' ? 'en' : 'vi'))}
          aria-label="Đổi ngôn ngữ"
        >
          <Globe2 size={18} />
          <b>{language === 'vi' ? 'VI' : 'EN'}</b>
        </button>
      </header>
      <div className="guestLayout">
        <div className="guestFeature">
          <img src="/guest-hotel.jpg" alt="Khu vực nghỉ dưỡng" />
          <div className="guestPhotoShade" />
          <div className="guestFeatureCopy">
            <span>
              <Sparkles size={14} /> {property}
              {isDemo ? ' · TP. HỒ CHÍ MINH' : ''}
            </span>
            <h1>
              A slower
              <br />
              <i>kind of stay.</i>
            </h1>
            <p>Good hospitality is often made of the smallest moments.</p>
            <div className="guestFeatureRooms">
              <span>YOUR PRIVATE STAY</span>
              <b>
                {t.room} {pass.room}
              </b>
            </div>
          </div>
        </div>
        <section className="guestPanel">
          <div className="guestIntro">
            <span className="eyebrow">
              <span className="onlineIndicator" /> {t.step} · {pass.room}
            </span>
            <h2>{t.hello}</h2>
            <p>{t.lead}</p>
            <div className="guestRoomChip">
              <DoorOpen size={16} />
              <span>
                <small>{t.room}</small>
                <b>{pass.room}</b>
              </span>
              <span className="guestConnected">
                <Wifi size={15} />{' '}
                {offline
                  ? language === 'vi'
                    ? 'Mất kết nối'
                    : 'Offline'
                  : !loaded
                    ? language === 'vi'
                      ? 'Đang kết nối'
                      : 'Connecting'
                    : language === 'vi'
                      ? 'Đã kết nối'
                      : 'Connected'}
              </span>
            </div>
          </div>
          <form className="guestRequest" onSubmit={send}>
            <div className="guestSectionTitle">
              <b>{t.choose}</b>
              <span>{language === 'vi' ? 'CHỌN MỘT' : 'SELECT ONE'}</span>
            </div>
            <div className="quickChoices">
              {choices.map((key) => (
                <button
                  key={key}
                  type="button"
                  data-choice={key}
                  className={button === key ? 'chosen' : ''}
                  aria-pressed={button === key}
                  onClick={() => setButton(button === key ? '' : key)}
                >
                  {labelsMap[key]}
                </button>
              ))}
            </div>
            <label className="guestTextLabel">
              {t.custom}
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.placeholder}
                maxLength={1000}
                rows={3}
              />
            </label>
            <span className="guestExample">{t.examples}</span>
            <ErrorNote error={action.error} />
            {notice ? (
              <p className={`guestFlash ${receipt?.alert === 'red' ? 'red' : ''}`} role="status">
                {receipt?.alert === 'red' ? <ShieldAlert size={18} /> : <Check size={18} />} {notice}
              </p>
            ) : null}
            <button
              className="button primary guestSend"
              disabled={action.busy || (!text.trim() && !button)}
            >
              {action.busy ? null : <Send size={17} />} {action.busy ? t.wait : t.send}
              <ArrowRight size={17} />
            </button>
          </form>
          {receipt?.alert === 'red' ? (
            <div className="guestEmergency">
              <span>
                <ShieldAlert size={19} />
              </span>
              <div>
                <b>{t.questions}</b>
                <p>
                  {language === 'vi'
                    ? 'Hệ thống đã báo nhân viên trực. Vui lòng gọi trực tiếp để phản hồi nhanh.'
                    : 'The team has been alerted. Call directly for the quickest response.'}
                </p>
                {receipt.contact_reception && receipt.contact_reception !== '0' ? (
                  <a href={`tel:${receipt.contact_reception}`}>
                    <LifeBuoy size={16} />
                    {t.call} {receipt.contact_reception}
                  </a>
                ) : (
                  <p className="noPhone">
                    <LifeBuoy size={16} />
                    {t.noPhone}
                  </p>
                )}
              </div>
            </div>
          ) : null}
          <section className="guestTasks">
            <div className="guestSectionTitle">
              <div>
                <b>{t.track}</b>
                <small>{t.updates}</small>
              </div>
              <span className="taskCount">{tasks.length.toString().padStart(2, '0')}</span>
            </div>
            {!loaded ? (
              <div className="guestTaskLoading">
                <div className="miniSpin" />
                {language === 'vi' ? 'Đang kiểm tra yêu cầu…' : 'Checking your requests…'}
              </div>
            ) : tasks.length === 0 ? (
              <div className="guestEmpty">
                <MessageSquareText size={19} />
                {t.empty}
              </div>
            ) : (
              <div className="guestTaskList">
                {tasks.map((task) => {
                  const closed = ['closed', 'rejected'].includes(task.status)
                  return (
                    <article className={`guestTask ${task.status}`} key={task.id}>
                      <span className="taskTimeline">
                        <i />
                      </span>
                      <div className="guestTaskInfo">
                        <div>
                          <b>{labelsMap[task.category] || task.category}</b>
                          <span className={`guestTaskState ${task.status}`}>
                            {statusText[task.status]?.[language] || task.status}
                          </span>
                        </div>
                        <small>
                          <Clock3 size={13} />
                          {language === 'vi' ? 'Hạn phản hồi' : 'Response by'} ·{' '}
                          {new Date(task.due_at).toLocaleTimeString(
                            language === 'vi' ? 'vi-VN' : 'en-US',
                            { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' },
                          )}
                        </small>
                        {task.status === 'reported_done' ? (
                          <div className="verifyGuest">
                            <span>{t.done}</span>
                            <button onClick={() => void verify(task, 'verify')}>{t.verify}</button>
                            <button onClick={() => void verify(task, 'reopen')}>{t.reopen}</button>
                          </div>
                        ) : null}
                      </div>
                      <span
                        className={'guestTaskGlyph ' + (closed ? 'complete' : '')}
                        aria-label={statusText[task.status]?.[language]}
                      >
                        {closed ? <Check size={15} /> : <span />}
                      </span>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
          <footer className="guestPanelFooter">
            <ShieldAlert size={14} />
            <span>
              {language === 'vi'
                ? 'Yêu cầu khẩn cấp cần gọi trực tiếp lễ tân.'
                : 'For emergencies, please contact reception directly.'}
            </span>
          </footer>
        </section>
      </div>
      <div className="guestBottom">
        <span /> {t.footer} <span />
      </div>
    </section>
  )
}
function GuestPicker() {
  const app = useApp(),
    [pass, setPass] = useState<GuestPass | null>(null)
  const passList = app.passes.filter((x) => app.stays.some((s) => s.id === x.stayId && !s.closed_at))
  if (pass)
    return (
      <GuestInterface
        pass={pass}
        standalone={false}
        onBack={() => {
          setPass(null)
          void app.refresh()
        }}
      />
    )
  return (
    <section className="guestSelect">
      <header className="guestHeader">
        <button className="guestBack" onClick={() => app.go('reception')}>
          <ArrowLeft size={18} />
          Lễ tân
        </button>
        <span className="guestBrand">
          <img src="/hosmind.svg" alt="" /> {isDemo ? 'MỘC STAY DEMO' : 'HOSMIND AI'}
        </span>
      </header>
      <div className="guestSelectBody">
        <div className="eyebrow">GUEST QR PORTAL</div>
        <h2>Chọn phòng lưu trú</h2>
        <p>
          Chỉ mở được cổng phòng đã nhận check-in. Nhân viên lễ tân có thể quét mã QR tại trang xác nhận
          nhận phòng.
        </p>
        {passList.length ? (
          <div className="guestPassList">
            {passList.map((pass) => (
              <button key={pass.stayId} onClick={() => setPass(pass)}>
                <DoorOpen size={19} />
                <b>Phòng {pass.room}</b>
                <span>Đang lưu trú</span>
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        ) : (
          <div className="guestSelectEmpty">
            <DoorOpen size={24} />
            <b>Chưa có liên kết khách</b>
            <span>Xác nhận check-in trước để tạo mã QR cổng khách.</span>
          </div>
        )}
        <button className="button ghost" onClick={() => app.go('reception')}>
          Về lễ tân
        </button>
      </div>
    </section>
  )
}
function GuestLink() {
  const pass = getSelectedGuest()
  return pass ? (
    <GuestInterface pass={pass} standalone onBack={() => location.replace('/')} />
  ) : (
    <main className="guestInvalid">
      <DoorOpen size={32} />
      <h2>Mã QR không hợp lệ</h2>
      <p>Vui lòng quét lại mã phòng hoặc liên hệ lễ tân.</p>
      <a className="button primary" href="/">
        Về trang đăng nhập
      </a>
    </main>
  )
}
export function GuestPortal({ guestLink = false }: { guestLink?: boolean }) {
  return guestLink ? <GuestLink /> : <GuestPicker />
}
