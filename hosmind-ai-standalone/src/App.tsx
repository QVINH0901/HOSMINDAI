import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  BedDouble,
  Building2,
  SlidersHorizontal,
  Package,
  Wallet,
  ChartColumn,
  Users,
  ContactRound,
  Bot,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  ChevronDown,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ShieldCheck,
  LayoutGrid,
  Download,
  Printer,
  X,
} from "lucide-react";
import * as D from "./domain";
import Rooms from "./Rooms";
import Admin from "./Admin";
import { Agents, Benchmark, Portal } from "./AI";
import { Banner, Button, download, type ViewProps } from "./ui";
interface Group {
  title: string;
  icon: ComponentType<{ size?: number }>;
  pages: [string, string][];
}
const groups: Group[] = [
  {
    title: "Sơ đồ Khách sạn",
    icon: BedDouble,
    pages: [["rooms", "Sơ đồ phòng"]],
  },
  {
    title: "Khách sạn",
    icon: Building2,
    pages: [
      ["hotel", "Thông tin cơ sở"],
      ["floors", "Lầu / Tầng & Phòng"],
      ["audit", "Nhật ký sử dụng"],
    ],
  },
  {
    title: "Loại phòng & Bảng giá",
    icon: SlidersHorizontal,
    pages: [
      ["types", "Loại phòng"],
      ["rates", "Bảng giá linh hoạt"],
      ["settings", "Cài đặt & Mẫu in"],
    ],
  },
  {
    title: "Dịch vụ & Kho",
    icon: Package,
    pages: [
      ["services", "Dịch vụ / Minibar"],
      ["stock", "Nhập kho"],
      ["sold", "Dịch vụ đã bán"],
    ],
  },
  {
    title: "Công nợ & Thu/Chi",
    icon: Wallet,
    pages: [
      ["income", "Phiếu thu"],
      ["expense", "Phiếu chi"],
      ["debts", "Công nợ & Hóa đơn nợ"],
    ],
  },
  {
    title: "Doanh thu & Thống kê",
    icon: ChartColumn,
    pages: [
      ["revenue", "Tổng quan doanh thu"],
      ["invoices", "Doanh thu hóa đơn"],
      ["accounts", "Kiểm tra tài khoản"],
      ["work", "Dọn phòng & Bảo trì"],
    ],
  },
  {
    title: "Khách hàng",
    icon: Users,
    pages: [
      ["guests", "Khách đang ở"],
      ["bookings", "Đặt phòng & Import CSV"],
      ["daily", "Khách theo ngày"],
      ["lost", "Đồ để quên"],
      ["customers", "Danh bạ lưu trú"],
    ],
  },
  {
    title: "Nhân viên & Ca trực",
    icon: ContactRound,
    pages: [
      ["staff", "Nhân viên"],
      ["roles", "Nhóm phân quyền"],
      ["handover", "Lịch sử giao ca"],
      ["cash-handover", "Lịch sử giao tiền"],
    ],
  },
  {
    title: "AI & Cổng khách",
    icon: Bot,
    pages: [
      ["agents", "Điều phối AI & SLA"],
      ["portal", "Cổng khách QR"],
      ["benchmark", "Benchmark Dashboard"],
      ["help", "Hỗ trợ / Hướng dẫn"],
    ],
  },
];
const staffPages = ["rooms", "work", "agents", "portal", "help", "roles"];
function loadInitial() {
  try {
    const raw = localStorage.getItem(D.KEY);
    if (raw) return { s: D.validateState(JSON.parse(raw)), error: "" };
    const state = D.seed();
    localStorage.setItem(D.KEY, JSON.stringify(state));
    return { s: state, error: "" };
  } catch (e) {
    return {
      s: D.seed(),
      error:
        "Không đọc / ghi được dữ liệu. Dữ liệu cũ được giữ nguyên. Hãy xuất bản sao lưu hoặc kiểm tra quyền bộ nhớ: " +
        (e as Error).message,
    };
  }
}
export default function App() {
  const [initial] = useState(loadInitial);
  const [s, setS] = useState(initial.s);
  const stateRef = useRef(s);
  const [storageError, setStorageError] = useState(initial.error);
  const [page, setPage] = useState(
    new URLSearchParams(location.search).has("guest") ? "portal" : "rooms",
  );
  const [role, setRole] = useState<D.Role>("manager");
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [expanded, setExpanded] = useState("Sơ đồ Khách sạn");
  const [now, setNow] = useState(Date.now()),
    [toast, setToast] = useState("");
  const [printData, setPrintData] = useState<{
    title: string;
    lines: D.BillLine[];
    meta: string;
    total?: number;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  function commit(fn: (state: D.State) => void, message?: string) {
    try {
      D.need(
        !storageError,
        "Bộ nhớ chưa sẵn sàng. Hãy xử lý lỗi lưu trữ trước khi thao tác.",
      );
      const raw = localStorage.getItem(D.KEY);
      if (raw) {
        const remote = D.validateState(JSON.parse(raw));
        if (remote.revision !== stateRef.current.revision) {
          stateRef.current = remote;
          setS(remote);
          throw Error(
            "Dữ liệu vừa thay đổi ở tab khác. Đã cập nhật, vui lòng thử lại.",
          );
        }
      }
      const next = D.clone(stateRef.current);
      fn(next);
      D.validateState(next);
      next.revision++;
      next.updatedAt = Date.now();
      localStorage.setItem(D.KEY, JSON.stringify(next));
      stateRef.current = next;
      setS(next);
      if (message) setToast(message);
      return true;
    } catch (e) {
      setToast((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      const next = D.clone(stateRef.current);
      if (D.monitor(next)) {
        try {
          const current = JSON.parse(localStorage.getItem(D.KEY) || "null");
          if (current?.revision !== next.revision) return;
          next.revision++;
          next.updatedAt = Date.now();
          localStorage.setItem(D.KEY, JSON.stringify(next));
          stateRef.current = next;
          setS(next);
        } catch {
          setStorageError("Không thể lưu cảnh báo SLA. Hãy xuất sao lưu.");
        }
      }
    }, 1000);
    const sync = (e: StorageEvent) => {
      if (e.key === D.KEY && e.newValue)
        try {
          const next = D.validateState(JSON.parse(e.newValue));
          stateRef.current = next;
          setS(next);
        } catch {
          setStorageError(
            "Dữ liệu ở tab khác không hợp lệ; chưa ghi đè dữ liệu hiện tại.",
          );
        }
    };
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 6500);
    return () => clearTimeout(timer);
  }, [toast]);
  function navigate(next: string) {
    setPage(next);
    setMobile(false);
  }
  function switchRole(next: D.Role) {
    setRole(next);
    if (next === "staff" && !staffPages.includes(page)) setPage("rooms");
  }
  const print = (
    title: string,
    lines: D.BillLine[],
    meta: string,
    total?: number,
  ) => {
    setPrintData({ title, lines, meta, total });
  };
  const backup = () => {
    if (role !== "manager") {
      setToast("Cần quyền Quản lý.");
      return;
    }
    download(
      `hosmind-sao-luu-${D.day()}.json`,
      JSON.stringify(stateRef.current, null, 2),
      "application/json",
    );
  };
  function restore() {
    if (role !== "manager") return;
    if (
      confirm(
        "Khôi phục dữ liệu mẫu? Bản sao lưu hiện tại sẽ được tải xuống trước khi thay thế.",
      )
    ) {
      backup();
      try {
        const next = D.seed();
        next.revision = stateRef.current.revision + 1;
        D.audit(next, role, "Khôi phục dữ liệu mẫu");
        localStorage.setItem(D.KEY, JSON.stringify(next));
        stateRef.current = next;
        setS(next);
        setStorageError("");
        setPage("rooms");
        setToast("Đã khôi phục dữ liệu mẫu");
      } catch {
        setStorageError(
          "Không ghi được dữ liệu mẫu. Kiểm tra dung lượng / quyền lưu trữ.",
        );
      }
    }
  }
  const p: ViewProps = { s, role, commit, now, print };
  const currentGroup = groups.find((g) => g.pages.some(([id]) => id === page))!;
  const title = currentGroup.pages.find(([id]) => id === page)![1];
  const overdue = s.tasks.filter(
    (t) => t.due < now && !["done", "rejected"].includes(t.status),
  ).length;
  const restricted = role === "staff" && !staffPages.includes(page);
  return (
    <div
      className={`app ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}
    >
      <div className="mobile-scrim" onClick={() => setMobile(false)} />
      <aside className="sidebar">
        <div className="brand">
          <img src="/icon.svg" width="38" height="38" alt="HOSMIND" />
          <div>
            <b>
              HOSMIND <span>AI</span>
            </b>
            <small>HOTEL OPERATING SPACE</small>
          </div>
        </div>
        <div className="property-chip">
          <div className="property-avatar">H</div>
          <div>
            <strong>{s.hotel.name}</strong>
            <small>{s.rooms.length} phòng · Bản độc lập</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">KHÔNG GIAN LÀM VIỆC</div>
        <nav aria-label="Điều hướng chính">
          {groups.map((g) => {
            const Icon = g.icon;
            const active = g === currentGroup;
            const isOpen = expanded === g.title;
            return (
              <div
                className={`nav-group ${active ? "active" : ""}`}
                key={g.title}
              >
                <button
                  className="nav-group-title"
                  title={g.title}
                  onClick={() => {
                    if (g.pages.length === 1) {
                      navigate(g.pages[0][0]);
                      setExpanded(g.title);
                    } else {
                      setExpanded(isOpen ? "" : g.title);
                      if (collapsed) setCollapsed(false);
                    }
                  }}
                >
                  <Icon size={20} />
                  <span>{g.title}</span>
                  {g.pages.length > 1 && (
                    <ChevronDown size={14} className={isOpen ? "rotate" : ""} />
                  )}
                </button>
                {g.pages.length > 1 && isOpen && !collapsed && (
                  <div className="subnav">
                    {g.pages.map(([id, label]) => (
                      <button
                        key={id}
                        disabled={role === "staff" && !staffPages.includes(id)}
                        className={id === page ? "active" : ""}
                        onClick={() => navigate(id)}
                      >
                        {label}
                        {id === "agents" && overdue > 0 && <b>{overdue}</b>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="local-dot" />
          <span>Lưu cục bộ · Không cần máy chủ</span>
          <ShieldCheck size={15} />
        </div>
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Thu gọn Sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen size={18} />
          ) : (
            <>
              <PanelLeftClose size={18} />
              <span>Thu gọn thanh điều hướng</span>
            </>
          )}
        </button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Mở menu"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            <span>{s.hotel.name}</span>
            <i>/</i>
            <b>{currentGroup.title}</b>
          </div>
          <div className="topbar-right">
            <span className="saved-status">
              <i />
              Đã lưu trên máy
            </span>
            <label className="role-switch">
              <Users size={16} />
              <select
                aria-label="Chuyển vai trò"
                value={role}
                onChange={(e) => switchRole(e.target.value as D.Role)}
              >
                {Object.entries(D.roles).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="notification"
              aria-label="Xem cảnh báo SLA"
              onClick={() => {
                navigate("agents");
                setExpanded("AI & Cổng khách");
              }}
            >
              <Bell size={19} />
              {overdue > 0 && <b>{overdue}</b>}
            </button>
            <div className="user-avatar">
              {role === "manager" ? "QL" : role === "reception" ? "LT" : "NV"}
            </div>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                HOSMIND / {currentGroup.title.toLocaleUpperCase("vi-VN")}
              </span>
              <h1>{page === "rooms" ? "Sơ đồ khách sạn" : title}</h1>
              <p>
                {page === "rooms"
                  ? "Một góc nhìn rõ ràng. Một ca làm việc nhẹ nhàng."
                  : "Vận hành có kiểm soát · Dữ liệu lưu tại trình duyệt này"}
              </p>
            </div>
            <div className="heading-actions">
              {page === "rooms" ? (
                <Button
                  disabled={role === "staff"}
                  onClick={() => {
                    navigate("bookings");
                    setExpanded("Khách hàng");
                  }}
                >
                  <PlusLabel /> Tạo đặt phòng <ArrowUpRight size={17} />
                </Button>
              ) : (
                <span className="date-label">
                  {new Intl.DateTimeFormat("vi-VN", {
                    weekday: "long",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }).format(now)}
                </span>
              )}
            </div>
          </div>
          {storageError && (
            <Banner tone="danger">
              {storageError}
              <Button
                kind="ghost"
                onClick={() => {
                  try {
                    const raw = localStorage.getItem(D.KEY);
                    download(
                      "hosmind-du-lieu-can-khoi-phuc.txt",
                      raw || JSON.stringify(s),
                      "text/plain",
                    );
                  } catch {
                    download(
                      "hosmind-sao-luu-khan-cap.json",
                      JSON.stringify(s),
                      "application/json",
                    );
                  }
                }}
              >
                Xuất dữ liệu đang có
              </Button>
              <Button kind="ghost" onClick={restore}>
                Khôi phục mẫu sau sao lưu
              </Button>
            </Banner>
          )}
          {restricted ? (
            <Banner tone="warning">
              Vai trò hiện tại chưa được cấp quyền xem phân hệ này.
            </Banner>
          ) : page === "rooms" ? (
            <Rooms {...p} />
          ) : page === "portal" ? (
            <Portal {...p} />
          ) : page === "agents" ? (
            <Agents {...p} />
          ) : page === "benchmark" ? (
            <Benchmark {...p} />
          ) : (
            <Admin
              {...p}
              page={page}
              restore={restore}
              backup={backup}
              load={() => fileRef.current?.click()}
            />
          )}
          <footer className="main-footer">
            <b>HOSMIND AI</b>
            <span>Nhẹ thao tác. Vững vận hành.</span>
            <small>Standalone v3.0 · Dữ liệu mẫu minh họa</small>
          </footer>
        </main>
      </div>
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={19} />
          {toast}
          <button aria-label="Đóng thông báo" onClick={() => setToast("")}>
            <X size={15} />
          </button>
        </div>
      )}
      <input
        ref={fileRef}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file && role === "manager") {
            try {
              D.need(file.size < 10_000_000, "Sao lưu tối đa 10 MB.");
              const next = D.validateState(JSON.parse(await file.text()));
              if (
                confirm(
                  "Thay toàn bộ dữ liệu bằng bản sao lưu? Dữ liệu hiện tại được tải xuống trước.",
                )
              ) {
                backup();
                next.revision = stateRef.current.revision + 1;
                next.updatedAt = Date.now();
                D.audit(next, role, "Nhập bản sao lưu JSON");
                localStorage.setItem(D.KEY, JSON.stringify(next));
                stateRef.current = next;
                setS(next);
                setStorageError("");
                setToast("Đã nhập bản sao lưu");
              }
            } catch (err) {
              setToast((err as Error).message);
            }
          }
          e.target.value = "";
        }}
      />
      {printData && (
        <div className="print-overlay">
          <article className="print-sheet">
            <div className="print-controls">
              <Button kind="ghost" onClick={() => setPrintData(null)}>
                Đóng
              </Button>
              <Button onClick={() => window.print()}>
                <Printer size={17} /> In phiếu / Lưu PDF
              </Button>
              <Button
                kind="ghost"
                onClick={() =>
                  download(
                    "hoa-don.csv",
                    D.csv([
                      ["Khoản mục", "Số lượng", "Đơn giá", "Thành tiền"],
                      ...printData.lines.map((l) => [
                        l.name,
                        l.quantity,
                        l.price,
                        l.total,
                      ]),
                      ["Tổng", "", "", printData.total ?? ""],
                    ]),
                  )
                }
              >
                <Download size={16} /> Xuất CSV
              </Button>
            </div>
            <div className="print-brand">{s.hotel.name}</div>
            <p>
              {s.hotel.address} · {s.hotel.phone}
            </p>
            <h2>{printData.title}</h2>
            <p>{printData.meta}</p>
            <p>Ngày in: {D.dt(now)}</p>
            <table>
              <thead>
                <tr>
                  <th>Nội dung</th>
                  <th>SL</th>
                  <th>Đơn giá</th>
                  <th>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {printData.lines.map((l, i) => (
                  <tr key={i}>
                    <td>{l.name}</td>
                    <td>{l.quantity}</td>
                    <td>{D.money(l.price)}</td>
                    <td>{D.money(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {printData.total !== undefined && (
              <div className="total-row">
                TỔNG CỘNG <b>{D.money(printData.total)}</b>
              </div>
            )}
            <p>{s.hotel.invoiceNote}</p>
            <div className="signatures">
              <span>
                Người lập phiếu
                <br />
                <small>(Ký, ghi rõ họ tên)</small>
              </span>
              <span>
                Khách hàng / Người nhận
                <br />
                <small>(Ký, ghi rõ họ tên)</small>
              </span>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
function PlusLabel() {
  return <LayoutGrid size={17} />;
}
