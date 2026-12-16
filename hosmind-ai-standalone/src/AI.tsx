import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Bot,
  Send,
  ShieldCheck,
  ChevronDown,
  Play,
  Download,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import * as D from "./domain";
import {
  Badge,
  Banner,
  Button,
  Empty,
  Field,
  Panel,
  Table,
  Timer,
  download,
  type ViewProps,
} from "./ui";
export function Portal({ s, role, commit }: ViewProps) {
  const [room, setRoom] = useState(
      s.rooms.find((r) => r.status === "occupied")?.id || s.rooms[0]?.id || "",
    ),
    [text, setText] = useState(""),
    [lang, setLang] = useState("vi"),
    [sent, setSent] = useState(0);
  return (
    <div className="portal-layout">
      <div className="portal-explain">
        <span className="eyebrow">GUEST EXPERIENCE</span>
        <h2>
          Mỗi yêu cầu.
          <br />
          Đúng người, đúng lúc.
        </h2>
        <p>
          Khách chọn phòng, bấm tiện ích hoặc gửi yêu cầu tự do. Các việc được
          tách, tra SOP và chuyển đến người đang trực.
        </p>
        <Banner>
          Chế độ mô phỏng cổng khách trên cùng trình duyệt. QR mở website công
          khai; chưa đồng bộ yêu cầu giữa các thiết bị.
        </Banner>
        <QRCodeSVG value={`${location.origin}/?guest=1`} size={132} />
        <p className="muted small">
          Quét để mở giao diện · dữ liệu lưu riêng trên thiết bị quét
        </p>
        <div className="flow-pills">
          <Badge tone="green">01 · Hiểu yêu cầu</Badge>
          <Badge tone="green">02 · Phân công</Badge>
          <Badge tone="green">03 · Giám sát</Badge>
        </div>
      </div>
      <div className="phone">
        <div className="phone-notch" />
        <div className="phone-header">
          <b>
            HOSMIND <span>STAY</span>
          </b>
          <button
            className="lang"
            onClick={() => setLang(lang === "vi" ? "en" : "vi")}
          >
            {lang === "vi" ? "EN" : "VI"}
          </button>
        </div>
        <div className="phone-content">
          <span className="eyebrow">
            {lang === "vi" ? "CHÀO MỪNG QUÝ KHÁCH" : "WELCOME TO YOUR STAY"}
          </span>
          <h2>
            {lang === "vi" ? "Chúng tôi có thể giúp gì?" : "How can we help?"}
          </h2>
          <Field label={lang === "vi" ? "Phòng của bạn" : "Your room"}>
            <select value={room} onChange={(e) => setRoom(e.target.value)}>
              {s.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code}
                </option>
              ))}
            </select>
          </Field>
          <div className="guest-quick">
            {[
              ["🧺", "Thêm khăn tắm", "Extra towels"],
              ["💧", "Thêm nước suối", "Drinking water"],
              ["🧹", "Dọn phòng", "Room cleaning"],
              ["🛠", "Máy lạnh bị hỏng", "Aircon broken"],
            ].map(([icon, vi, en]) => (
              <button key={vi} onClick={() => setText(lang === "vi" ? vi : en)}>
                <span>{icon}</span>
                {lang === "vi" ? vi : en}
              </button>
            ))}
          </div>
          <Field label={lang === "vi" ? "Yêu cầu của bạn" : "Your request"}>
            <textarea
              aria-label="Yêu cầu của khách"
              rows={4}
              maxLength={2000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                lang === "vi"
                  ? "Ví dụ: Thêm 2 khăn tắm và giảm giá 20%"
                  : "Two towels and a refund please"
              }
            />
          </Field>
          <Button
            onClick={() => {
              if (
                commit((d) => {
                  setSent(D.sendRequest(d, role, room, text));
                }, "Đã gửi yêu cầu tới bảng điều phối.")
              )
                setText("");
            }}
          >
            <Send size={17} />
            {lang === "vi" ? "Gửi yêu cầu" : "Send request"}
          </Button>
          {sent > 0 && (
            <div role="status" className="guest-success">
              <CheckCircle2 size={18} />
              {lang === "vi"
                ? `Đã tiếp nhận ${sent} công việc. Vui lòng đợi nhân viên xác nhận.`
                : `Received ${sent} tasks. Staff will confirm.`}
            </div>
          )}
          <p className="small muted">
            {lang === "vi"
              ? "Khẩn cấp? Liên hệ trực tiếp lễ tân ngay."
              : "Emergency? Contact reception immediately."}
          </p>
        </div>
        <div className="phone-bottom" />
      </div>
    </div>
  );
}
export function Agents({ s, role, commit, now }: ViewProps) {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const tasks = s.tasks.filter(
    (t) =>
      filter === "all" ||
      (filter === "approval"
        ? t.status === "approval"
        : filter === "overdue"
          ? t.due < now && !["done", "rejected"].includes(t.status)
          : t.status === filter),
  );
  const sensitive = s.tasks.filter((t) => t.status === "approval");
  return (
    <>
      <div className="agent-flow">
        {[
          ["01", "Tiếp nhận & hiểu", "Tách việc · lọc khẩn cấp"],
          ["02", "Lập kế hoạch", "Tra SOP · đề xuất ca trực"],
          ["03", "Giám sát & xác nhận", "SLA · chuyển cấp quản lý"],
        ].map(([n, title, desc]) => (
          <div className="agent-node" key={n}>
            <span>{n}</span>
            <div>
              <b>{title}</b>
              <small>{desc}</small>
            </div>
            <Bot size={22} />
          </div>
        ))}
      </div>
      <Banner>
        <ShieldCheck size={19} /> Bộ điều phối quy tắc cục bộ (fallback), không
        gọi LLM. Nhật ký hiển thị các bước và hành động thực tế; không phải suy
        nghĩ nội bộ của mô hình. Không có công cụ sửa giá, hóa đơn, thu/chi.
      </Banner>
      {s.tasks.some(
        (t) => t.emergency && !["done", "rejected"].includes(t.status),
      ) && (
        <Banner tone="danger">
          <AlertTriangle /> CẢNH BÁO KHẨN CẤP — nhân viên cần liên hệ trực tiếp
          phòng, ưu tiên xử lý ngay.
        </Banner>
      )}
      {sensitive.length > 0 && (
        <Panel title={`Khung Quản lý · ${sensitive.length} yêu cầu Cấp 3`}>
          <p className="muted">
            Duyệt cho phép nhân viên xem xét; không tự động hoàn tiền hoặc giảm
            giá.
          </p>
          {sensitive.map((t) => (
            <div className="approval-row" key={t.id}>
              <div>
                <Badge tone="red">Cấp 3</Badge>{" "}
                <b>Phòng {s.rooms.find((r) => r.id === t.roomId)?.code}</b>
                <p>{t.text}</p>
              </div>
              <div className="button-row">
                <Button
                  disabled={role !== "manager"}
                  kind="ghost"
                  onClick={() =>
                    commit(
                      (d) => D.taskAction(d, role, t.id, "reject"),
                      "Đã từ chối",
                    )
                  }
                >
                  Từ chối
                </Button>
                <Button
                  disabled={role !== "manager"}
                  onClick={() =>
                    commit(
                      (d) => D.taskAction(d, role, t.id, "approve"),
                      "Quản lý đã phê duyệt xem xét",
                    )
                  }
                >
                  Quản lý phê duyệt
                </Button>
              </div>
            </div>
          ))}
        </Panel>
      )}
      <div className="tabs standalone-tabs">
        {[
          ["all", "Tất cả"],
          ["approval", "Chờ duyệt"],
          ["proposed", "Chờ giao"],
          ["assigned", "Đang làm"],
          ["overdue", "Quá hạn"],
          ["done", "Hoàn thành"],
        ].map(([v, n]) => (
          <button
            key={v}
            className={filter === v ? "active" : ""}
            onClick={() => setFilter(v)}
          >
            {n}
          </button>
        ))}
      </div>
      {!tasks.length ? (
        <Empty text="Chưa có việc trong nhóm này. Gửi một yêu cầu từ Cổng khách QR." />
      ) : (
        <div className="tasks">
          {tasks.map((t) => (
            <article
              className={`task-card ${t.due < now && !["done", "rejected"].includes(t.status) ? "overdue" : ""}`}
              key={t.id}
            >
              <div className="task-top">
                <Badge tone={t.risk === 3 ? "red" : "green"}>
                  Cấp {t.risk} · {D.policies[t.category]?.label}
                </Badge>
                <b>Phòng {s.rooms.find((r) => r.id === t.roomId)?.code}</b>
                <Badge>
                  {
                    {
                      approval: "Chờ Quản lý",
                      proposed: "Chờ giao việc",
                      assigned: "Đang xử lý",
                      done: "Hoàn thành",
                      rejected: "Từ chối",
                    }[t.status]
                  }
                </Badge>
              </div>
              <h3>{t.text}</h3>
              <div className="task-meta">
                <span>
                  {s.staff.find((p) => p.id === t.assignee)?.name ||
                    "Chưa có người trong ca"}
                </span>
                {t.doneAt ? (
                  <span>
                    Hoàn thành trong {Math.round((t.doneAt - t.created) / 1000)}{" "}
                    giây
                  </span>
                ) : (
                  <Timer due={t.due} now={now} />
                )}
              </div>
              {t.escalatedAt && (
                <p className="text-red">
                  Agent 3 đã chuyển cảnh báo đến Quản lý lúc{" "}
                  {D.dt(t.escalatedAt)}
                </p>
              )}
              <div className="button-row">
                <Button
                  kind="ghost"
                  onClick={() => setOpen(open === t.id ? null : t.id)}
                >
                  Nhật ký 3 Agent <ChevronDown size={14} />
                </Button>
                {t.status === "proposed" && (
                  <Button
                    disabled={role === "staff" || !t.assignee}
                    onClick={() =>
                      commit(
                        (d) => D.taskAction(d, role, t.id, "assign"),
                        "Đã giao việc",
                      )
                    }
                  >
                    Xác nhận giao việc
                  </Button>
                )}
                {t.status === "assigned" && (
                  <Button
                    disabled={
                      role === "staff" &&
                      !["housekeeping", "engineering"].includes(t.department)
                    }
                    onClick={() =>
                      commit(
                        (d) => D.taskAction(d, role, t.id, "done"),
                        "Đã hoàn thành công việc",
                      )
                    }
                  >
                    Hoàn thành
                  </Button>
                )}
              </div>
              {open === t.id && (
                <ol className="agent-log">
                  {t.logs.map((l, i) => (
                    <li key={i}>
                      <span>{i + 1}</span>
                      {l}
                    </li>
                  ))}
                </ol>
              )}
            </article>
          ))}
        </div>
      )}
      <Panel title="Ca trực & năng lực hiện tại">
        <Table heads={["Nhân viên", "Bộ phận", "Ca", "Đang trực"]}>
          {s.staff.map((x) => (
            <tr key={x.id}>
              <td>{x.name}</td>
              <td>{x.department}</td>
              <td>
                {x.start}h – {x.end}h
              </td>
              <td>
                <Badge tone={D.onShift(x) ? "green" : "neutral"}>
                  {D.onShift(x) ? "Trong ca" : "Ngoài ca"}
                </Badge>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
export function Benchmark(p: ViewProps) {
  const { s, role, commit } = p;
  const results = s.benchmarks;
  const [busy, setBusy] = useState(false);
  const checkins = s.stays.filter((x) => x.id !== "sample-stay");
  const fields = checkins.reduce((a, x) => a + x.totalFields, 0),
    edits = checkins.reduce((a, x) => a + x.editedFields, 0);
  const completed = s.tasks.filter((t) => t.doneAt);
  function run(kind: "MRZ" | "Agent") {
    setBusy(true);
    setTimeout(() => {
      commit((d) => {
        D.desk(role);
        d.benchmarks.unshift(D.runBenchmark(kind));
        D.audit(d, role, `Chạy benchmark ${kind} giả lập`);
      }, "Đã chạy benchmark giả lập");
      setBusy(false);
    }, 40);
  }
  return (
    <>
      <Banner tone="warning">
        Benchmark sử dụng 50 biến thể dòng MRZ và 200 lượt câu mẫu lặp từ 10
        tình huống. Đây là kiểm thử logic giả lập; chưa đo OCR trên ảnh thật
        hoặc chất lượng LLM. [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]
      </Banner>
      <div className="button-row">
        <Button disabled={busy || role === "staff"} onClick={() => run("MRZ")}>
          <Play size={16} /> Chạy 50 MRZ mẫu
        </Button>
        <Button
          disabled={busy || role === "staff"}
          onClick={() => run("Agent")}
        >
          <Bot size={16} /> Chạy 200 câu mẫu
        </Button>
        <Button
          kind="ghost"
          disabled={role === "staff"}
          onClick={() =>
            download(
              "benchmark-chi-tiet.csv",
              D.csv([
                [
                  "data_origin",
                  "kind",
                  "run_id",
                  "input",
                  "expected",
                  "actual",
                  "correct",
                  "latency_ms",
                ],
                ...results.flatMap((b) =>
                  b.details.map((d) => [
                    "synthetic",
                    b.kind,
                    b.id,
                    d.input,
                    d.expected,
                    d.actual,
                    d.correct,
                    d.ms.toFixed(3),
                  ]),
                ),
              ]),
            )
          }
        >
          <Download size={16} /> Xuất báo cáo CSV
        </Button>
      </div>
      <div className="two-col">
        {(["MRZ", "Agent"] as const).map((kind) => {
          const r = results.find((b) => b.kind === kind);
          return (
            <Panel
              key={kind}
              title={
                kind === "MRZ"
                  ? "Kiểm tra MRZ / checksum"
                  : "Phân loại Agent / fallback"
              }
            >
              {r ? (
                <>
                  <div className="benchmark-score">
                    {((100 * r.correct) / r.total).toFixed(1)}
                    <small>% đúng theo bộ mẫu</small>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${(100 * r.correct) / r.total}%` }} />
                  </div>
                  <p>
                    {r.correct} đúng · {r.total - r.correct} sai ·{" "}
                    {(r.ms / r.total).toFixed(3)} ms / lượt
                  </p>
                  <p className="muted small">
                    {D.dt(r.at)} · Đo xử lý trong trình duyệt
                  </p>
                </>
              ) : (
                <Empty text="Bấm chạy để có số đo; không điền sẵn kết quả." />
              )}
            </Panel>
          );
        })}
      </div>
      <Panel
        title="Nhật ký sử dụng tại trình duyệt này"
        action={
          <Button
            disabled={role === "staff"}
            kind="ghost"
            onClick={() =>
              download(
                "so-lieu-su-dung-cuc-bo.csv",
                D.csv([
                  [
                    "type",
                    "data_origin",
                    "id",
                    "duration_ms",
                    "edited_fields",
                    "total_fields",
                    "category",
                    "risk",
                    "sla_ms",
                    "completed_ms",
                    "status",
                  ],
                  ...checkins.map((x) => [
                    "checkin",
                    x.origin,
                    x.id,
                    x.scanMs,
                    x.editedFields,
                    x.totalFields,
                    "",
                    "",
                    "",
                    "",
                    "confirmed",
                  ]),
                  ...s.tasks.map((t) => [
                    "request",
                    "local_user_input",
                    t.id,
                    t.agentMs,
                    "",
                    "",
                    t.category,
                    t.risk,
                    t.due - t.created,
                    t.doneAt ? t.doneAt - t.created : "",
                    t.status,
                  ]),
                ]),
              )
            }
          >
            Xuất số liệu sử dụng (CSV)
          </Button>
        }
      >
        <div className="metrics-row">
          <div>
            <strong>{checkins.length}</strong>
            <span>Lượt nhận phòng đã xác nhận</span>
          </div>
          <div>
            <strong>
              {checkins.length
                ? (
                    checkins.reduce((a, x) => a + x.scanMs, 0) /
                    checkins.length /
                    1000
                  ).toFixed(1) + "s"
                : "—"}
            </strong>
            <span>Từ mở form đến xác nhận</span>
          </div>
          <div>
            <strong>
              {fields ? ((100 * edits) / fields).toFixed(1) + "%" : "—"}
            </strong>
            <span>Trường thay đổi sau trích xuất</span>
          </div>
          <div>
            <strong>{completed.length}</strong>
            <span>Việc đã hoàn thành SLA</span>
          </div>
        </div>
        <p className="muted small">
          Tách nguồn sample / entered trong CSV. Số liệu nhập tại trình duyệt
          không tự xác nhận là thử nghiệm thực địa. Sai số OCR ảnh thật cần bộ
          ảnh và nhãn đối chiếu riêng.
        </p>
      </Panel>
      <Panel title="Lịch sử đo">
        <Table
          heads={["Thời gian", "Bộ đo", "Đúng / tổng", "Trung bình", "Nguồn"]}
        >
          {results.map((b) => (
            <tr key={b.id}>
              <td>{D.dt(b.at)}</td>
              <td>{b.kind}</td>
              <td>
                {b.correct} / {b.total}
              </td>
              <td>{(b.ms / b.total).toFixed(3)} ms</td>
              <td>
                <Badge>Giả lập</Badge>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
