import { useState, type ReactNode } from 'react'
import { Calculator, Pencil } from 'lucide-react'
import { useApp } from '../../app/context'
import { dateKey, dateVN, IconButton } from '../../shared/ui'
import {
  Add,
  Amount,
  Choice,
  Edit,
  Field,
  Flag,
  localTime,
  modes,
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
import type { Rate, Service, Quote } from '../../shared/types'
import { Lines } from './Print'

const names = {
  hotel: 'thông tin cơ sở',
  floors: 'tầng',
  rooms: 'phòng',
  types: 'loại phòng',
  rates: 'mức giá',
  services: 'dịch vụ',
}
type Kind = keyof typeof names
type Movement = {
  service_id: string
  reason: string
  delta: number
  balance: number
  created: string
  actor: string
}
function Stock() {
  const { client, toast, setup } = useApp(),
    [service, set] = useState(''),
    [open, show] = useState(false)
  const items = useData<Service[]>('/services'),
    list = useList<Movement>('/stock-entries', { service_id: service })
  const choices = Object.fromEntries(
    (items.data || [])
      .filter((s) => s.tracked)
      .map((s) => [s.id, `${s.name} · ${s.stock} ${s.unit}`]),
  )
  return (
    <>
      <div className="opTools">
        <Choice
          label="Mặt hàng"
          name="filter"
          optional="Tất cả"
          options={choices}
          value={service}
          onChange={set}
        />
        <Add label="Nhập kho / Điều chỉnh" click={() => show(true)} />
      </div>
      <Table
        state={items.state || list.state}
        heads={[
          'Thời điểm',
          'Mặt hàng',
          'Thay đổi',
          'Tồn sau',
          'Lý do',
          'Người ghi',
        ]}
        rows={list.rows.map((r) => [
          stamp(r.created),
          items.data?.find((i) => i.id === r.service_id)?.name,
          <b className={r.delta > 0 ? 'text-emerald-700' : 'text-amber-800'}>
            {r.delta > 0 ? '+' : ''}
            {r.delta}
          </b>,
          r.balance,
          r.reason,
          setup.staff.find((s) => s.id === r.actor)?.name ||
            r.actor.slice(0, 8),
        ])}
      />
      {list.pager}
      {open && (
        <Edit
          title="Ghi biến động kho"
          close={() => show(false)}
          save={async (f, key) => {
            const id = text(f, 'service_id')
            await client.post('/services/{service_id}/stock', {
              id,
              body: {
                request_id: key,
                delta:
                  num(f, 'delta') * (text(f, 'direction') === 'out' ? -1 : 1),
                reason: text(f, 'reason'),
              },
            })
            show(false)
            set(id)
            items.reload()
            list.reload()
            toast('Đã ghi biến động kho.')
          }}
        >
          <Choice
            label="Mặt hàng"
            name="service_id"
            value={service}
            options={choices}
          />
          <Choice
            name="direction"
            label="Nghiệp vụ"
            options={{ in: 'Nhập thêm', out: 'Điều chỉnh giảm' }}
            value="in"
          />
          <Amount label="Số lượng" name="delta" min={1} max={1000000} />
          <Field name="reason" label="Lý do" maxLength={200} />
        </Edit>
      )}
    </>
  )
}
function Estimate({ close }: { close: () => void }) {
  const { rooms, client } = useApp(),
    [quote, set] = useState<Quote>()
  return (
    <Edit
      title="Báo giá theo bảng giá"
      close={close}
      submit="Tính giá"
      save={async (f) => {
        set(undefined)
        set(
          await client.post<Quote>('/rates/quote', {
            body: {
              mode: text(f, 'mode'),
              room_id: text(f, 'room_id'),
              arrival: text(f, 'arrival') + '+07:00',
              departure: text(f, 'departure') + '+07:00',
            },
          }),
        )
      }}
    >
      <Choice
        label="Phòng"
        name="room_id"
        options={Object.fromEntries(
          rooms.filter((r) => r.active).map((r) => [r.id, r.code]),
        )}
        onChange={undefined}
      />
      <Choice label="Cách tính" name="mode" options={modes} value="daily" />
      <Field
        type="datetime-local"
        label="Giờ đến (UTC+7)"
        name="arrival"
        defaultValue={localTime()}
      />
      <Field
        type="datetime-local"
        label="Giờ đi (UTC+7)"
        name="departure"
        defaultValue={localTime(24)}
      />
      {quote && (
        <div className="spanTwo opStack">
          <p>
            {modes[quote.mode]} · {stamp(quote.arrival)} →{' '}
            {stamp(quote.departure)}
          </p>
          <Lines lines={quote.lines} />
          <b>Tạm tính {money(quote.room_vnd)}</b>
        </div>
      )}
    </Edit>
  )
}
export function Catalog({ page }: { page: Kind | 'stock' }) {
  return page === 'stock' ? <Stock /> : <Records page={page} />
}
function Records({ page }: { page: Kind }) {
  const app = useApp(),
    { client, rooms, types, floors, hotel } = app,
    manager = app.session.role === 'manager'
  const [edit, set] = useState<string>(),
    [quote, show] = useState(false),
    [search, find] = useState('')
  const rates = useData<Rate[]>(page === 'rates' ? '/rates' : null),
    items = useData<Service[]>(page === 'services' ? '/services' : null)
  const floor = floors.find((x) => x.id === edit),
    type = types.find((x) => x.id === edit),
    room = rooms.find((x) => x.id === edit),
    rate = rates.data?.find((x) => x.id === edit),
    service = items.data?.find((x) => x.id === edit)
  const floorNames = Object.fromEntries(floors.map((f) => [f.id, f.name])),
    typeNames = Object.fromEntries(types.map((t) => [t.id, t.name]))
  const match = (s: string) =>
    s.toLowerCase().includes(search.toLowerCase().trim())
  const pen = (id: string) =>
    manager
      ? [
          <IconButton
            title={`Sửa ${names[page]}`}
            icon={Pencil}
            onClick={() => set(id)}
          />,
        ]
      : []
  let heads: string[], rows: ReactNode[][], fields: ReactNode
  const typeChoice = (
    <Choice
      label="Loại phòng"
      name="room_type_id"
      value={room?.room_type_id ?? rate?.room_type_id}
      options={typeNames}
    />
  )
  const active = (
    <Flag
      label="Đang hoạt động"
      name="active"
      checked={room?.active ?? rate?.active ?? service?.active}
    />
  )
  switch (page) {
    case 'hotel':
      heads = ['Tên cơ sở', 'Địa chỉ', 'Điện thoại']
      rows = hotel
        ? [[hotel.name, hotel.address, hotel.phone, ...pen(hotel.id)]]
        : []
      fields = (
        <>
          <Field
            label="Tên cơ sở"
            name="name"
            maxLength={140}
            defaultValue={hotel?.name}
          />
          <Field
            label="Điện thoại"
            name="phone"
            maxLength={32}
            defaultValue={hotel?.phone}
          />
          <Field
            label="Địa chỉ"
            name="address"
            maxLength={300}
            defaultValue={hotel?.address}
          />
        </>
      )
      break
    case 'floors':
      heads = ['Số tầng', 'Tên tầng', 'Số phòng']
      rows = floors
        .filter((f) => match(f.name))
        .map((f) => [
          f.number,
          f.name,
          rooms.filter((r) => r.floor_id === f.id).length,
          ...pen(f.id),
        ])
      fields = (
        <>
          <Amount
            name="number"
            label="Số tầng"
            min={-10}
            max={200}
            defaultValue={floor?.number}
          />
          <Field
            name="name"
            label="Tên tầng"
            maxLength={80}
            defaultValue={floor?.name}
          />
        </>
      )
      break
    case 'rooms':
      heads = ['Phòng', 'Tầng', 'Loại phòng', 'Trạng thái']
      rows = rooms
        .filter((r) =>
          match(
            `${r.code} ${floorNames[r.floor_id]} ${typeNames[r.room_type_id]}`,
          ),
        )
        .map((r) => [
          r.code,
          floorNames[r.floor_id],
          typeNames[r.room_type_id],
          <Tag ok={r.active} />,
          ...pen(r.id),
        ])
      fields = (
        <>
          <Field
            label="Mã phòng"
            name="code"
            readOnly={!!room}
            defaultValue={room?.code}
            maxLength={24}
          />
          <Choice
            name="floor_id"
            label="Tầng"
            options={floorNames}
            value={room?.floor_id}
          />
          {typeChoice}
          {active}
        </>
      )
      break
    case 'types':
      heads = ['Loại phòng', 'Sức chứa', 'Số phòng']
      rows = types
        .filter((t) => match(t.name))
        .map((t) => [
          t.name,
          `${t.capacity} khách`,
          rooms.filter((r) => r.room_type_id === t.id).length,
          ...pen(t.id),
        ])
      fields = (
        <>
          <Field
            name="name"
            label="Tên loại phòng"
            defaultValue={type?.name}
            maxLength={80}
          />
          <Amount
            label="Sức chứa"
            name="capacity"
            min={1}
            max={50}
            defaultValue={type?.capacity ?? 2}
          />
        </>
      )
      break
    case 'rates':
      heads = [
        'Loại phòng',
        'Cách tính',
        'Giá cơ sở',
        'Quá giờ',
        'Cuối tuần',
        'Hiệu lực',
        'Áp dụng',
      ]
      rows = (rates.data || [])
        .filter((r) => match(`${typeNames[r.room_type_id]} ${modes[r.mode]}`))
        .map((r) => [
          typeNames[r.room_type_id],
          `${modes[r.mode]} · ${r.mode === 'hourly' ? r.included_hours + ' giờ' : 'trả ' + r.checkout_hour + 'h'}`,
          money(r.price_vnd),
          `${money(r.overtime_vnd)}/h · miễn ${r.grace_minutes} phút`,
          `${r.weekend_percent}%`,
          `${dateVN(r.valid_from)} → ${r.valid_until ? dateVN(r.valid_until) : 'Mở'}`,
          <Tag ok={r.active} />,
          ...pen(r.id),
        ])
      fields = (
        <>
          {typeChoice}
          <Choice
            label="Cách tính"
            name="mode"
            value={rate?.mode ?? 'daily'}
            options={modes}
          />
          <Amount
            name="price_vnd"
            label="Giá cơ sở (VND)"
            defaultValue={rate?.price_vnd}
          />
          <Amount
            name="weekend_percent"
            label="Phụ thu cuối tuần (%)"
            max={300}
            defaultValue={rate?.weekend_percent ?? 0}
          />
          <Amount
            name="included_hours"
            label="Số giờ trong gói giờ"
            min={1}
            max={24}
            defaultValue={rate?.included_hours ?? 1}
          />
          <Amount
            label="Giờ trả (ngày / đêm)"
            name="checkout_hour"
            max={23}
            defaultValue={rate?.checkout_hour ?? 12}
          />
          <Amount
            name="grace_minutes"
            label="Miễn quá giờ (phút)"
            max={120}
            defaultValue={rate?.grace_minutes ?? 0}
          />
          <Amount
            name="overtime_vnd"
            label="Quá giờ (VND/giờ)"
            defaultValue={rate?.overtime_vnd ?? 0}
          />
          <Field
            label="Từ ngày"
            name="valid_from"
            type="date"
            defaultValue={rate?.valid_from ?? dateKey()}
          />
          <Field
            label="Đến ngày"
            name="valid_until"
            type="date"
            required={false}
            defaultValue={rate?.valid_until ?? ''}
          />
          {active}
        </>
      )
      break
    case 'services':
      heads = [
        'Mã hàng',
        'Dịch vụ',
        'Đơn vị',
        'Giá bán',
        'Tồn kho',
        'Trạng thái',
      ]
      rows = (items.data || [])
        .filter((s) => match(`${s.sku} ${s.name}`))
        .map((s) => [
          s.sku,
          s.name,
          s.unit,
          money(s.price_vnd),
          s.tracked ? s.stock : 'Không theo dõi',
          <Tag ok={s.active} />,
          ...pen(s.id),
        ])
      fields = (
        <>
          <Field
            name="sku"
            label="Mã hàng"
            maxLength={40}
            readOnly={!!service}
            defaultValue={service?.sku}
          />
          <Field
            name="name"
            label="Tên dịch vụ"
            maxLength={120}
            defaultValue={service?.name}
          />
          <Field
            name="unit"
            label="Đơn vị"
            maxLength={24}
            readOnly={!!service}
            defaultValue={service?.unit}
          />
          <Amount
            name="price_vnd"
            label="Giá bán (VND)"
            defaultValue={service?.price_vnd}
          />
          {!service && (
            <>
              <Flag label="Theo dõi tồn kho" name="tracked" />
              <Amount
                name="opening_stock"
                label="Tồn đầu kỳ"
                max={1000000}
                defaultValue={0}
              />
            </>
          )}
          {active}
        </>
      )
      break
  }
  async function save(f: FormData) {
    const input = (k: string) => text(f, k),
      n = (k: string) => num(f, k),
      name = input('name'),
      active = f.has('active'),
      room_type_id = input('room_type_id'),
      price_vnd = n('price_vnd')
    const body = {
      hotel: { name, address: input('address'), phone: input('phone') },
      floors: { name, number: n('number') },
      types: { name, capacity: n('capacity') },
      rooms: {
        code: input('code'),
        floor_id: input('floor_id'),
        room_type_id,
        active,
      },
      rates: {
        room_type_id,
        mode: input('mode'),
        price_vnd,
        valid_from: input('valid_from'),
        valid_until: input('valid_until') || null,
        included_hours: n('included_hours'),
        checkout_hour: n('checkout_hour'),
        overtime_vnd: n('overtime_vnd'),
        weekend_percent: n('weekend_percent'),
        grace_minutes: n('grace_minutes'),
        active,
      },
      services: {
        name,
        sku: input('sku'),
        unit: input('unit'),
        tracked: service?.tracked ?? f.has('tracked'),
        price_vnd,
        active,
        ...(!edit ? { opening_stock: n('opening_stock') } : {}),
      },
    }[page]
    if (page === 'hotel') await client.put('/hotel', { body })
    else if (edit)
      await client.put(
        (
          {
            rooms: '/rooms/{room_id}',
            types: '/room-types/{type_id}',
            floors: '/floors/{floor_id}',
            rates: '/rates/{rate_id}',
            services: '/services/{service_id}',
          } as const
        )[page],
        { id: edit, body },
      )
    else
      await client.post(page === 'types' ? '/room-types' : `/${page}`, {
        body,
      })
    set(undefined)
    app.toast('Đã lưu ' + names[page] + '.')
    void app.refresh()
  }
  return (
    <>
      <div className="opTools">
        {page !== 'hotel' && (
          <SearchBox
            value={search}
            set={find}
            placeholder={`Tìm ${names[page]}`}
          />
        )}
        {page === 'rates' && (
          <button className="button" onClick={() => show(true)}>
            <Calculator size={16} />
            Báo giá
          </button>
        )}
        {manager && (page !== 'hotel' || !hotel) && (
          <Add label={'Thêm ' + names[page]} click={() => set('')} />
        )}
      </div>
      <Table
        state={rates.state || items.state}
        heads={manager ? [...heads, 'Sửa'] : heads}
        rows={rows}
      />
      {edit !== undefined && (
        <Edit
          title={`${edit ? 'Sửa' : 'Thêm'} ${names[page]}`}
          save={save}
          close={() => set(undefined)}
        >
          {fields}
        </Edit>
      )}
      {quote && <Estimate close={() => show(false)} />}
    </>
  )
}
