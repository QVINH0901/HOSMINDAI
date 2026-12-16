import { useState } from 'react'
import { Download, ReceiptText } from 'lucide-react'
import { useApp } from '../../app/context'
import type { Bill, Details, Invoice, Voucher } from '../../shared/types'
import { dateKey, dateVN, ErrorNote, Modal, useAction } from '../../shared/ui'
import {
  Add,
  Amount,
  Choice,
  Edit,
  Field,
  methods,
  modes,
  money,
  num,
  stamp,
  Stats,
  Table,
  text,
  useData,
  useList,
} from '../../shared/operations'
import { InvoicePrint, Lines, VoucherPrint } from './Print'

function bank(f: FormData) {
  return { account: text(f, 'account'), bank_ref: text(f, 'bank_ref') }
}
function BankFields() {
  return (
    <>
      <Field name="account" label="Mã tài khoản" maxLength={50} />
      <Field name="bank_ref" label="Mã giao dịch" maxLength={80} />
    </>
  )
}
function Payment({
  invoice,
  close,
  done,
}: {
  invoice?: Details
  close: () => void
  done: (d?: Details) => void
}) {
  const { client } = useApp(),
    [method, set] = useState('cash')
  return (
    <Edit
      title={invoice ? 'Thu tiền hóa đơn' : 'Lập phiếu chi'}
      submit={invoice ? 'Xác nhận thu' : 'Xác nhận chi'}
      close={close}
      save={async (f, key) => {
        const body = {
          request_id: key,
          amount_vnd: num(f, 'amount_vnd'),
          method,
          note: text(f, 'note'),
          ...(method === 'transfer' ? bank(f) : {}),
        }
        if (invoice)
          done(
            await client.post<Details>('/invoices/{invoice_id}/payments', {
              id: invoice.id,
              body,
            }),
          )
        else {
          await client.post('/expenses', { body })
          done()
        }
      }}
    >
      {invoice && (
        <p className="spanTwo">
          {invoice.header.guest} · Phòng {invoice.header.room} · Còn nợ{' '}
          {money(invoice.balance_vnd)}
        </p>
      )}
      <Amount
        label="Số tiền (VND)"
        name="amount_vnd"
        min={1}
        max={invoice?.balance_vnd}
        defaultValue={invoice?.balance_vnd}
      />
      <Choice
        name="method"
        label="Hình thức"
        value={method}
        onChange={set}
        options={methods}
      />
      {method === 'transfer' && <BankFields />}
      <Field
        name="note"
        label={invoice ? 'Ghi chú' : 'Lý do chi'}
        maxLength={300}
        required={!invoice}
      />
    </Edit>
  )
}
export function InvoiceView({
  value,
  close,
}: {
  value: Details
  close: () => void
}) {
  const app = useApp(),
    action = useAction(),
    [pay, setPay] = useState(false),
    [i, set] = useState(value),
    h = i.header
  if (pay)
    return (
      <Payment
        invoice={i}
        close={() => setPay(false)}
        done={(d) => {
          set(d!)
          setPay(false)
          void app.refresh()
          app.toast('Đã lập phiếu thu.')
        }}
      />
    )
  return (
    <Modal title={`Hóa đơn · Phòng ${h.room}`} close={close}>
      <div className="opStack">
        <h3>
          {h.guest} · {h.reference}
        </h3>
        <small>
          {i.id} · {stamp(i.issued)}
        </small>
        <p>
          {stamp(h.arrival)} → {stamp(h.departure)} · {modes[h.mode]}
        </p>
        {h.transfers.map((t, n) => (
          <p key={n}>
            Chuyển {t.previous} → {t.room} · {stamp(t.at)}
          </p>
        ))}
        <Lines lines={i.lines} />
        <Stats
          items={[
            ['Tổng cộng', money(i.total_vnd)],
            ['Đã thu', money(i.paid_vnd)],
            ['Còn nợ', money(i.balance_vnd)],
          ]}
        />
        {i.balance_vnd > 0 && (
          <>
            <p className={i.overdue ? 'note red' : ''}>
              {i.debtor_kind === 'ota' ? 'Đại lý' : 'Khách'} · {i.debtor_name} ·
              Hạn {dateVN(i.due_date)}
            </p>
            <button className="button primary" onClick={() => setPay(true)}>
              Thu tiền còn nợ
            </button>
          </>
        )}
        {i.payments.map((v) => (
          <div key={v.id} className="opPair">
            <span>
              {methods[v.method]} · {money(v.amount_vnd)}
              <small>
                {stamp(v.created)} {v.bank_ref}
              </small>
            </span>
            <VoucherPrint v={v} invoice={i} />
          </div>
        ))}
        <ErrorNote error={action.error} />
        <div className="opTools">
          <InvoicePrint invoice={i} />
          <button
            className="button"
            disabled={action.busy}
            onClick={() =>
              void action.run(() =>
                app.client.download(
                  '/invoices/{invoice_id}/print',
                  { id: i.id },
                  `hoa-don-${i.id}.html`,
                ),
              )
            }
          >
            <Download size={16} />
            Xuất hóa đơn
          </button>
        </div>
      </div>
    </Modal>
  )
}
export function Checkout({
  id,
  room,
  close,
  finish,
}: {
  id: string
  room: string
  close: () => void
  finish: () => void
}) {
  const { data, state } = useData<Bill>('/stays/{stay_id}/bill', {}, id)
  const [invoice, set] = useState<Details>()
  if (invoice) return <InvoiceView value={invoice} close={finish} />
  if (!data)
    return (
      <Modal title="Tạm tính" close={close}>
        {state}
      </Modal>
    )
  return (
    <CheckoutForm id={id} room={room} bill={data} close={close} done={set} />
  )
}
function CheckoutForm({
  id,
  room,
  bill: b,
  close,
  done,
}: {
  id: string
  room: string
  bill: Bill
  close: () => void
  done: (i: Details) => void
}) {
  const app = useApp(),
    [cash, setCash] = useState(String(b.total_vnd)),
    [transfer, setTransfer] = useState('0'),
    [debtor, setDebtor] = useState('guest')
  const left = b.total_vnd - Number(cash) - Number(transfer)
  return (
    <Edit
      title={`Thanh toán & trả phòng ${room}`}
      close={close}
      submit="Xác nhận trả phòng"
      save={async (f, key) => {
        if (left < 0) throw Error('Số thu vượt tổng hóa đơn.')
        if (b.room !== room)
          throw Error('Phòng đã thay đổi. Vui lòng mở lại hồ sơ.')
        const payments = []
        if (+cash)
          payments.push({
            request_id: key + '-cash',
            method: 'cash',
            amount_vnd: +cash,
          })
        if (+transfer)
          payments.push({
            request_id: key + '-bank',
            method: 'transfer',
            amount_vnd: +transfer,
            ...bank(f),
          })
        const body = {
          expected_total_vnd: b.total_vnd,
          payments,
          ...(left > 0
            ? {
                debtor_kind: debtor,
                due_date: text(f, 'due_date'),
                debtor_name: text(f, 'debtor_name') || null,
              }
            : {}),
        }
        const result = await app.client.post<{ invoice: Details }>(
          '/stays/{stay_id}/checkout',
          { id, body },
        )
        done(result.invoice)
        void app.refresh()
      }}
    >
      <div className="spanTwo opStack">
        <p>
          {modes[b.mode]} · Nhận {stamp(b.arrival)} · Mốc trả {stamp(b.cutoff)}
        </p>
        <Lines lines={b.lines} />
        <h3>Tổng tạm tính {money(b.total_vnd)}</h3>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            className="button small"
            onClick={() => {
              setCash(String(b.total_vnd))
              setTransfer('0')
            }}
          >
            Đủ tiền mặt
          </button>
          <button
            type="button"
            className="button small"
            onClick={() => {
              setCash('0')
              setTransfer(String(b.total_vnd))
            }}
          >
            Đủ chuyển khoản
          </button>
          <button
            type="button"
            className="button small"
            onClick={() => {
              setCash('0')
              setTransfer('0')
            }}
          >
            Ghi nợ toàn bộ
          </button>
        </div>
      </div>
      <Amount
        name="cash"
        label="Thực thu tiền mặt"
        value={cash}
        max={b.total_vnd}
        onChange={(e) => setCash(e.target.value)}
      />
      <Amount
        name="transfer"
        label="Thực thu chuyển khoản"
        value={transfer}
        max={b.total_vnd}
        onChange={(e) => setTransfer(e.target.value)}
      />
      {+transfer > 0 && <BankFields />}
      {left !== 0 && (
        <p className={'spanTwo note ' + (left < 0 ? 'red' : 'amber')}>
          {left < 0 ? 'Thu thừa' : 'Ghi nợ'} {money(Math.abs(left))}
        </p>
      )}
      {left > 0 && (
        <>
          <Choice
            label="Bên nợ"
            name="debtor_kind"
            options={{ guest: 'Khách lưu trú', ota: 'Đại lý OTA' }}
            value={debtor}
            onChange={setDebtor}
          />
          <Field
            type="date"
            name="due_date"
            label="Hạn thu"
            defaultValue={dateKey()}
          />
          {debtor === 'ota' && (
            <Field label="Tên đại lý" name="debtor_name" maxLength={140} />
          )}
        </>
      )}
      <label className="opFlag spanTwo">
        <input type="checkbox" required />
        Đã đối chiếu số tiền thực nhận và công nợ
      </label>
    </Edit>
  )
}
function Vouchers({ expense }: { expense: boolean }) {
  const [day, setDay] = useState(''),
    [account, setAccount] = useState(''),
    [method, setMethod] = useState(''),
    [adding, setAdding] = useState(false)
  const list = useList<Voucher>('/vouchers', {
    day,
    method,
    account,
    kind: expense ? 'expense' : 'income',
  })
  const { go } = useApp()
  return (
    <>
      <div className="opTools">
        <Field
          name="day"
          label="Ngày lập"
          type="date"
          value={day}
          required={false}
          onChange={(e) => setDay(e.target.value)}
        />
        <Choice
          label="Hình thức"
          name="method"
          optional="Tất cả"
          value={method}
          onChange={setMethod}
          options={methods}
        />
        <Field
          name="account"
          label="Mã tài khoản"
          required={false}
          value={account}
          onChange={(e) => setAccount(e.target.value)}
        />
        {expense ? (
          <Add label="Lập phiếu chi" click={() => setAdding(true)} />
        ) : (
          <button className="button primary" onClick={() => go('unpaid')}>
            Thu theo hóa đơn
          </button>
        )}
      </div>
      <Table
        state={list.state}
        heads={[
          'Ngày lập',
          'Mã phiếu',
          'Hình thức',
          'Tài khoản / Mã GD',
          'Diễn giải',
          'Số tiền',
          'In phiếu',
        ]}
        rows={list.rows.map((v) => [
          stamp(v.created),
          <span title={v.id}>{v.id.slice(0, 8)}</span>,
          methods[v.method],
          [v.account, v.bank_ref].filter(Boolean).join(' / ') || '–',
          v.note || v.invoice_id?.slice(0, 8),
          money(v.amount_vnd),
          <VoucherPrint v={v} />,
        ])}
      />
      {list.pager}
      {adding && (
        <Payment
          close={() => setAdding(false)}
          done={() => {
            setAdding(false)
            list.reload()
          }}
        />
      )}
    </>
  )
}
export function Ledger({
  page,
}: {
  page: 'debts' | 'unpaid' | 'invoices' | 'income' | 'expenses'
}) {
  if (page === 'expenses' || page === 'income')
    return <Vouchers expense={page === 'expenses'} />
  return <Invoices page={page} />
}
function Invoices({ page }: { page: 'debts' | 'unpaid' | 'invoices' }) {
  const app = useApp(),
    action = useAction(),
    [debtor, set] = useState(''),
    [late, setLate] = useState(false),
    [invoice, open] = useState<Details>()
  const list = useList<Invoice>(
    page === 'debts' ? '/receivables' : '/invoices',
    page === 'debts'
      ? { debtor_kind: debtor, overdue: String(late) }
      : { unpaid: String(page === 'unpaid') },
  )
  const sum = (key: 'total_vnd' | 'balance_vnd' | 'paid_vnd') =>
    money(list.rows.reduce((s, i) => s + i[key], 0))
  return (
    <>
      {page === 'debts' && (
        <div className="opTools">
          <Choice
            name="debtor"
            label="Đối tượng"
            optional="Tất cả"
            options={{ guest: 'Khách', ota: 'Đại lý OTA' }}
            value={debtor}
            onChange={set}
          />
          <label className="opFlag">
            <input
              type="checkbox"
              checked={late}
              onChange={(e) => setLate(e.target.checked)}
            />
            Chỉ quá hạn
          </label>
        </div>
      )}
      {!list.state && (
        <Stats
          items={[
            [`Tổng ${list.rows.length} hóa đơn trên trang`, sum('total_vnd')],
            ['Đã thu', sum('paid_vnd')],
            ['Dư nợ', sum('balance_vnd')],
          ]}
        />
      )}
      <ErrorNote error={action.error} />
      <Table
        state={list.state}
        heads={[
          'Hóa đơn',
          'Ngày xuất',
          'Khách / Đại lý',
          'Tiền phòng',
          'Dịch vụ',
          'Đã thu',
          'Còn nợ',
          'Hạn thu',
          'Chi tiết',
        ]}
        rows={list.rows.map((i) => [
          <span title={i.id}>{i.id.slice(0, 8)}</span>,
          stamp(i.issued),
          i.debtor_name,
          money(i.room_vnd),
          money(i.service_vnd),
          money(i.paid_vnd),
          money(i.balance_vnd),
          i.balance_vnd ? (
            <span className={i.overdue ? 'badge red' : ''}>
              {dateVN(i.due_date)}
            </span>
          ) : (
            'Đã đủ'
          ),
          <button
            className="button small"
            disabled={action.busy}
            onClick={() =>
              void action.run(async () =>
                open(
                  await app.client.get<Details>('/invoices/{invoice_id}', {
                    id: i.id,
                  }),
                ),
              )
            }
          >
            <ReceiptText size={15} />
            {i.balance_vnd ? 'Xem & thu' : 'Xem & in'}
          </button>,
        ])}
      />
      {list.pager}
      {invoice && <InvoiceView value={invoice} close={() => open(undefined)} />}
    </>
  )
}
