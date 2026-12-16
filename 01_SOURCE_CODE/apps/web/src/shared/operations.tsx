import {
  useEffect,
  useState,
  type ReactNode,
  type InputHTMLAttributes,
} from 'react'
import { ChevronLeft, ChevronRight, Inbox, Plus, Search } from 'lucide-react'
import { useApp } from '../app/context'
import { message, type Route } from './api'
import {
  dateKey,
  dateVN,
  Empty,
  ErrorNote,
  IconButton,
  Modal,
  Spinner,
  timeVN,
  useAction,
} from './ui'

export const money = (n: number) => `${n.toLocaleString('vi-VN')} ₫`
export const stamp = (s: string) =>
  `${timeVN(s)} · ${dateVN(dateKey(new Date(s)))}`
export const localTime = (hours = 0) =>
  new Date(Date.now() + (7 + hours) * 3600000).toISOString().slice(0, 16)
export const modes = {
  daily: 'Theo ngày',
  overnight: 'Qua đêm',
  hourly: 'Theo giờ',
}
export const methods = { cash: 'Tiền mặt', transfer: 'Chuyển khoản' }
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
    x.toString(16).padStart(8, '0'),
  ).join('')
export const text = (data: FormData, key: string) =>
  String(data.get(key) ?? '').trim()
export const num = (data: FormData, key: string) => Number(text(data, key))
export function useData<T>(
  path: Route<'get'> | null,
  query: Record<string, string> = {},
  id?: string,
) {
  const { client, revision } = useApp()
  const params = new URLSearchParams(
    Object.entries(query).filter(([, v]) => v !== ''),
  ).toString()
  const [retry, setRetry] = useState(0),
    [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  const key = JSON.stringify([path, params, id, revision, retry])
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    client
      .get<T>(path, {
        id,
        query: Object.fromEntries(new URLSearchParams(params)),
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ key, error: message(error) })
      })
    return () => controller.abort()
  }, [client, key, path, params, id])
  const current = result?.key === key ? result : null
  const reload = () => setRetry((v) => v + 1)
  const state = !path ? null : !current ? (
    <div className="opPending">
      <Spinner />
      Đang tải dữ liệu…
    </div>
  ) : current.error ? (
    <div>
      <ErrorNote error={current.error} />
      <button className="button" onClick={reload}>
        Thử lại
      </button>
    </div>
  ) : null
  return { data: current?.data, state, reload }
}
export function useList<T>(
  path: Route<'get'>,
  query: Record<string, string> = {},
) {
  const key = JSON.stringify([path, query])
  const [cursor, set] = useState({ key, offset: 0 })
  const offset = key === cursor.key ? cursor.offset : 0
  const { data, state, reload } = useData<T[]>(path, {
    ...query,
    offset: String(offset),
  })
  const pager = (offset > 0 || data?.length === 200) && (
    <div className="opPager">
      <IconButton
        icon={ChevronLeft}
        title="Trang trước"
        disabled={!offset}
        onClick={() => set({ key, offset: offset - 200 })}
      />
      <span>Trang {1 + offset / 200}</span>
      <IconButton
        icon={ChevronRight}
        title="Trang sau"
        disabled={data?.length !== 200}
        onClick={() => set({ key, offset: offset + 200 })}
      />
    </div>
  )
  return { rows: data ?? [], state, pager, reload }
}
export function Table({
  heads,
  rows,
  state,
}: {
  heads: string[]
  rows: ReactNode[][]
  state?: ReactNode
}) {
  if (state) return state
  if (!rows.length) return <Empty icon={Inbox}>Chưa có dữ liệu phù hợp.</Empty>
  return (
    <div className="opTable">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j} data-label={heads[j]}>
                  <div>{v ?? '–'}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function SearchBox({
  value,
  set,
  placeholder = 'Tìm trong trang',
}: {
  value: string
  set: (v: string) => void
  placeholder?: string
}) {
  return (
    <label className="opSearch">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export function Add({ label, click }: { label: string; click: () => void }) {
  return (
    <button className="button primary" onClick={click}>
      <Plus size={16} />
      {label}
    </button>
  )
}
export function Field({
  label,
  name,
  required = true,
  ...props
}: { label: string; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label>
      {label}
      <input required={required} name={name} {...props} />
    </label>
  )
}
export function Amount({
  min = 0,
  max = 1e12,
  ...props
}: Parameters<typeof Field>[0]) {
  return (
    <Field
      type="number"
      inputMode={Number(min) < 0 ? undefined : 'numeric'}
      min={min}
      max={max}
      step="1"
      {...props}
    />
  )
}
export function Choice({
  label,
  name,
  options,
  value,
  onChange,
  optional,
}: {
  label: string
  name: string
  options: Record<string, string>
  value?: string
  onChange?: (s: string) => void
  optional?: string
}) {
  return (
    <label>
      {label}
      <select
        name={name}
        aria-label={label || optional || name}
        required={!optional}
        {...(onChange
          ? { value, onChange: (e) => onChange(e.target.value) }
          : { defaultValue: value ?? '' })}
      >
        <option value="" disabled={!optional}>
          {optional || 'Chọn'}
        </option>
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Flag({
  label,
  name,
  checked = true,
}: {
  label: string
  name: string
  checked?: boolean
}) {
  return (
    <label className="opFlag">
      <input type="checkbox" name={name} defaultChecked={checked} />
      {label}
    </label>
  )
}
export function Edit({
  title,
  children,
  save,
  close,
  submit = 'Lưu thay đổi',
  wide = false,
}: {
  title: string
  children: ReactNode
  save: (data: FormData, requestId: string) => Promise<unknown>
  close: () => void
  submit?: string
  wide?: boolean
}) {
  const action = useAction(),
    [key] = useState(uid)
  return (
    <Modal title={title} close={close} busy={action.busy} wide={wide}>
      <form
        className="opForm"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          void action.run(() => save(data, key))
        }}
      >
        <fieldset disabled={action.busy}>{children}</fieldset>
        <ErrorNote error={action.error} />
        <div className="opFoot">
          <button
            type="button"
            disabled={action.busy}
            className="button ghost"
            onClick={close}
          >
            Hủy
          </button>
          <button disabled={action.busy} className="button primary">
            {action.busy && <Spinner />}
            {submit}
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="opStats">
      {items.map(([name, value]) => (
        <div key={name}>
          <small>{name}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}
export function Tag({ ok, text }: { ok: boolean; text?: string }) {
  return (
    <span className={'badge ' + (ok ? 'green' : 'amber')}>
      {text || (ok ? 'Đang dùng' : 'Tạm khóa')}
    </span>
  )
}
