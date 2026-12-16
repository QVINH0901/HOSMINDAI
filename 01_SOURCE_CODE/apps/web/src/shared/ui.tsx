import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronDown,
  LoaderCircle,
  X,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { message } from './api'
import type { Task, TaskStatus } from './types'

export const dateKey = (date = new Date(), delta = 0) =>
  new Date(date.getTime() + 7 * 3600000 + delta * 86400000)
    .toISOString()
    .slice(0, 10)
export const dateVN = (s: string) =>
  s.slice(0, 10).split('-').reverse().join('/')
export const timeVN = (s: string) =>
  new Date(s).toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  })
export const labels: Record<string, string> = {
  towels: 'Thêm khăn',
  water: 'Nước uống',
  wifi: 'Wi-Fi',
  maintenance: 'Sửa thiết bị',
  cleaning: 'Dọn phòng',
  breakfast: 'Bữa sáng',
  late_checkout: 'Trả phòng muộn',
  early_checkin: 'Nhận phòng sớm',
  other: 'Hỗ trợ khác',
  refund: 'Hoàn tiền',
  room_change: 'Đổi phòng',
  discount: 'Giảm giá',
  compensation: 'Bồi thường',
  payment: 'Thanh toán',
  emergency: 'Khẩn cấp',
}
export const statuses: Record<TaskStatus, string> = {
  pending_review: 'Chờ giao',
  manager_review: 'Chờ quản lý',
  assigned: 'Đã giao',
  in_progress: 'Đang làm',
  reported_done: 'Chờ xác nhận',
  closed: 'Hoàn tất',
  rejected: 'Từ chối',
}
export const departments: Record<string, string> = {
  housekeeping: 'Buồng phòng',
  engineering: 'Kỹ thuật',
  management: 'Quản lý',
  reception: 'Lễ tân',
}
export const demoNames: Record<string, string> = {
  manager: 'Minh Anh',
  desk: 'Hà Linh',
  linen: 'Thanh An',
  tech: 'Hoàng Nam',
  night: 'Mai Chi',
}
export const roles: Record<string, string> = {
  manager: 'Quản lý',
  reception: 'Lễ tân',
  staff: 'Nhân viên',
}
export const pending = (task: Task) =>
  ['pending_review', 'manager_review'].includes(task.status)
export const tracking = (task: Task) =>
  !['closed', 'reported_done', 'rejected'].includes(task.status)
export const late = (task: Task) =>
  tracking(task) && Date.parse(task.due_at) <= Date.now()
export const displayModes: Record<string, string> = {
  llm: 'LLM',
  button: 'Nút dịch vụ',
  no_key: 'Quy tắc cục bộ',
  invalid_endpoint: 'Dự phòng · địa chỉ không hợp lệ',
  low_confidence: 'Dự phòng · độ tin cậy thấp',
  invalid_label: 'Dự phòng · nhãn sai',
  unavailable_or_invalid: 'Dự phòng · LLM không khả dụng',
  emergency: 'Bộ lọc khẩn cấp',
}
export function useClock(ms = 1000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}
export function duration(seconds: number) {
  const value = Math.abs(Math.ceil(seconds))
  return [Math.floor(value / 3600), Math.floor(value / 60) % 60, value % 60]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
}
export function Timer({
  until,
  warning = 300,
}: {
  until: string
  warning?: number
}) {
  const remaining = (Date.parse(until) - useClock()) / 1000
  return (
    <span
      className={`timer ${remaining <= 0 ? 'danger' : remaining <= warning ? 'amber' : ''}`}
    >
      {remaining <= 0 ? 'Trễ ' : ''}
      {duration(remaining)}
    </span>
  )
}
export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const lock = useRef(false)
  async function run(action: () => Promise<unknown>) {
    if (lock.current) return
    lock.current = true
    setError('')
    setBusy(true)
    try {
      return await action()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
      lock.current = false
    }
  }
  return { busy, error, setError, run }
}
export function Spinner() {
  return (
    <LoaderCircle aria-label="Đang xử lý" className="animate-spin" size={18} />
  )
}
export function ErrorNote({ error }: { error?: string }) {
  return error ? (
    <p className="note red" role="alert">
      <TriangleAlert size={18} />
      {error}
    </p>
  ) : null
}
export function Empty({
  icon: Icon = Check,
  children,
}: {
  icon?: LucideIcon
  children: ReactNode
}) {
  return (
    <div className="empty">
      <Icon size={25} />
      {children}
    </div>
  )
}
export function IconButton({
  icon: Icon,
  title,
  onClick,
  active = false,
  disabled = false,
}: {
  icon: LucideIcon
  title: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      disabled={disabled}
      type="button"
      className={'iconBtn ' + (active ? 'chosen' : '')}
      title={title}
      aria-label={title}
      onClick={onClick}
    >
      <Icon size={18} />
    </button>
  )
}
export function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  children: ReactNode
}) {
  return (
    <div className="selectBox">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <ChevronDown size={15} />
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
  wide = false,
  busy = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <div className="modalContent">
        <header>
          <h2>{title}</h2>
          <IconButton disabled={busy} title="Đóng" icon={X} onClick={close} />
        </header>
        <div className="modalBody">{children}</div>
      </div>
    </dialog>
  )
}
export function Brand() {
  return (
    <span className="brand">
      <img src="/hosmind.svg" width="34" height="34" alt="" />
      <b>
        HOSMIND <span>AI</span>
      </b>
    </span>
  )
}
