import { useState } from 'react'
import {
  Activity,
  BarChart3,
  Building2,
  CalendarCheck,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  FlaskConical,
  Layers,
  LayoutGrid,
  Menu,
  Package,
  QrCode,
  Users,
  UserRoundCog,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useApp } from './context'
import type { Page, Session } from '../shared/types'
import { Reception } from '../modules/bookings/Reception'
import { GuestPortal } from '../modules/guest-portal/GuestPortal'
import { Dispatch } from '../modules/tasks/Dispatch'
import { Benchmark } from '../modules/benchmark/Benchmark'
import { Catalog } from '../modules/operations/Catalog'
import { Ledger } from '../modules/operations/Ledger'
import { Reports } from '../modules/operations/Reports'
import { People } from '../modules/operations/People'
import { Settings } from '../modules/operations/Print'

type Access = 'manager' | 'desk' | 'all'
const item = (label: string, access: Access = 'manager') => ({ label, access })
export const links: Record<Page, ReturnType<typeof item>> = {
  reception: item('Sơ đồ khách sạn', 'all'),
  hotel: item('Thông tin cơ sở', 'all'),
  floors: item('Danh sách tầng', 'all'),
  rooms: item('Danh sách phòng', 'all'),
  audit: item('Nhật ký sử dụng'),
  types: item('Loại phòng', 'all'),
  rates: item('Bảng giá & báo giá', 'desk'),
  settings: item('Cài đặt & mẫu in', 'desk'),
  services: item('Dịch vụ & tồn kho', 'desk'),
  stock: item('Nhập kho & biến động'),
  sales: item('Dịch vụ đã bán'),
  income: item('Phiếu thu'),
  expenses: item('Phiếu chi'),
  debts: item('Công nợ phải thu', 'desk'),
  unpaid: item('Hóa đơn còn nợ', 'desk'),
  revenue: item('Tổng quan doanh thu'),
  invoices: item('Hóa đơn & tiền phòng', 'desk'),
  reconcile: item('Kiểm tra tài khoản'),
  cleaning: item('Dọn phòng', 'all'),
  maintenance: item('Lịch bảo trì', 'all'),
  inhouse: item('Khách đang ở', 'desk'),
  bookings: item('Khách đặt phòng', 'desk'),
  daily: item('Khách theo ngày', 'desk'),
  lost: item('Đồ khách để quên', 'all'),
  contacts: item('Danh bạ khách hàng', 'desk'),
  staff: item('Quản lý nhân viên'),
  permissions: item('Nhóm phân quyền', 'all'),
  shift: item('Lịch sử giao ca', 'all'),
  cash: item('Lịch sử giao tiền', 'desk'),
  dispatch: item('Điều phối & SLA', 'all'),
  guest: item('Cổng khách QR', 'desk'),
  benchmark: item('Benchmark'),
  help: item('Hỗ trợ & hướng dẫn', 'all'),
}
export function allowed(page: Page, role: Session['role']) {
  const access = links[page].access
  return (
    role === 'manager' ||
    access === 'all' ||
    (role === 'reception' && access === 'desk')
  )
}
const groups: [string, LucideIcon, Page[]][] = [
  ['Khách sạn', Building2, ['hotel', 'floors', 'rooms', 'audit']],
  ['Loại phòng & Cài đặt', Layers, ['types', 'rates', 'settings']],
  ['Dịch vụ & Kho', Package, ['services', 'stock', 'sales']],
  ['Công nợ & Thu chi', Wallet, ['income', 'expenses', 'debts', 'unpaid']],
  [
    'Doanh thu & Thống kê',
    BarChart3,
    ['revenue', 'invoices', 'reconcile', 'cleaning', 'maintenance'],
  ],
  ['Khách hàng', Users, ['inhouse', 'bookings', 'daily', 'lost', 'contacts']],
  [
    'Nhân viên & Ca trực',
    UserRoundCog,
    ['staff', 'permissions', 'shift', 'cash'],
  ],
]
export function Navigation({
  route,
  unread,
  expand,
}: {
  route: Page
  unread: number
  expand: () => void
}) {
  const app = useApp(),
    [selected, setSelected] = useState('')
  const visible = (p: Page) => allowed(p, app.session.role)
  const link = (p: Page, Icon?: LucideIcon) =>
    visible(p) && (
      <button
        key={p}
        title={links[p].label}
        aria-label={links[p].label}
        aria-current={route === p ? 'page' : undefined}
        className={route === p ? 'active' : ''}
        onClick={() => app.go(p)}
      >
        {Icon && <Icon size={18} />}
        <span>{links[p].label}</span>
        {p === 'dispatch' && unread > 0 && <em>{unread}</em>}
      </button>
    )
  return (
    <nav className="sideLinks" aria-label="Điều hướng chính">
      <div className="navGroupTitle">VẬN HÀNH</div>
      {link('reception', LayoutGrid)}
      {groups.map(([label, Icon, pages]) => {
        const open = label === selected,
          active = pages.includes(route)
        return (
          pages.some(visible) && (
            <div key={label}>
              <button
                title={label}
                aria-label={label}
                aria-expanded={open}
                className={active ? 'active' : ''}
                onClick={(e) => {
                  const collapsed = e.currentTarget.clientWidth < 100
                  expand()
                  setSelected(open && !collapsed ? '' : label)
                }}
              >
                <Icon size={18} />
                <span>{label}</span>
                <ChevronDown className={open ? 'rotate-180' : ''} size={14} />
              </button>
              {open && (
                <div className="subLinks">{pages.map((p) => link(p))}</div>
              )}
            </div>
          )
        )
      })}
      <div className="navGroupTitle">AI & CỔNG KHÁCH</div>
      {link('dispatch', Activity)}
      {link('guest', QrCode)}
      {link('benchmark', FlaskConical)}
      {link('help', CircleHelp)}
    </nav>
  )
}
export function Shortcuts({ route, open }: { route: Page; open: () => void }) {
  const { go, session } = useApp()
  const list: [Page, string, LucideIcon][] = [
    ['reception', 'Sơ đồ', LayoutGrid],
    session.role === 'staff'
      ? ['cleaning', 'Dọn phòng', ClipboardCheck]
      : ['bookings', 'Đặt phòng', CalendarCheck],
    ['dispatch', 'Điều phối', Activity],
    session.role === 'manager'
      ? ['benchmark', 'Benchmark', FlaskConical]
      : session.role === 'staff'
        ? ['maintenance', 'Bảo trì', Layers]
        : ['guest', 'Cổng khách', QrCode],
  ]
  return (
    <nav className="mobileNav" aria-label="Điều hướng di động">
      {list.map(([p, label, Icon]) => (
        <button
          key={p}
          onClick={() => go(p)}
          className={route === p ? 'active' : ''}
        >
          <Icon size={20} />
          <small>{label}</small>
        </button>
      ))}
      <button onClick={open}>
        <Menu size={20} />
        <small>Menu</small>
      </button>
    </nav>
  )
}
export function View({ route }: { route: Page }) {
  switch (route) {
    case 'reception':
    case 'bookings':
    case 'inhouse':
      return <Reception page={route} />
    case 'guest':
      return <GuestPortal />
    case 'dispatch':
      return <Dispatch />
    case 'benchmark':
      return <Benchmark />
    case 'settings':
      return <Settings />
    case 'income':
    case 'expenses':
    case 'unpaid':
    case 'debts':
    case 'invoices':
      return <Ledger page={route} />
    case 'sales':
    case 'revenue':
    case 'reconcile':
    case 'cleaning':
    case 'maintenance':
      return <Reports page={route} />
    case 'staff':
    case 'permissions':
    case 'cash':
    case 'shift':
    case 'daily':
    case 'contacts':
    case 'lost':
    case 'audit':
    case 'help':
      return <People page={route} />
    default:
      return <Catalog page={route} />
  }
}
