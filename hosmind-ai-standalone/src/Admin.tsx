import { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Printer,
  Download,
  ArrowUpRight,
} from "lucide-react";
import * as D from "./domain";
import {
  Badge,
  Banner,
  Button,
  EditForm,
  Empty,
  Field,
  Panel,
  Table,
  download,
  type ViewProps,
  type InputDef,
} from "./ui";
import { BookingPanel } from "./Rooms";
type Form = {
  title: string;
  fields: InputDef[];
  save: (v: Record<string, string>) => boolean;
};
const opts = <T extends { id: string }>(xs: T[], label: (x: T) => string) =>
  xs.map((x) => ({ value: x.id, label: label(x) }));
const amount = (key: string, label: string, value: number): InputDef => ({
  key,
  label,
  type: "number",
  min: 0,
  value,
});
export default function Admin(
  p: ViewProps & {
    page: string;
    restore: () => void;
    backup: () => void;
    load: () => void;
  },
) {
  const { s, role, commit, page, print } = p;
  const [form, setForm] = useState<Form | null>(null);
  const [date, setDate] = useState("");
  const canManage = role === "manager",
    canDesk = role !== "staff";
  function edit(
    title: string,
    fields: InputDef[],
    fn: (d: D.State, v: Record<string, string>) => void,
  ) {
    setForm({
      title,
      fields,
      save: (v) =>
        commit((d) => {
          fn(d, v);
          D.audit(d, role, title);
        }, "Đã lưu thay đổi"),
    });
  }
  function remove(label: string, fn: (d: D.State) => void) {
    if (
      confirm(
        `Xóa ${label}? Chỉ xóa được khi chưa có dữ liệu liên quan. Có thể phục hồi từ bản sao lưu.`,
      )
    )
      commit((d) => {
        D.manager(role);
        fn(d);
        D.audit(d, role, `Xóa ${label}`);
      }, "Đã xóa");
  }
  const action = (onClick: () => void, label = "Thêm mới", manage = true) => (
    <Button disabled={manage ? !canManage : !canDesk} onClick={onClick}>
      <Plus size={16} />
      {label}
    </Button>
  );
  const tools = (onEdit: () => void, onDelete: () => void) => (
    <div className="button-row">
      <button
        disabled={!canManage}
        className="icon-btn"
        aria-label="Sửa"
        onClick={onEdit}
      >
        <Pencil size={16} />
      </button>
      <button
        disabled={!canManage}
        className="icon-btn danger"
        aria-label="Xóa"
        onClick={onDelete}
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
  function floorEditor(f?: D.Floor) {
    edit(
      f ? "Sửa tầng" : "Thêm tầng",
      [
        { key: "name", label: "Tên tầng", value: f?.name },
        {
          key: "number",
          label: "Số tầng",
          type: "number",
          value: f?.number ?? 1,
          min: 0,
          max: 99,
        },
      ],
      (d, v) => {
        D.manager(role);
        D.need(
          !d.floors.some(
            (x) => x.id !== f?.id && x.number === Number(v.number),
          ),
          "Số tầng đã có.",
        );
        const data = {
          id: f?.id || D.uid(),
          name: v.name,
          number: Number(v.number),
        };
        if (f) d.floors[d.floors.findIndex((x) => x.id === f.id)] = data;
        else d.floors.push(data);
      },
    );
  }
  function roomEditor(r?: D.Room) {
    edit(
      r ? "Sửa phòng" : "Thêm phòng",
      [
        { key: "code", label: "Số phòng", value: r?.code },
        {
          key: "floorId",
          label: "Tầng",
          value: r?.floorId,
          options: opts(s.floors, (x) => x.name),
        },
        {
          key: "typeId",
          label: "Loại phòng",
          value: r?.typeId,
          options: opts(s.types, (x) => x.name),
        },
      ],
      (d, v) => {
        D.manager(role);
        D.need(
          !d.rooms.some((x) => x.id !== r?.id && x.code === v.code),
          "Số phòng đã tồn tại.",
        );
        if (r) {
          D.need(!D.activeStay(d, r.id), "Không sửa phòng đang ở.");
          Object.assign(
            d.rooms.find((x) => x.id === r.id)!,
            v,
          );
        } else
          d.rooms.push({ id: D.uid(), ...v, status: "available" } as D.Room);
      },
    );
  }
  function typeEditor(t?: D.RoomType) {
    edit(
      t ? "Sửa loại phòng & giá" : "Thêm loại phòng",
      [
        { key: "name", label: "Tên loại phòng", value: t?.name },
        {
          key: "capacity",
          label: "Số khách tối đa",
          type: "number",
          min: 1,
          max: 20,
          value: t?.capacity || 2,
        },
        amount("daily", "Giá ngày (VND)", t?.daily || 500000),
        amount("hourly", "Giá gói 2 giờ (VND)", t?.hourly || 100000),
        amount("overnight", "Giá qua đêm (VND)", t?.overnight || 300000),
        amount("overtime", "Phụ thu mỗi giờ", t?.overtime || 50000),
        {
          ...amount("weekend", "Phụ thu cuối tuần (%)", t?.weekend ?? 10),
          max: 100,
        },
      ],
      (d, v) => {
        D.manager(role);
        const data = {
          id: t?.id || D.uid(),
          name: v.name,
          capacity: Number(v.capacity),
          daily: D.positive(Number(v.daily), true),
          hourly: D.positive(Number(v.hourly), true),
          overnight: D.positive(Number(v.overnight), true),
          overtime: D.positive(Number(v.overtime), true),
          weekend: D.positive(Number(v.weekend), true),
        };
        D.need(data.weekend <= 100, "Phụ thu tối đa 100%.");
        if (t) d.types[d.types.findIndex((x) => x.id === t.id)] = data;
        else d.types.push(data);
      },
    );
  }
  function serviceEditor(item?: D.Service) {
    edit(
      item ? "Sửa dịch vụ" : "Thêm dịch vụ",
      [
        { key: "name", label: "Tên dịch vụ", value: item?.name },
        { key: "unit", label: "Đơn vị", value: item?.unit || "cái" },
        amount("price", "Giá bán (VND)", item?.price || 10000),
        {
          key: "tracked",
          label: "Quản lý tồn kho",
          value: item?.tracked === false ? "no" : "yes",
          options: [
            { value: "yes", label: "Có" },
            { value: "no", label: "Không (dịch vụ)" },
          ],
        },
      ],
      (d, v) => {
        D.manager(role);
        const data = {
          id: item?.id || D.uid(),
          name: v.name,
          unit: v.unit,
          price: D.positive(Number(v.price), true),
          stock: item?.stock || 0,
          tracked: v.tracked === "yes",
        };
        if (item)
          d.services[d.services.findIndex((x) => x.id === item.id)] = data;
        else d.services.push(data);
      },
    );
  }
  function staffEditor(person?: D.Staff) {
    edit(
      person ? "Sửa nhân viên" : "Thêm nhân viên",
      [
        { key: "name", label: "Họ tên", value: person?.name },
        {
          key: "role",
          label: "Vai trò",
          value: person?.role || "staff",
          options: Object.entries(D.roles).map(([value, label]) => ({
            value,
            label,
          })),
        },
        {
          key: "department",
          label: "Bộ phận",
          value: person?.department || "housekeeping",
          options: [
            "management",
            "reception",
            "housekeeping",
            "engineering",
          ].map((value) => ({ value, label: value })),
        },
        {
          key: "start",
          label: "Bắt đầu ca (0–23h)",
          type: "number",
          min: 0,
          max: 23,
          value: person?.start ?? 0,
        },
        {
          key: "end",
          label: "Kết thúc ca (0–24h)",
          type: "number",
          min: 0,
          max: 24,
          value: person?.end ?? 24,
        },
        {
          key: "active",
          label: "Trạng thái",
          value: person?.active === false ? "no" : "yes",
          options: [
            { value: "yes", label: "Hoạt động" },
            { value: "no", label: "Tạm ngừng" },
          ],
        },
      ],
      (d, v) => {
        D.manager(role);
        const data: D.Staff = {
          id: person?.id || D.uid(),
          name: v.name,
          role: v.role as D.Role,
          department: v.department,
          start: Number(v.start),
          end: Number(v.end),
          active: v.active === "yes",
        };
        if (person)
          d.staff[d.staff.findIndex((x) => x.id === person.id)] = data;
        else d.staff.push(data);
      },
    );
  }
  let content;
  if (page === "hotel")
    content = (
      <Panel
        title="Thông tin cơ sở"
        action={action(
          () =>
            edit(
              "Cập nhật cơ sở",
              [
                { key: "name", label: "Tên khách sạn", value: s.hotel.name },
                { key: "address", label: "Địa chỉ", value: s.hotel.address },
                { key: "phone", label: "Điện thoại", value: s.hotel.phone },
              ],
              (d, v) => {
                D.manager(role);
                Object.assign(d.hotel, v);
              },
            ),
          "Chỉnh sửa",
        )}
      >
        <div className="hotel-identity">
          <div className="hotel-monogram">H</div>
          <div>
            <h2>{s.hotel.name}</h2>
            <p>{s.hotel.address}</p>
            <p>{s.hotel.phone}</p>
          </div>
        </div>
        <div className="metrics-row">
          <div>
            <strong>{s.floors.length}</strong>
            <span>Tầng</span>
          </div>
          <div>
            <strong>{s.rooms.length}</strong>
            <span>Phòng</span>
          </div>
          <div>
            <strong>{s.types.length}</strong>
            <span>Loại phòng</span>
          </div>
        </div>
      </Panel>
    );
  else if (page === "floors")
    content = (
      <>
        <Panel title="Lầu / Tầng" action={action(() => floorEditor())}>
          <Table heads={["Số", "Tên tầng", "Phòng", ""]}>
            {s.floors.map((f) => (
              <tr key={f.id}>
                <td>{f.number}</td>
                <td>{f.name}</td>
                <td>{s.rooms.filter((r) => r.floorId === f.id).length}</td>
                <td>
                  {tools(
                    () => floorEditor(f),
                    () =>
                      remove(f.name, (d) => {
                        D.need(
                          !d.rooms.some((r) => r.floorId === f.id),
                          "Tầng còn phòng.",
                        );
                        d.floors = d.floors.filter((x) => x.id !== f.id);
                      }),
                  )}
                </td>
              </tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Danh mục phòng" action={action(() => roomEditor())}>
          <Table heads={["Phòng", "Tầng", "Loại phòng", "Trạng thái", ""]}>
            {s.rooms.map((r) => (
              <tr key={r.id}>
                <td>
                  <b>{r.code}</b>
                </td>
                <td>{s.floors.find((f) => f.id === r.floorId)?.name}</td>
                <td>{s.types.find((t) => t.id === r.typeId)?.name}</td>
                <td>
                  <Badge>{D.statuses[r.status]}</Badge>
                </td>
                <td>
                  {tools(
                    () => roomEditor(r),
                    () =>
                      remove(`phòng ${r.code}`, (d) => {
                        D.need(
                          !d.stays.some((x) => x.roomId === r.id) &&
                            !d.bookings.some((x) => x.roomId === r.id) &&
                            !d.tasks.some((x) => x.roomId === r.id) &&
                            !d.works.some((x) => x.roomId === r.id) &&
                            !d.lost.some((x) => x.roomId === r.id),
                          "Phòng đã có giao dịch.",
                        );
                        d.rooms = d.rooms.filter((x) => x.id !== r.id);
                      }),
                  )}
                </td>
              </tr>
            ))}
          </Table>
        </Panel>
      </>
    );
  else if (page === "audit")
    content = (
      <Panel
        title="Nhật ký sử dụng"
        action={
          <Button
            kind="ghost"
            onClick={() =>
              download(
                "nhat-ky.csv",
                D.csv([
                  ["Thời gian", "Vai trò", "Hoạt động"],
                  ...s.audit.map((a) => [D.dt(a.at), a.actor, a.action]),
                ]),
              )
            }
          >
            Xuất nhật ký
          </Button>
        }
      >
        <Table heads={["Thời gian", "Người thực hiện", "Nội dung"]}>
          {s.audit.map((a) => (
            <tr key={a.id}>
              <td>{D.dt(a.at)}</td>
              <td>{a.actor}</td>
              <td>{a.action}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  else if (page === "types" || page === "rates")
    content = (
      <>
        <Banner>
          Giá được chụp tại thời điểm nhận phòng. Sửa bảng giá không thay đổi
          lượt ở đang mở. Gói giờ 2h, qua đêm tới 10h, ngày tới 12h; ân hạn 15
          phút; cuối tuần theo giờ Việt Nam.
        </Banner>
        <Panel
          title="Loại phòng & bảng giá"
          action={action(() => typeEditor())}
        >
          <Table
            heads={[
              "Loại phòng",
              "Sức chứa",
              "2 giờ",
              "Qua đêm",
              "Ngày",
              "Quá giờ / Cuối tuần",
              "",
            ]}
          >
            {s.types.map((t) => (
              <tr key={t.id}>
                <td>
                  <b>{t.name}</b>
                </td>
                <td>{t.capacity} khách</td>
                <td>{D.money(t.hourly)}</td>
                <td>{D.money(t.overnight)}</td>
                <td>{D.money(t.daily)}</td>
                <td>
                  {D.money(t.overtime)} / giờ
                  <small>+{t.weekend}% cuối tuần</small>
                </td>
                <td>
                  {tools(
                    () => typeEditor(t),
                    () =>
                      remove(t.name, (d) => {
                        D.need(
                          !d.rooms.some((r) => r.typeId === t.id),
                          "Loại phòng đang được sử dụng.",
                        );
                        d.types = d.types.filter((x) => x.id !== t.id);
                      }),
                  )}
                </td>
              </tr>
            ))}
          </Table>
        </Panel>
      </>
    );
  else if (page === "settings")
    content = (
      <>
        <Banner tone="warning">
          Đây là ứng dụng độc lập: đổi vai trò để mô phỏng quyền, không phải hệ
          thống xác thực an toàn. Dữ liệu chỉ ở trình duyệt này và không đồng bộ
          nhiều người. Không nhập hộ chiếu thật khi chưa có quy trình bảo vệ dữ
          liệu phù hợp.
        </Banner>
        <Panel title="Dữ liệu & sao lưu">
          <div className="settings-actions">
            <div>
              <b>Xuất bản sao lưu JSON</b>
              <p>Bao gồm dữ liệu nhập; lưu tệp ở nơi an toàn.</p>
            </div>
            <Button disabled={!canManage} onClick={p.backup}>
              <Download size={16} /> Xuất sao lưu
            </Button>
          </div>
          <div className="settings-actions">
            <div>
              <b>Khôi phục từ bản sao lưu</b>
              <p>Kiểm tra cấu trúc trước khi thay dữ liệu hiện tại.</p>
            </div>
            <Button disabled={!canManage} kind="ghost" onClick={p.load}>
              Nhập sao lưu JSON
            </Button>
          </div>
          <div className="settings-actions">
            <div>
              <b>Khôi phục dữ liệu mẫu</b>
              <p>
                Trả về 15 phòng / 3 tầng. Tự tải sao lưu dữ liệu hiện tại trước
                khi khôi phục.
              </p>
            </div>
            <Button disabled={!canManage} kind="danger" onClick={p.restore}>
              Khôi phục dữ liệu mẫu
            </Button>
          </div>
        </Panel>
        <Panel
          title="Mẫu in phiếu nội bộ"
          action={action(
            () =>
              edit(
                "Sửa lời nhắn hóa đơn",
                [
                  {
                    key: "invoiceNote",
                    label: "Lời nhắn cuối phiếu",
                    value: s.hotel.invoiceNote,
                  },
                ],
                (d, v) => {
                  D.manager(role);
                  d.hotel.invoiceNote = v.invoiceNote;
                },
              ),
            "Chỉnh sửa",
          )}
        >
          <p>{s.hotel.invoiceNote}</p>
          <Button
            kind="ghost"
            onClick={() =>
              print(
                "PHIẾU IN MẪU",
                [
                  {
                    name: "Tiền phòng mẫu",
                    quantity: 1,
                    price: 500000,
                    total: 500000,
                  },
                ],
                "KHÁCH MẪU · Phòng 201",
                500000,
              )
            }
          >
            <Printer size={16} /> Xem / in mẫu
          </Button>
        </Panel>
      </>
    );
  else if (page === "services" || page === "stock")
    content = (
      <Panel
        title={
          page === "stock" ? "Nhập kho & tồn kho" : "Danh mục dịch vụ / Minibar"
        }
        action={action(() => serviceEditor())}
      >
        <Table heads={["Dịch vụ", "Đơn vị", "Giá bán", "Tồn kho", "Thao tác"]}>
          {s.services.map((item) => (
            <tr key={item.id}>
              <td>
                <b>{item.name}</b>
              </td>
              <td>{item.unit}</td>
              <td>{D.money(item.price)}</td>
              <td>
                <Badge tone={item.tracked && item.stock < 10 ? "red" : "green"}>
                  {item.tracked ? item.stock : "Không quản lý kho"}
                </Badge>
              </td>
              <td>
                <div className="button-row">
                  {item.tracked && (
                    <Button
                      disabled={!canManage}
                      kind="ghost"
                      onClick={() =>
                        edit(
                          "Nhập kho " + item.name,
                          [
                            {
                              key: "quantity",
                              label: "Số lượng nhập",
                              type: "number",
                              min: 1,
                              value: 10,
                            },
                            { key: "note", label: "Ghi chú nhập kho" },
                          ],
                          (d, v) => {
                            D.manager(role);
                            d.services.find((x) => x.id === item.id)!.stock +=
                              D.positive(Number(v.quantity));
                            D.audit(
                              d,
                              role,
                              `Nhập ${v.quantity} ${item.name}: ${v.note}`,
                            );
                          },
                        )
                      }
                    >
                      Nhập kho
                    </Button>
                  )}
                  {tools(
                    () => serviceEditor(item),
                    () =>
                      remove(item.name, (d) => {
                        D.need(
                          !d.stays.some((x) =>
                            x.sales.some((a) => a.serviceId === item.id),
                          ),
                          "Dịch vụ đã có giao dịch.",
                        );
                        d.services = d.services.filter((x) => x.id !== item.id);
                      }),
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  else if (page === "sold")
    content = (
      <Panel title="Thống kê dịch vụ đã bán">
        <Table heads={["Dịch vụ", "Số lượng", "Doanh số phát sinh"]}>
          {s.services.map((item) => {
            const sales = s.stays
              .flatMap((x) => x.sales)
              .filter((x) => x.serviceId === item.id);
            return (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{sales.reduce((a, x) => a + x.quantity, 0)}</td>
                <td>
                  {D.money(sales.reduce((a, x) => a + x.price * x.quantity, 0))}
                </td>
              </tr>
            );
          })}
        </Table>
        <p className="muted small">
          Bao gồm dịch vụ của khách đang ở. Doanh thu ghi nhận khi lập hóa đơn.
        </p>
      </Panel>
    );
  else if (page === "income" || page === "expense") {
    const kind = page === "income" ? "income" : "expense";
    const rows = s.vouchers.filter((v) => v.kind === kind);
    content = (
      <Panel
        title={kind === "income" ? "Phiếu thu" : "Phiếu chi"}
        action={action(
          () =>
            edit(
              kind === "income" ? "Lập phiếu thu" : "Lập phiếu chi",
              [
                amount("amount", "Số tiền (VND)", 100000),
                {
                  key: "method",
                  label: "Phương thức",
                  value: "cash",
                  options: [
                    { value: "cash", label: "Tiền mặt" },
                    { value: "transfer", label: "Chuyển khoản" },
                  ],
                },
                { key: "note", label: "Diễn giải" },
              ],
              (d, v) => {
                if (kind === "expense") D.manager(role);
                else D.desk(role);
                d.vouchers.unshift({
                  id: D.uid(),
                  kind,
                  amount: D.positive(Number(v.amount)),
                  method: v.method as "cash" | "transfer",
                  note: v.note,
                  at: Date.now(),
                });
              },
            ),
          "Lập phiếu",
          kind === "expense",
        )}
      >
        <Banner>
          Phiếu thu riêng là thu khác. Để giảm công nợ hóa đơn, dùng “Thu công
          nợ” trong danh sách hóa đơn nợ.
        </Banner>
        <Table heads={["Thời gian", "Diễn giải", "Phương thức", "Số tiền", ""]}>
          {rows.map((v) => (
            <tr key={v.id}>
              <td>{D.dt(v.at)}</td>
              <td>{v.note}</td>
              <td>{v.method === "cash" ? "Tiền mặt" : "Chuyển khoản"}</td>
              <td>
                <b>{D.money(v.amount)}</b>
              </td>
              <td>
                <Button
                  kind="ghost"
                  onClick={() =>
                    print(
                      v.kind === "income" ? "PHIẾU THU" : "PHIẾU CHI",
                      [
                        {
                          name: v.note,
                          quantity: 1,
                          price: v.amount,
                          total: v.amount,
                        },
                      ],
                      `Mã ${v.id} · ${D.dt(v.at)} · ${v.method}`,
                      v.amount,
                    )
                  }
                >
                  <Printer size={16} /> In phiếu
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  } else if (page === "debts" || page === "invoices")
    content = (
      <Panel
        title={
          page === "debts"
            ? "Công nợ phải thu / Hóa đơn nợ"
            : "Doanh thu hóa đơn"
        }
      >
        <Table heads={["Hóa đơn", "Khách / phòng", "Tổng", "Còn nợ", ""]}>
          {s.invoices
            .filter((i) => page !== "debts" || D.debt(s, i) > 0)
            .map((i) => (
              <tr key={i.id}>
                <td>
                  {i.id}
                  <small>{D.dt(i.created)}</small>
                </td>
                <td>
                  {i.name}
                  <small>Phòng {i.room}</small>
                </td>
                <td>{D.money(i.total)}</td>
                <td>
                  <Badge tone={D.debt(s, i) > 0 ? "red" : "green"}>
                    {D.money(D.debt(s, i))}
                  </Badge>
                </td>
                <td>
                  <div className="button-row">
                    <Button
                      kind="ghost"
                      onClick={() =>
                        print(
                          `HÓA ĐƠN ${i.id}`,
                          i.lines,
                          `${i.name} · Phòng ${i.room} · ${D.dt(i.created)}`,
                          i.total,
                        )
                      }
                    >
                      <Printer size={16} /> In hóa đơn
                    </Button>
                    {D.debt(s, i) > 0 && (
                      <Button
                        disabled={!canDesk}
                        onClick={() =>
                          edit(
                            "Thu công nợ",
                            [
                              {
                                key: "amount",
                                label: "Số tiền thu",
                                type: "number",
                                min: 1,
                                max: D.debt(s, i),
                                value: D.debt(s, i),
                              },
                              {
                                key: "method",
                                label: "Phương thức",
                                value: "cash",
                                options: [
                                  { value: "cash", label: "Tiền mặt" },
                                  { value: "transfer", label: "Chuyển khoản" },
                                ],
                              },
                            ],
                            (d, v) => {
                              D.desk(role);
                              const n = D.positive(Number(v.amount));
                              D.need(n <= D.debt(d, i), "Số thu vượt công nợ.");
                              d.vouchers.push({
                                id: D.uid(),
                                kind: "income",
                                amount: n,
                                method: v.method as "cash" | "transfer",
                                note: `Thu nợ ${i.id}`,
                                at: Date.now(),
                                invoiceId: i.id,
                              });
                            },
                          )
                        }
                      >
                        Thu công nợ
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
        </Table>
      </Panel>
    );
  else if (page === "revenue" || page === "accounts") {
    const list = s.invoices.filter((i) => !date || D.day(i.created) === date),
      vouchers = s.vouchers.filter((v) => !date || D.day(v.at) === date);
    const room = list.reduce(
        (a, i) =>
          a +
          i.lines
            .filter((l) =>
              l.kind
                ? l.kind === "room"
                : !s.services.some((x) => x.name === l.name),
            )
            .reduce((a, x) => a + x.total, 0),
        0,
      ),
      total = list.reduce((a, x) => a + x.total, 0);
    const dates = Array.from({ length: 7 }, (_, i) =>
      D.day(Date.now() - (6 - i) * 86400000),
    );
    const values = dates.map((d) =>
      s.invoices
        .filter((i) => D.day(i.created) === d)
        .reduce((a, x) => a + x.total, 0),
    );
    const max = Math.max(...values, 1);
    content = (
      <>
        <div className="toolbar">
          <p>Doanh thu theo hóa đơn · dòng tiền theo phiếu thu/chi</p>
          <Field label="Lọc ngày (giờ Việt Nam)">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
        <div className="stats-grid four">
          <div className="metric">
            <span>Doanh thu hóa đơn</span>
            <strong>{D.money(total)}</strong>
          </div>
          <div className="metric">
            <span>Bán phòng / phụ thu</span>
            <strong>{D.money(room)}</strong>
          </div>
          <div className="metric">
            <span>Dịch vụ trên hóa đơn</span>
            <strong>{D.money(total - room)}</strong>
          </div>
          <div className="metric">
            <span>Công nợ còn phải thu</span>
            <strong>
              {D.money(list.reduce((a, i) => a + D.debt(s, i), 0))}
            </strong>
          </div>
        </div>
        <Panel title="Doanh thu 7 ngày gần nhất">
          <div className="chart">
            {dates.map((d, i) => (
              <div key={d} className="chart-column">
                <span>{D.money(values[i])}</span>
                <div
                  style={{
                    height: `${Math.max(2, (values[i] / max) * 170)}px`,
                  }}
                />
                <small>{d.slice(5)}</small>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Đối soát tiền mặt / chuyển khoản">
          <Table heads={["Kênh", "Thu", "Chi", "Thu − Chi"]}>
            {(["cash", "transfer"] as const).map((method) => {
              const rows = vouchers.filter((v) => v.method === method),
                income = rows
                  .filter((v) => v.kind === "income")
                  .reduce((a, x) => a + x.amount, 0),
                expense = rows
                  .filter((v) => v.kind === "expense")
                  .reduce((a, x) => a + x.amount, 0);
              return (
                <tr key={method}>
                  <td>{method === "cash" ? "Tiền mặt" : "Chuyển khoản"}</td>
                  <td>{D.money(income)}</td>
                  <td>{D.money(expense)}</td>
                  <td>
                    <b>{D.money(income - expense)}</b>
                  </td>
                </tr>
              );
            })}
          </Table>
          <Banner>
            Đối soát nội bộ từ các phiếu đã nhập. Không kết nối tài khoản ngân
            hàng, không xác minh giao dịch ngân hàng tự động.
          </Banner>
          <Button
            kind="ghost"
            onClick={() =>
              download(
                "doanh-thu.csv",
                D.csv([
                  ["Hóa đơn", "Ngày", "Phòng", "Tổng", "Còn nợ"],
                  ...list.map((i) => [
                    i.id,
                    D.dt(i.created),
                    i.room,
                    i.total,
                    D.debt(s, i),
                  ]),
                ]),
              )
            }
          >
            <Download size={16} /> Xuất CSV
          </Button>
        </Panel>
      </>
    );
  } else if (page === "work") {
    content = (
      <Panel
        title="Dọn phòng & Bảo trì thiết bị"
        action={action(
          () =>
            edit(
              "Lập lịch công việc",
              [
                {
                  key: "roomId",
                  label: "Phòng",
                  options: opts(s.rooms, (r) => r.code),
                },
                {
                  key: "kind",
                  label: "Loại công việc",
                  value: "maintenance",
                  options: [
                    { value: "maintenance", label: "Bảo trì" },
                    { value: "cleaning", label: "Dọn phòng" },
                  ],
                },
                {
                  key: "assigned",
                  label: "Người phụ trách",
                  options: opts(
                    s.staff.filter((x) => x.role === "staff"),
                    (x) => x.name,
                  ),
                },
                {
                  key: "scheduled",
                  label: "Thời gian",
                  type: "datetime-local",
                },
                { key: "note", label: "Thiết bị / nội dung" },
              ],
              (d, v) => {
                D.desk(role);
                const t = new Date(v.scheduled).getTime();
                D.need(Number.isFinite(t), "Thời gian không hợp lệ.");
                d.works.unshift({
                  id: D.uid(),
                  roomId: v.roomId,
                  kind: v.kind as "cleaning" | "maintenance",
                  assigned: v.assigned,
                  scheduled: t,
                  note: v.note,
                });
                if (v.kind === "maintenance" && !D.activeStay(d, v.roomId))
                  d.rooms.find((r) => r.id === v.roomId)!.status =
                    "maintenance";
              },
            ),
          "Lập lịch",
          false,
        )}
      >
        <div className="metrics-row">
          <div>
            <strong>
              {
                s.works.filter((w) => w.kind === "cleaning" && w.completedAt)
                  .length
              }
            </strong>
            <span>Lượt dọn hoàn tất</span>
          </div>
          <div>
            <strong>
              {
                s.works.filter(
                  (w) => w.kind === "maintenance" && !w.completedAt,
                ).length
              }
            </strong>
            <span>Bảo trì đang chờ</span>
          </div>
        </div>
        <Table
          heads={["Phòng", "Công việc", "Người làm", "Lịch / Kết quả", ""]}
        >
          {s.works.map((w) => (
            <tr key={w.id}>
              <td>{s.rooms.find((r) => r.id === w.roomId)?.code}</td>
              <td>
                {w.kind === "cleaning" ? "Dọn phòng" : "Bảo trì"}
                <small>{w.note}</small>
              </td>
              <td>{s.staff.find((p) => p.id === w.assigned)?.name}</td>
              <td>
                {D.dt(w.scheduled)}
                <small>
                  {w.completedAt ? "Xong " + D.dt(w.completedAt) : "Chờ xử lý"}
                </small>
              </td>
              <td>
                {!w.completedAt && (
                  <Button
                    kind="ghost"
                    onClick={() =>
                      commit((d) => {
                        const work = d.works.find((x) => x.id === w.id)!;
                        work.completedAt = Date.now();
                        if (
                          !D.activeStay(d, w.roomId) &&
                          !d.works.some(
                            (x) => x.roomId === w.roomId && !x.completedAt,
                          )
                        )
                          d.rooms.find((r) => r.id === w.roomId)!.status =
                            "available";
                        D.refreshRooms(d);
                        D.audit(
                          d,
                          role,
                          `Hoàn thành ${w.kind} phòng ${s.rooms.find((r) => r.id === w.roomId)?.code}`,
                        );
                      }, "Đã hoàn tất công việc")
                    }
                  >
                    Hoàn tất
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  } else if (page === "bookings") content = <BookingPanel {...p} />;
  else if (page === "guests" || page === "daily" || page === "customers") {
    const rows = s.stays.filter((x) =>
      page === "guests"
        ? !x.end
        : page === "daily"
          ? D.day(x.start) === D.day()
          : true,
    );
    content = (
      <Panel
        title={
          page === "guests"
            ? "Khách đang ở"
            : page === "daily"
              ? "Khách nhận phòng trong ngày"
              : "Danh bạ lưu trú"
        }
      >
        <Table
          heads={["Tên khách", "Phòng", "Ngày nhận", "Quốc tịch", "Trạng thái"]}
        >
          {rows.map((x) => (
            <tr key={x.id}>
              <td>
                <b>{x.name}</b>
                <small>
                  {x.origin === "sample"
                    ? "Dữ liệu mẫu"
                    : "Nhập trên trình duyệt"}
                </small>
              </td>
              <td>{s.rooms.find((r) => r.id === x.roomId)?.code}</td>
              <td>{D.dt(x.start)}</td>
              <td>{x.nationality}</td>
              <td>
                <Badge tone={x.end ? "neutral" : "green"}>
                  {x.end ? "Đã trả phòng" : "Đang ở"}
                </Badge>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  } else if (page === "lost")
    content = (
      <Panel
        title="Đồ khách để quên"
        action={action(
          () =>
            edit(
              "Ghi nhận đồ để quên",
              [
                {
                  key: "roomId",
                  label: "Phòng",
                  options: opts(s.rooms, (r) => r.code),
                },
                { key: "description", label: "Mô tả" },
                { key: "storage", label: "Nơi bảo quản" },
              ],
              (d, v) => {
                D.desk(role);
                d.lost.unshift({
                  id: D.uid(),
                  roomId: v.roomId,
                  description: v.description,
                  storage: v.storage,
                  found: Date.now(),
                });
              },
            ),
          "Ghi nhận",
          false,
        )}
      >
        <Table
          heads={["Đồ vật", "Phòng / Nơi giữ", "Ngày tìm thấy", "Trả khách"]}
        >
          {s.lost.map((l) => (
            <tr key={l.id}>
              <td>{l.description}</td>
              <td>
                {s.rooms.find((r) => r.id === l.roomId)?.code}
                <small>{l.storage}</small>
              </td>
              <td>{D.dt(l.found)}</td>
              <td>
                {l.returnedAt ? (
                  <Badge tone="green">Đã trả: {l.receiver}</Badge>
                ) : (
                  <Button
                    disabled={!canDesk}
                    kind="ghost"
                    onClick={() =>
                      edit(
                        "Xác nhận trả đồ",
                        [
                          {
                            key: "receiver",
                            label: "Người nhận / thông tin đối chiếu",
                          },
                        ],
                        (d, v) => {
                          D.desk(role);
                          const x = d.lost.find((x) => x.id === l.id)!;
                          x.returnedAt = Date.now();
                          x.receiver = v.receiver;
                        },
                      )
                    }
                  >
                    Trả cho khách
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  else if (page === "staff")
    content = (
      <Panel title="Nhân viên & ca trực" action={action(() => staffEditor())}>
        <Table
          heads={[
            "Nhân viên",
            "Vai trò / Bộ phận",
            "Ca trực",
            "Trạng thái",
            "",
          ]}
        >
          {s.staff.map((x) => (
            <tr key={x.id}>
              <td>{x.name}</td>
              <td>
                {D.roles[x.role]}
                <small>{x.department}</small>
              </td>
              <td>
                {x.start}h – {x.end}h
              </td>
              <td>
                <Badge tone={D.onShift(x) ? "green" : "neutral"}>
                  {D.onShift(x) ? "Trong ca" : "Ngoài ca / tạm ngừng"}
                </Badge>
              </td>
              <td>
                {tools(
                  () => staffEditor(x),
                  () =>
                    remove(x.name, (d) => {
                      D.need(
                        !d.tasks.some((t) => t.assignee === x.id) &&
                          !d.works.some((w) => w.assigned === x.id) &&
                          !d.handovers.some(
                            (h) => h.sender === x.id || h.receiver === x.id,
                          ),
                        "Nhân viên đã có lịch sử. Hãy tạm ngừng thay vì xóa.",
                      );
                      d.staff = d.staff.filter((a) => a.id !== x.id);
                    }),
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  else if (page === "roles")
    content = (
      <>
        <Banner>
          Phân quyền dùng cho demo trên một thiết bị. Người dùng có thể đổi vai
          trò ở thanh trên; không coi đây là rào cản bảo mật hoặc tài khoản đăng
          nhập.
        </Banner>
        <Panel title="Ma trận quyền theo vai trò">
          <Table
            heads={["Nghiệp vụ", "Quản lý", "Lễ tân", "Buồng phòng / Kỹ thuật"]}
          >
            {[
              ["Cấu hình khách sạn / giá / kho / nhân sự", "✓", "—", "—"],
              ["Nhận phòng / dịch vụ / thanh toán", "✓", "✓", "—"],
              ["Lập phiếu chi / sao lưu / khôi phục", "✓", "—", "—"],
              ["Giao việc / nhận booking / phiếu thu", "✓", "✓", "—"],
              ["Duyệt yêu cầu Cấp 3", "✓", "—", "—"],
              ["Hoàn thành dọn phòng / kỹ thuật", "✓", "✓", "✓"],
              ["Gửi yêu cầu QR / xem hướng dẫn", "✓", "✓", "✓"],
            ].map(([n, ...cols]) => (
              <tr key={n}>
                <td>{n}</td>
                {cols.map((c, i) => (
                  <td key={i}>{c}</td>
                ))}
              </tr>
            ))}
          </Table>
        </Panel>
      </>
    );
  else if (page === "handover" || page === "cash-handover") {
    const kind = page === "handover" ? "shift" : "cash";
    content = (
      <Panel
        title={kind === "shift" ? "Lịch sử giao ca" : "Lịch sử giao tiền"}
        action={action(
          () =>
            edit(
              kind === "shift"
                ? "Lập biên bản giao ca"
                : "Lập biên bản giao tiền",
              [
                {
                  key: "sender",
                  label: "Người giao",
                  options: opts(s.staff, (x) => x.name),
                },
                {
                  key: "receiver",
                  label: "Người nhận",
                  options: opts(s.staff, (x) => x.name),
                },
                ...(kind === "cash"
                  ? [amount("amount", "Số tiền bàn giao", 0)]
                  : []),
                { key: "note", label: "Nội dung / tồn đọng" },
              ],
              (d, v) => {
                D.desk(role);
                D.need(
                  v.sender !== v.receiver,
                  "Người giao và nhận phải khác nhau.",
                );
                d.handovers.unshift({
                  id: D.uid(),
                  kind,
                  sender: v.sender,
                  receiver: v.receiver,
                  amount:
                    kind === "cash" ? D.positive(Number(v.amount), true) : 0,
                  note: v.note,
                  at: Date.now(),
                });
              },
            ),
          "Lập biên bản",
          false,
        )}
      >
        <Table
          heads={[
            "Thời gian",
            "Người giao → nhận",
            "Nội dung",
            "Số tiền",
            "Xác nhận",
          ]}
        >
          {s.handovers
            .filter((h) => h.kind === kind)
            .map((h) => (
              <tr key={h.id}>
                <td>{D.dt(h.at)}</td>
                <td>
                  {s.staff.find((x) => x.id === h.sender)?.name}
                  <small>
                    → {s.staff.find((x) => x.id === h.receiver)?.name}
                  </small>
                </td>
                <td>{h.note}</td>
                <td>{kind === "cash" ? D.money(h.amount) : "—"}</td>
                <td>
                  {h.acceptedAt ? (
                    <Badge tone="green">Đã nhận</Badge>
                  ) : (
                    <Button
                      disabled={!canDesk}
                      kind="ghost"
                      onClick={() =>
                        commit((d) => {
                          D.desk(role);
                          d.handovers.find((x) => x.id === h.id)!.acceptedAt =
                            Date.now();
                          D.audit(
                            d,
                            role,
                            `Xác nhận nhận ${kind === "cash" ? "tiền" : "ca"}: ${h.note}`,
                          );
                        }, "Đã xác nhận biên bản")
                      }
                    >
                      Xác nhận nhận
                    </Button>
                  )}
                </td>
              </tr>
            ))}
        </Table>
      </Panel>
    );
  } else
    content = (
      <Panel title="Bắt đầu một ca làm việc trọn vẹn">
        <div className="help-grid">
          {[
            [
              "01",
              "Nhận phòng",
              "Mở Sơ đồ khách sạn → phòng trống → Nhận phòng + MRZ. Chọn mẫu hoặc nhập dòng MRZ; đối chiếu ký tự tô vàng rồi xác nhận.",
            ],
            [
              "02",
              "Phục vụ khách",
              "Thêm minibar từ phòng đang ở. Tồn kho giảm cùng lúc ghi dịch vụ, không trừ kho từ Agent.",
            ],
            [
              "03",
              "Điều phối có kiểm soát",
              "Cổng khách gửi yêu cầu gộp. Xem 3 Agent, lễ tân giao việc và Quản lý phê duyệt Cấp 3.",
            ],
            [
              "04",
              "Kết ca & sao lưu",
              "Thanh toán trả phòng để lập hóa đơn nội bộ; thu công nợ; ghi giao ca, giao tiền. Xuất sao lưu JSON trước khi rời máy.",
            ],
          ].map(([n, t, d]) => (
            <article key={n}>
              <span>{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
        <Banner>
          Trình duyệt không chạy nền khi đóng trang. Bộ đếm SLA kiểm tra lại khi
          mở trang; không gửi SMS/email hoặc thông báo ngoài ứng dụng. 12 giờ là
          mốc nhắc vận hành, không phải xác nhận tuân thủ pháp luật.
        </Banner>
        <p>
          Dữ liệu không đi tới Backend, API AI hoặc máy chủ ngoài. Xóa dữ liệu
          website / dùng ẩn danh sẽ làm mất dữ liệu cục bộ. Không dùng thay hệ
          thống vận hành nhiều người cho đến khi kết nối dịch vụ dữ liệu và xác
          thực.
        </p>
        <Button
          kind="ghost"
          onClick={() =>
            download(
              "huong-dan.txt",
              "HOSMIND AI độc lập\n1. Nhận phòng từ sơ đồ.\n2. Đối chiếu MRZ, xác nhận.\n3. Thêm minibar; kiểm tra kho.\n4. Gửi yêu cầu QR, giao việc, duyệt Cấp 3.\n5. Trả phòng, in hóa đơn nội bộ.\n6. Xuất sao lưu JSON trong Cài đặt.\nDữ liệu chỉ lưu tại trình duyệt này.",
              "text/plain;charset=utf-8",
            )
          }
        >
          Tải hướng dẫn <ArrowUpRight size={16} />
        </Button>
      </Panel>
    );
  return (
    <>
      {content}
      {form && (
        <EditForm
          key={form.title}
          title={form.title}
          fields={form.fields}
          onSave={form.save}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
