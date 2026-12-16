import { useEffect, useRef, useState } from "react";
import {
  BedDouble,
  Plus,
  ArrowRight,
  ScanLine,
  Package,
  LogOut,
  MessageSquare,
  ArrowLeftRight,
  CheckCircle2,
  Upload,
  CalendarDays,
  Users,
  Clock,
  Search,
} from "lucide-react";
import * as D from "./domain";
import {
  Badge,
  Banner,
  Button,
  EditForm,
  Empty,
  Field,
  Modal,
  Panel,
  PrintButton,
  Table,
  Timer,
  download,
  type ViewProps,
  type InputDef,
} from "./ui";
const options = <T extends { id: string }>(xs: T[], label: (x: T) => string) =>
  xs.map((x) => ({ value: x.id, label: label(x) }));
export function BookingPanel({ s, role, commit }: ViewProps) {
  const [create, setCreate] = useState(false),
    [filter, setFilter] = useState("");
  const upload = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="toolbar">
        <div>
          <h3>Đặt phòng & nhập danh sách</h3>
          <p>
            Nhập CSV nguyên tử: lỗi ở một dòng sẽ giữ nguyên toàn bộ dữ liệu.
          </p>
        </div>
        <div className="button-row">
          <Button
            kind="ghost"
            onClick={() =>
              download("booking-mau-10-phong.csv", D.bookingCSV(s))
            }
          >
            Tải CSV mẫu
          </Button>
          <Button
            disabled={role === "staff"}
            kind="ghost"
            onClick={() => upload.current?.click()}
          >
            <Upload size={16} /> Import CSV
          </Button>
          <Button disabled={role === "staff"} onClick={() => setCreate(true)}>
            <Plus size={16} /> Tạo booking
          </Button>
        </div>
      </div>
      <input
        hidden
        ref={upload}
        type="file"
        accept=".csv,text/csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) {
            try {
              D.need(file.size < 2_000_000, "CSV tối đa 2 MB.");
              const text = await file.text();
              commit((d) => {
                D.importBookings(d, role, text);
              }, "Đã nhập danh sách booking.");
            } catch (err) {
              commit(() => {
                throw err;
              });
            }
          }
          e.target.value = "";
        }}
      />
      <div className="search-box">
        <Search size={17} />
        <input
          aria-label="Tìm booking"
          placeholder="Tìm tên khách, nguồn đặt phòng…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <Table
        heads={[
          "Khách hàng",
          "Phòng",
          "Ngày đến / đi",
          "Nguồn",
          "Trạng thái",
          "",
        ]}
      >
        {s.bookings
          .filter((b) =>
            (b.name + b.source).toLowerCase().includes(filter.toLowerCase()),
          )
          .map((b) => (
            <tr key={b.id}>
              <td>
                <b>{b.name}</b>
                <small>{b.phone || "Chưa có liên hệ"}</small>
              </td>
              <td>{s.rooms.find((r) => r.id === b.roomId)?.code}</td>
              <td>
                {b.arrival}
                <small>{b.departure}</small>
              </td>
              <td>{b.source}</td>
              <td>
                <Badge>
                  {
                    {
                      reserved: "Đặt trước",
                      checked_in: "Đã nhận",
                      cancelled: "Đã hủy",
                      checked_out: "Đã trả",
                    }[b.status]
                  }
                </Badge>
              </td>
              <td>
                {b.status === "reserved" && (
                  <Button
                    disabled={role === "staff"}
                    kind="ghost"
                    onClick={() =>
                      commit((d) => {
                        D.desk(role);
                        d.bookings.find((x) => x.id === b.id)!.status =
                          "cancelled";
                        D.refreshRooms(d);
                        D.audit(d, role, `Hủy booking ${b.name}`);
                      }, "Đã hủy booking")
                    }
                  >
                    Hủy đặt
                  </Button>
                )}
              </td>
            </tr>
          ))}
      </Table>
      {create && (
        <EditForm
          title="Tạo booking"
          onClose={() => setCreate(false)}
          fields={[
            { key: "name", label: "Tên khách" },
            {
              key: "phone",
              label: "Số điện thoại (không bắt buộc)",
              required: false,
            },
            {
              key: "roomId",
              label: "Phòng",
              options: options(s.rooms, (r) => r.code),
            },
            { key: "arrival", label: "Ngày đến", type: "date", value: D.day() },
            {
              key: "departure",
              label: "Ngày trả",
              type: "date",
              value: D.day(Date.now() + 86400000),
            },
            { key: "source", label: "Nguồn", value: "Trực tiếp" },
          ]}
          onSave={(v) =>
            commit(
              (d) =>
                D.reserve(
                  d,
                  role,
                  v as unknown as Omit<D.Booking, "id" | "status">,
                ),
              "Đã tạo booking",
            )
          }
        />
      )}
    </>
  );
}
function Checkin({
  p,
  room,
  onClose,
}: {
  p: ViewProps;
  room: D.Room;
  onClose: () => void;
}) {
  const { s, role, commit } = p;
  const [started] = useState(Date.now()),
    [mrz, setMrz] = useState(""),
    [result, setResult] = useState<D.MRZResult | null>(null),
    [fields, setFields] = useState<D.Identity>({
      name: "",
      document: "",
      birth: "",
      nationality: "",
      sex: "",
      expiry: "",
    }),
    [baseline, setBaseline] = useState<D.Identity | null>(null),
    [origin, setOrigin] = useState<"sample" | "entered">("entered"),
    [photo, setPhoto] = useState<string | null>(null),
    [mode, setMode] = useState<D.Mode>("daily"),
    [booking, setBooking] = useState(
      s.bookings.find(
        (b) =>
          b.roomId === room.id &&
          b.status === "reserved" &&
          b.arrival <= D.day(),
      )?.id || "",
    ),
    [review, setReview] = useState(false),
    [error, setError] = useState("");
  const photoRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    },
    [],
  );
  const parse = (text: string, sample = false) => {
    try {
      const r = D.parseMRZ(text);
      setResult(r);
      setFields(r.fields);
      setBaseline(r.fields);
      setOrigin(sample ? "sample" : "entered");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Modal title={`Nhận phòng ${room.code} · Đối chiếu MRZ`} onClose={onClose}>
      <Banner>
        Đọc dòng MRZ ngay trên máy. Ảnh dùng để đối chiếu, không tự OCR hình
        ảnh. Mẫu là dữ liệu giả lập.
      </Banner>
      <div className="button-row">
        <Button
          kind="ghost"
          onClick={() => {
            setMrz(D.SAMPLE_MRZ);
            parse(D.SAMPLE_MRZ, true);
          }}
        >
          <ScanLine size={16} /> Chọn hộ chiếu mẫu
        </Button>
        <Button
          kind="ghost"
          onClick={() => {
            const f = D.cccdSample();
            setFields(f);
            setBaseline(f);
            setOrigin("sample");
            setResult(null);
            setMrz("");
          }}
        >
          Chọn CCCD mẫu
        </Button>
      </div>
      <Field label="Ảnh đối chiếu (tùy chọn, không lưu)">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              if (f.size > 10_000_000) {
                setError("Ảnh tối đa 10 MB.");
                return;
              }
              if (photoRef.current) URL.revokeObjectURL(photoRef.current);
              const url = URL.createObjectURL(f);
              photoRef.current = url;
              setPhoto(url);
            }
          }}
        />
      </Field>
      {photo && (
        <img
          className="passport-preview"
          src={photo}
          alt="Ảnh giấy tờ đối chiếu tạm thời"
        />
      )}
      <Field label="Dòng MRZ TD3 / TD1">
        <textarea
          className="mrz-input"
          rows={3}
          value={mrz}
          onChange={(e) => setMrz(e.target.value)}
          placeholder="Dán hai dòng hộ chiếu TD3 hoặc ba dòng TD1"
        />
      </Field>
      <Button kind="ghost" onClick={() => parse(mrz)}>
        Trích xuất & kiểm tra checksum
      </Button>
      {error && <Banner tone="danger">{error}</Banner>}
      {result && (
        <div className="checks">
          {result.checks.map((c) => (
            <Badge key={c.label} tone={c.valid ? "green" : "red"}>
              {c.label}: {c.valid ? "Đúng" : `${c.actual} ≠ ${c.expected}`}
            </Badge>
          ))}
        </div>
      )}
      <p className="small">
        Đối chiếu số giấy tờ:{" "}
        <span className="document-highlight">
          {[...fields.document].map((c, i) => (
            <mark key={i} className={/[A-Z01685]/i.test(c) ? "ambiguous" : ""}>
              {c}
            </mark>
          ))}
        </span>
      </p>
      <p className="muted small">
        Tô vàng chữ cái và nhóm dễ nhầm 0/O · 1/I/L · 8/B · 5/S. Kiểm tra bằng
        mắt trước khi xác nhận.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!review) {
            setError("Cần xác nhận đã đối chiếu giấy tờ.");
            return;
          }
          const edited = baseline
            ? Object.keys(fields).filter(
                (k) =>
                  fields[k as keyof D.Identity] !==
                  baseline[k as keyof D.Identity],
              ).length
            : 6;
          if (
            commit(
              (d) =>
                D.checkIn(
                  d,
                  role,
                  room.id,
                  fields,
                  mode,
                  started,
                  edited,
                  origin,
                  booking || undefined,
                ),
              "Nhận phòng thành công. Ảnh đã xóa khỏi bộ nhớ tạm.",
            )
          ) {
            if (photoRef.current) URL.revokeObjectURL(photoRef.current);
            photoRef.current = null;
            setPhoto(null);
            onClose();
          }
        }}
      >
        <div className="form-grid">
          {(
            [
              ["name", "Họ tên"],
              ["document", "Số giấy tờ"],
              ["nationality", "Quốc tịch"],
              ["birth", "Ngày sinh"],
              ["sex", "Giới tính"],
              ["expiry", "Ngày hết hạn"],
            ] as const
          ).map(([key, label]) => (
            <Field label={label} key={key}>
              <input
                required
                value={fields[key]}
                type={key === "birth" || key === "expiry" ? "date" : "text"}
                onChange={(e) =>
                  setFields({ ...fields, [key]: e.target.value })
                }
              />
            </Field>
          ))}
          <Field label="Cách tính tiền">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as D.Mode)}
            >
              {Object.entries(D.modeNames).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Liên kết booking">
            <select
              value={booking}
              onChange={(e) => {
                setBooking(e.target.value);
                const b = s.bookings.find((x) => x.id === e.target.value);
                if (b) setFields({ ...fields, name: b.name });
              }}
            >
              <option value="">Khách vãng lai</option>
              {s.bookings
                .filter((b) => b.roomId === room.id && b.status === "reserved")
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {b.arrival}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        {result && !result.valid && (
          <Banner tone="warning">
            Checksum chưa đạt: sửa MRZ hoặc đối chiếu và xác nhận nhập tay. Kết
            quả không được ghi nhận là OCR chính xác.
          </Banner>
        )}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={review}
            onChange={(e) => setReview(e.target.checked)}
          />{" "}
          Tôi đã đối chiếu và chịu trách nhiệm xác nhận thông tin.
        </label>
        <Button type="submit">
          Xác nhận Check-in <ArrowRight size={17} />
        </Button>
      </form>
    </Modal>
  );
}
export default function Rooms(p: ViewProps) {
  const { s, role, commit, now, print } = p;
  const [selected, setSelected] = useState(""),
    [action, setAction] = useState(""),
    [status, setStatus] = useState("all"),
    [search, setSearch] = useState("");
  const r = s.rooms.find((x) => x.id === selected),
    stay = r ? D.activeStay(s, r.id) : undefined;
  const [form, setForm] = useState<{
    title: string;
    fields: InputDef[];
    save: (v: Record<string, string>) => boolean;
  } | null>(null);
  const desk = role !== "staff";
  function service() {
    if (!stay) return;
    setForm({
      title: `Thêm dịch vụ · Phòng ${r!.code}`,
      fields: [
        {
          key: "serviceId",
          label: "Dịch vụ",
          options: options(
            s.services,
            (x) =>
              `${x.name} · ${D.money(x.price)} · ${x.tracked ? "tồn " + x.stock : "không quản lý kho"}`,
          ),
        },
        {
          key: "quantity",
          label: "Số lượng",
          type: "number",
          min: 1,
          value: 1,
        },
      ],
      save: (v) =>
        commit(
          (d) =>
            D.addService(d, role, stay.id, v.serviceId, Number(v.quantity)),
          "Đã thêm dịch vụ và trừ tồn kho",
        ),
    });
  }
  function checkOut() {
    if (!stay) return;
    const total = D.bill(stay).reduce((a, x) => a + x.total, 0);
    setForm({
      title: `Thanh toán & Trả phòng ${r!.code}`,
      fields: [
        {
          key: "paid",
          label: `Tổng tạm tính ${D.money(total)} · Số tiền thu`,
          type: "number",
          min: 0,
          max: total,
          value: total,
        },
        {
          key: "method",
          label: "Hình thức thanh toán",
          value: "cash",
          options: [
            { value: "cash", label: "Tiền mặt" },
            { value: "transfer", label: "Chuyển khoản" },
          ],
        },
      ],
      save: (v) => {
        let inv: D.Invoice | undefined;
        const ok = commit((d) => {
          inv = D.checkout(
            d,
            role,
            stay.id,
            Number(v.paid),
            v.method as "cash" | "transfer",
          );
        }, "Đã trả phòng và lập hóa đơn.");
        if (ok && inv) {
          print(
            `HÓA ĐƠN ${inv.id}`,
            inv.lines,
            `Khách: ${inv.name} · Phòng ${inv.room}`,
            inv.total,
          );
          setSelected("");
        }
        return ok;
      },
    });
  }
  return (
    <>
      <div className="stats-grid">
        {(
          [
            "available",
            "occupied",
            "reserved",
            "dirty",
            "maintenance",
          ] as D.RoomStatus[]
        ).map((k) => (
          <button
            key={k}
            className={`stat-card ${k} ${status === k ? "selected" : ""}`}
            onClick={() => setStatus(status === k ? "all" : k)}
          >
            <span>{D.statuses[k]}</span>
            <strong>
              {s.rooms
                .filter((r) => r.status === k)
                .length.toString()
                .padStart(2, "0")}
            </strong>
            <BedDouble size={22} />
          </button>
        ))}
      </div>
      <div className="room-toolbar">
        <div className="tabs">
          <button
            className={status === "all" ? "active" : ""}
            onClick={() => setStatus("all")}
          >
            Tất cả phòng <b>{s.rooms.length}</b>
          </button>
          <button
            className={status === "occupied" ? "active" : ""}
            onClick={() => setStatus("occupied")}
          >
            Khách đang ở
          </button>
        </div>
        <div className="search-box">
          <Search size={17} />
          <input
            aria-label="Tìm phòng"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm số phòng, tên khách…"
          />
        </div>
      </div>
      <div className="floor-panels">
        {[...s.floors]
          .sort((a, b) => a.number - b.number)
          .map((f) => (
            <section key={f.id} className="floor">
              <div className="floor-heading">
                <h3>{f.name}</h3>
                <span>
                  {s.rooms.filter((r) => r.floorId === f.id).length} phòng
                </span>
                <div />
              </div>
              <div className="room-grid">
                {s.rooms
                  .filter(
                    (r) =>
                      r.floorId === f.id &&
                      (status === "all" || r.status === status) &&
                      (r.code + " " + (D.activeStay(s, r.id)?.name || ""))
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .map((room) => {
                    const live = D.activeStay(s, room.id),
                      type = s.types.find((t) => t.id === room.typeId)!;
                    return (
                      <button
                        key={room.id}
                        className={`room-card ${room.status}`}
                        onClick={() => setSelected(room.id)}
                        aria-label={`Phòng ${room.code}`}
                      >
                        <div className="room-card-top">
                          <span className="room-code">{room.code}</span>
                          <span className="room-status">
                            <i />
                            {D.statuses[room.status]}
                          </span>
                        </div>
                        <div className="room-type">
                          <BedDouble size={16} />
                          {type.name}
                        </div>
                        <div className="room-person">
                          {live ? (
                            <>
                              <Users size={14} />
                              {live.name}
                            </>
                          ) : room.status === "reserved" ? (
                            <>
                              <CalendarDays size={14} />
                              Sẵn lịch nhận phòng
                            </>
                          ) : (
                            <>
                              <Clock size={14} />
                              {room.status === "available"
                                ? "Sẵn sàng đón khách"
                                : room.status === "dirty"
                                  ? "Chờ xác nhận buồng phòng"
                                  : "Tạm ngừng phục vụ"}
                            </>
                          )}
                        </div>
                        <div className="room-card-bottom">
                          <strong>
                            {D.money(type.daily)}
                            <small>/ ngày</small>
                          </strong>
                          <ArrowRight size={16} />
                        </div>
                      </button>
                    );
                  })}
              </div>
            </section>
          ))}
      </div>
      <div className="bottom-note">
        <CheckCircle2 size={16} /> Thay đổi được lưu trên trình duyệt này{" "}
        <span>•</span> Dữ liệu mẫu có thể khôi phục trong Cài đặt
      </div>
      {r && action !== "checkin" && (
        <Modal
          title={`Phòng ${r.code} · ${D.statuses[r.status]}`}
          onClose={() => setSelected("")}
        >
          <div className="room-detail-header">
            <Badge tone={r.status === "occupied" ? "green" : "neutral"}>
              {s.types.find((t) => t.id === r.typeId)?.name}
            </Badge>
            <span>{s.floors.find((f) => f.id === r.floorId)?.name}</span>
          </div>
          {stay ? (
            <>
              <h3>{stay.name}</h3>
              <p>
                Nhận: {D.dt(stay.start)} · {D.modeNames[stay.mode]}
              </p>
              <Panel title="Khai báo tạm trú · Mốc nội bộ 12 giờ">
                <Timer due={stay.due} now={now} />
                {stay.declaredAt ? (
                  <Badge tone="green">Đã đánh dấu khai báo</Badge>
                ) : (
                  <Button
                    disabled={!desk}
                    kind="ghost"
                    onClick={() =>
                      commit((d) => {
                        D.desk(role);
                        d.stays.find((x) => x.id === stay.id)!.declaredAt =
                          Date.now();
                        D.audit(
                          d,
                          role,
                          `Đánh dấu đã khai báo phòng ${r.code}`,
                        );
                      }, "Đã cập nhật trạng thái khai báo")
                    }
                  >
                    Đánh dấu đã khai báo
                  </Button>
                )}
                <Button
                  disabled={!desk}
                  kind="ghost"
                  onClick={() =>
                    download(
                      "doi-chieu-khai-bao.csv",
                      D.csv([
                        [
                          "Họ tên",
                          "Ngày sinh",
                          "Giới tính",
                          "Quốc tịch",
                          "Số giấy tờ",
                          "Ngày hết hạn",
                          "Phòng",
                          "Thời gian đến",
                        ],
                        [
                          stay.name,
                          stay.birth,
                          stay.sex,
                          stay.nationality,
                          stay.document,
                          stay.expiry,
                          r.code,
                          D.dt(stay.start),
                        ],
                      ]),
                    )
                  }
                >
                  Xuất dữ liệu đối chiếu khai báo
                </Button>
                <p className="muted small">
                  CSV nội bộ; cần đối chiếu mẫu cổng khai báo địa phương, chưa
                  tự gửi cơ quan chức năng.
                </p>
              </Panel>
              <Table heads={["Khoản mục", "SL", "Thành tiền"]}>
                {D.bill(stay).map((x, i) => (
                  <tr key={i}>
                    <td>{x.name}</td>
                    <td>{x.quantity}</td>
                    <td>{D.money(x.total)}</td>
                  </tr>
                ))}
              </Table>
              <div className="total-row">
                Tạm tính{" "}
                <b>{D.money(D.bill(stay).reduce((a, x) => a + x.total, 0))}</b>
              </div>
            </>
          ) : (
            <Empty text="Phòng chưa có khách lưu trú" />
          )}
          <div className="quick-actions">
            {!stay && ["available", "reserved"].includes(r.status) && (
              <Button disabled={!desk} onClick={() => setAction("checkin")}>
                <ScanLine size={18} /> Nhận phòng + MRZ
              </Button>
            )}
            {stay && (
              <>
                <Button disabled={!desk} onClick={service}>
                  <Package size={18} /> Thêm dịch vụ / Minibar
                </Button>
                <Button
                  disabled={!desk}
                  kind="ghost"
                  onClick={() =>
                    setForm({
                      title: "Chuyển phòng",
                      fields: [
                        {
                          key: "destination",
                          label: "Phòng đích",
                          options: options(
                            s.rooms.filter((x) => x.status === "available"),
                            (x) => x.code,
                          ),
                        },
                      ],
                      save: (v) => {
                        const ok = commit(
                          (d) => D.moveStay(d, role, stay.id, v.destination),
                          "Đã chuyển phòng, giữ giá ban đầu",
                        );
                        if (ok) setSelected(v.destination);
                        return ok;
                      },
                    })
                  }
                >
                  <ArrowLeftRight size={18} /> Chuyển phòng
                </Button>
                <Button
                  disabled={!desk}
                  kind="ghost"
                  onClick={() =>
                    setForm({
                      title: "Gia hạn lưu trú",
                      fields: [
                        {
                          key: "end",
                          label: "Ngày trả dự kiến",
                          type: "date",
                          value: D.day(stay.plannedEnd + 86400000),
                        },
                      ],
                      save: (v) =>
                        commit((d) => {
                          D.desk(role);
                          const end = new Date(
                            `${v.end}T12:00:00+07:00`,
                          ).getTime();
                          D.need(
                            end > Date.now(),
                            "Ngày trả phải ở tương lai.",
                          );
                          D.need(
                            !d.bookings.some(
                              (b) =>
                                b.id !== stay.bookingId &&
                                b.roomId === r.id &&
                                b.status === "reserved" &&
                                new Date(
                                  `${b.arrival}T14:00:00+07:00`,
                                ).getTime() < end,
                            ),
                            "Trùng booking kế tiếp.",
                          );
                          d.stays.find((x) => x.id === stay.id)!.plannedEnd =
                            end;
                          D.audit(
                            d,
                            role,
                            `Gia hạn phòng ${r.code} tới ${v.end}`,
                          );
                        }, "Đã gia hạn"),
                    })
                  }
                >
                  Gia hạn
                </Button>
                <Button
                  disabled={!desk}
                  kind="ghost"
                  onClick={() =>
                    setForm({
                      title: "Tạo yêu cầu hộ khách",
                      fields: [
                        {
                          key: "text",
                          label: "Mô tả yêu cầu",
                          value: "Thêm 2 khăn tắm và giảm giá 20%",
                        },
                      ],
                      save: (v) =>
                        commit((d) => {
                          D.sendRequest(d, role, r.id, v.text);
                        }, "Đã chuyển tới điều phối Agent"),
                    })
                  }
                >
                  <MessageSquare size={18} /> Tạo yêu cầu hộ khách
                </Button>
                <PrintButton
                  onClick={() =>
                    print(
                      "PHIẾU NHẬN PHÒNG",
                      [],
                      `${stay.name} · Phòng ${r.code} · ${D.dt(stay.start)} · ${D.modeNames[stay.mode]}`,
                    )
                  }
                />
                <Button disabled={!desk} onClick={checkOut}>
                  <LogOut size={18} /> Thanh toán & Trả phòng
                </Button>
              </>
            )}
            {!stay && ["dirty", "maintenance"].includes(r.status) && (
              <Button
                onClick={() =>
                  commit((d) => {
                    const room = d.rooms.find((x) => x.id === r.id)!;
                    room.status = "available";
                    for (const w of d.works.filter(
                      (w) => w.roomId === r.id && !w.completedAt,
                    ))
                      w.completedAt = Date.now();
                    D.audit(
                      d,
                      role,
                      `Hoàn tất ${r.status === "dirty" ? "dọn" : "bảo trì"} phòng ${r.code}`,
                    );
                    D.refreshRooms(d);
                  }, "Phòng đã sẵn sàng")
                }
              >
                Xác nhận đã {r.status === "dirty" ? "dọn sạch" : "bảo trì"}
              </Button>
            )}
          </div>
        </Modal>
      )}
      {r && action === "checkin" && (
        <Checkin
          p={p}
          room={r}
          onClose={() => {
            setAction("");
            setSelected("");
          }}
        />
      )}
      {form && (
        <EditForm
          title={form.title}
          fields={form.fields}
          onSave={form.save}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
