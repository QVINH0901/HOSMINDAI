import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  LoaderCircle,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import {
  api,
  isDemo,
  publicDemo,
  readOverview,
  signIn,
  staffKey,
} from '../shared/api'
import { AppContext } from './context'
import { startDemo } from '../modules/setup/demo'
import type { GuestPass, Overview, Page, Session } from '../shared/types'
import {
  Brand,
  demoNames,
  IconButton,
  roles,
  useAction,
  dateKey,
  dateVN,
} from '../shared/ui'
import { Navigation, View, links, allowed, Shortcuts } from './Navigation'
import { GuestPortal } from '../modules/guest-portal/GuestPortal'

const empty: Overview = {
  hotel: null,
  floors: [],
  types: [],
  rooms: [],
  bookings: [],
  stays: [],
  tasks: [],
  alerts: [],
  setup: { staff: [], sop: [] },
}
function Login({
  onLogin,
  onPass,
}: {
  onLogin: (s: Session) => void
  onPass: (p: GuestPass) => void
}) {
  const action = useAction(),
    [name, setName] = useState(isDemo ? 'desk' : ''),
    [password, setPassword] = useState(isDemo ? 'Demo-desk-27' : ''),
    [hotel, setHotel] = useState('demo'),
    [role, setRole] = useState<'reception' | 'manager'>('reception')
  async function login(e: FormEvent) {
    e.preventDefault()
    await action.run(async () => {
      const s = await signIn(hotel, name, password)
      if (isDemo && s.hotel_id === 'demo') {
        const seedSession = await startDemo(onPass)
        await api(seedSession.access_token).post('/auth/logout')
      }
      onLogin(s)
    })
  }
  async function demo() {
    await action.run(async () => {
      if (!isDemo)
        throw Error('Chạy lệnh npm run demo để mở dữ liệu trình diễn riêng.')
      const s = await startDemo(onPass)
      onLogin(s)
    })
  }
  return (
    <main className="loginScreen">
      <div className="loginBackdrop">
        <img src="/guest-hotel.jpg" alt="Khu lưu trú ấm cúng" />
        <div />
      </div>
      <div className="loginHeader">
        <Brand />
        <span>
          <ShieldCheck size={15} /> HỆ THỐNG VẬN HÀNH
        </span>
      </div>
      <div className="loginBody">
        <section className="loginPanel">
          <div className="eyebrow">
            {isDemo ? 'MỘC STAY · DỮ LIỆU GIẢ LẬP' : 'NHÂN VIÊN KHÁCH SẠN'}
          </div>
          <h1>Đăng nhập HOSMIND AI</h1>
          {(publicDemo || import.meta.env.VITE_DEMO_MODE === '1') && (
            <p role="note">
              Bản thử dùng chung. Chỉ dùng ảnh mẫu và thông tin giả lập.
            </p>
          )}
          {isDemo && (
            <button
              className="button primary block demoQuick"
              onClick={demo}
              disabled={action.busy}
              type="button"
            >
              <Sparkles size={16} />{' '}
              {action.busy ? 'Đang kiểm tra…' : 'Vào trải nghiệm HOSMIND demo'}
            </button>
          )}
          {isDemo && (
            <div className="loginRoles" role="group" aria-label="Vai trò mẫu">
              {(['reception', 'manager'] as const).map((r) => (
                <button
                  key={r}
                  aria-pressed={role === r}
                  disabled={action.busy}
                  onClick={() => {
                    setRole(r)
                    setHotel('demo')
                    setName(r === 'manager' ? 'manager' : 'desk')
                    setPassword(
                      r === 'manager' ? 'Demo-manager-27' : 'Demo-desk-27',
                    )
                  }}
                  className={role === r ? 'selected' : ''}
                  type="button"
                >
                  <span className="roleAvatar">
                    {r === 'reception' ? 'HL' : 'MA'}
                  </span>
                  <span>
                    <b>{r === 'manager' ? 'Quản lý' : 'Lễ tân'}</b>
                    <small>
                      {r === 'manager'
                        ? 'Điều hành & phê duyệt'
                        : 'Booking & nhận phòng'}
                    </small>
                  </span>
                  <span className="radioDot" />
                </button>
              ))}
            </div>
          )}
          <form onSubmit={login}>
            <label>
              Mã khách sạn
              <input
                value={hotel}
                onChange={(e) => setHotel(e.target.value)}
                autoComplete="organization"
                required
                maxLength={64}
              />
            </label>
            <label>
              Tên tài khoản
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="username"
                required
                maxLength={80}
              />
            </label>
            <label>
              Mật khẩu
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                autoComplete="current-password"
                required
                maxLength={256}
              />
            </label>
            <p className="loginError" role="alert">
              {action.error}
            </p>
            <button
              className={`button block ${isDemo ? 'secondary' : 'primary'}`}
              disabled={action.busy}
            >
              {action.busy ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : null}{' '}
              Vào ca trực <ArrowRight size={17} />
            </button>
          </form>
          {!isDemo && (
            <div className="secureNotice">
              <ShieldCheck size={15} /> Phiên làm việc có thời hạn. Không chia
              sẻ tài khoản hoặc mã khách.
            </div>
          )}
        </section>
      </div>
      <footer className="loginCopyright">
        CHAT LGTV <span>·</span> ĐẠI HỌC TÔN ĐỨC THẮNG <span>·</span> BẢN THỬ
        NGHIỆM
      </footer>
    </main>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      const raw = localStorage.getItem(staffKey)
      return raw ? (JSON.parse(raw) as Session) : null
    } catch {
      return null
    }
  })
  const [overview, setOverview] = useState<Overview>(empty),
    [passes, setPasses] = useState<GuestPass[]>(() => {
      if (!isDemo || !session) return []
      try {
        return JSON.parse(sessionStorage.getItem('hosmind.demo.passes') || '[]')
      } catch {
        return []
      }
    }),
    [route, setRoute] = useState<Page>(
      session?.role === 'staff' ? 'dispatch' : 'reception',
    ),
    [loaded, setLoaded] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [sidebar, setSidebar] = useState(false),
    [compact, setCompact] = useState(
      () => localStorage.getItem('hosmind.compact') === '1',
    ),
    [update, setUpdate] = useState(0),
    [switching, setSwitching] = useState(false)
  const sessionRef = useRef(session),
    lastLoad = useRef(0)
  sessionRef.current = session
  const [fragment, setFragment] = useState(location.hash)
  useEffect(() => {
    const update = () => setFragment(location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  const isGuestLink = [fragment.slice(1), location.search].some((s) =>
    new URLSearchParams(s).has('guest'),
  )
  useEffect(() => {
    if (!isDemo || isGuestLink) return
    if (session && passes.length)
      sessionStorage.setItem('hosmind.demo.passes', JSON.stringify(passes))
    else sessionStorage.removeItem('hosmind.demo.passes')
  }, [session, passes, isGuestLink])
  const revision = useRef(0)
  const client = useMemo(
    () => api(session?.access_token),
    [session?.access_token],
  )
  const refresh = useCallback(async () => {
    const s = sessionRef.current
    if (!s || isGuestLink) return
    const version = ++revision.current
    setLoading(true)
    setError('')
    try {
      const data = await readOverview(api(s.access_token), s.role === 'staff')
      if (version !== revision.current || sessionRef.current !== s) return
      setOverview(data)
      if (s.role !== 'staff')
        setPasses((prev) =>
          prev.flatMap((p) => {
            const stay = data.stays.find(
              (x) => x.id === p.stayId && !x.closed_at,
            )
            const b = data.bookings.find((x) => x.id === stay?.booking_id)
            return b ? [{ ...p, room: b.room }] : []
          }),
        )
      setLoaded(true)
      lastLoad.current = Date.now()
    } catch (e) {
      if (version !== revision.current || sessionRef.current !== s) return
      const text = e instanceof Error ? e.message : 'Lỗi kết nối.'
      setError(text)
      setLoaded(true)
    } finally {
      if (version === revision.current) setLoading(false)
    }
  }, [isGuestLink])
  useEffect(() => {
    if (session && !isGuestLink) void refresh()
  }, [session?.access_token, isGuestLink, refresh, route])
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [route, session?.access_token])
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        !isGuestLink &&
        !loading &&
        sessionRef.current &&
        document.visibilityState === 'visible' &&
        Date.now() - lastLoad.current > 13000
      )
        void refresh()
    }, 15000)
    return () => clearInterval(interval)
  }, [refresh, isGuestLink, loading])
  useEffect(() => {
    function ended(e: Event) {
      if (
        sessionRef.current?.access_token === (e as CustomEvent<string>).detail
      ) {
        localStorage.removeItem(staffKey)
        sessionRef.current = null
        setPasses([])
        setSession(null)
        setOverview(empty)
        setNotice('Phiên đăng nhập đã hết hạn.')
      }
    }
    window.addEventListener('session-ended', ended)
    return () => window.removeEventListener('session-ended', ended)
  }, [])
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 3600)
    return () => clearTimeout(t)
  }, [notice])
  const addPass = useCallback(
    (pass: GuestPass) =>
      setPasses((p) => [pass, ...p.filter((x) => x.stayId !== pass.stayId)]),
    [],
  )
  const login = useCallback((s: Session) => {
    sessionRef.current = s
    localStorage.setItem(staffKey, JSON.stringify(s))
    setSession(s)
    setOverview(empty)
    setLoaded(false)
    setSidebar(false)
    setRoute(s.role === 'staff' ? 'dispatch' : 'reception')
    setNotice(`Xin chào ${(isDemo && demoNames[s.username]) || s.username}.`)
  }, [])
  const logout = useCallback(async () => {
    const old = sessionRef.current
    if (old) {
      void api(old.access_token)
        .post('/auth/logout')
        .catch(() => {})
    }
    sessionRef.current = null
    localStorage.removeItem(staffKey)
    setSession(null)
    setOverview(empty)
    setPasses([])
    setSidebar(false)
    setNotice('Đã kết thúc phiên làm việc.')
  }, [])
  const toast = useCallback((text: string) => setNotice(text), [])
  const reload = useCallback(async () => {
    setUpdate((v) => v + 1)
    await refresh()
  }, [refresh])
  const state = {
    ...overview,
    client,
    session: session!,
    demo: isDemo,
    revision: update,
    passes: session?.role === 'staff' ? [] : passes,
    addPass,
    go: (p: Page) => {
      if (session && allowed(p, session.role)) setRoute(p)
      setSidebar(false)
    },
    refresh: reload,
    toast,
  }

  if (isGuestLink) return <GuestPortal key={fragment} guestLink />
  if (!session) return <Login onLogin={login} onPass={addPass} />
  const unread = overview.alerts.filter((a) => !a.acknowledged_at).length
  const name = (isDemo && demoNames[session.username]) || session.username
  async function switchAccount(username: string) {
    if (!isDemo || session?.hotel_id !== 'demo' || switching) return
    setSwitching(true)
    try {
      const next = await signIn('demo', username, `Demo-${username}-27`)
      if (sessionRef.current !== session) return
      login(next)
      void client.post('/auth/logout').catch(() => {})
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể đổi tài khoản.')
    } finally {
      setSwitching(false)
    }
  }
  return (
    <AppContext.Provider value={state} key={session.access_token}>
      <div className={'appShell ' + (compact ? 'compact' : '')}>
        <aside className={'sideNav ' + (sidebar ? 'open' : '')}>
          <div className="sidebarLogo">
            <Brand />
            <IconButton
              icon={X}
              title="Đóng menu"
              onClick={() => setSidebar(false)}
            />
          </div>
          <Navigation
            route={route}
            unread={unread}
            expand={() => {
              setCompact(false)
              localStorage.setItem('hosmind.compact', '0')
            }}
          />
          <div className="sidebarBottom">
            <span className="avatar">{name.slice(0, 1).toUpperCase()}</span>
            <div className="userText">
              <b>{name}</b>
              <small>{roles[session.role]}</small>
            </div>
            <IconButton icon={LogOut} title="Đăng xuất" onClick={logout} />
          </div>
        </aside>
        {sidebar && (
          <button
            aria-label="Ẩn điều hướng"
            className="mobileBackdrop"
            onClick={() => setSidebar(false)}
          />
        )}
        <main className="mainPanel">
          <header className="topbar">
            <div className="topbarLeft">
              <IconButton
                icon={Menu}
                title="Mở menu"
                onClick={() => setSidebar(true)}
              />
              <div className="collapseControl">
                <IconButton
                  icon={compact ? PanelLeftOpen : PanelLeftClose}
                  title={compact ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                  onClick={() => {
                    localStorage.setItem('hosmind.compact', compact ? '0' : '1')
                    setCompact(!compact)
                  }}
                />
              </div>
              <div className="crumb">
                <b>{overview.hotel?.name || session.hotel_id}</b>
                <ChevronRight size={14} />
                <span>{links[route].label}</span>
              </div>
            </div>
            <div className="topbarRight">
              <span className="statusPill">
                <i />
                {isDemo ? 'Demo' : 'Trong ca'}
              </span>
              <IconButton
                icon={RefreshCw}
                title="Làm mới dữ liệu"
                onClick={() => void reload()}
                disabled={loading}
              />
              {session.role !== 'staff' && (
                <div className="alertBell">
                  <IconButton
                    icon={Bell}
                    title="Cảnh báo điều phối"
                    onClick={() => state.go('dispatch')}
                  />
                  {unread > 0 && <b>{unread}</b>}
                </div>
              )}
              {isDemo && session.hotel_id === 'demo' ? (
                <select
                  aria-label="Chuyển tài khoản demo"
                  className="roleSwitch"
                  value={session.username}
                  disabled={switching}
                  onChange={(e) => void switchAccount(e.target.value)}
                >
                  <option value="manager">Quản lý</option>
                  <option value="desk">Lễ tân</option>
                  <option value="linen">Buồng phòng</option>
                  <option value="tech">Kỹ thuật</option>
                  <option value="night">Ca đêm</option>
                  {!demoNames[session.username] && (
                    <option value={session.username}>{session.username}</option>
                  )}
                </select>
              ) : (
                <button
                  className="button small"
                  onClick={logout}
                  title="Đăng xuất để đổi tài khoản"
                >
                  {roles[session.role]} <LogOut size={15} />
                </button>
              )}
            </div>
          </header>
          <div className="workspace">
            {error && (
              <div className="globalNotice red" role="alert">
                <span>{error}</span>
                <button onClick={() => void reload()}>Thử lại</button>
              </div>
            )}
            {!loaded ? (
              <div className="loadingScreen">
                <LoaderCircle size={24} className="animate-spin" /> Đang tải dữ
                liệu…
              </div>
            ) : (
              <>
                {route !== 'reception' && (
                  <div className="pageHeading">
                    <h1>{links[route].label}</h1>
                    <span className="todayDate">{dateVN(dateKey())}</span>
                  </div>
                )}
                {allowed(route, session.role) && (
                  <View key={route} route={route} />
                )}
              </>
            )}
          </div>
        </main>
        <Shortcuts route={route} open={() => setSidebar(true)} />
        {notice && (
          <div className="toast" role="status">
            <Check size={17} />
            {notice}
            <IconButton
              icon={X}
              title="Đóng thông báo"
              onClick={() => setNotice('')}
            />
          </div>
        )}
      </div>
    </AppContext.Provider>
  )
}
export default App
