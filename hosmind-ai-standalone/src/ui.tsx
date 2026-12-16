import { useState, type ReactNode } from "react";
import { X, ArrowUpRight, Inbox, Printer } from "lucide-react";
import * as D from "./domain";
export type Commit = (fn: (s: D.State) => void, message?: string) => boolean;
export interface ViewProps {
  s: D.State;
  role: D.Role;
  commit: Commit;
  now: number;
  print: (
    title: string,
    lines: D.BillLine[],
    meta: string,
    total?: number,
  ) => void;
}
export function Button({
  children,
  onClick,
  disabled = false,
  kind = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  kind?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`btn ${kind}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Banner({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <div className={`banner ${tone}`}>{children}</div>;
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty({ text = "Chưa có dữ liệu" }: { text?: string }) {
  return (
    <div className="empty">
      <Inbox size={30} />
      <p>{text}</p>
    </div>
  );
}
export function Table({
  heads,
  children,
}: {
  heads: string[];
  children: ReactNode;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
      >
        <div className="modal-title">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Đóng" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export interface InputDef {
  key: string;
  label: string;
  type?: string;
  value?: string | number;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  required?: boolean;
  step?: number;
}
export function EditForm({
  title,
  fields,
  onSave,
  onClose,
}: {
  title: string;
  fields: InputDef[];
  onSave: (data: Record<string, string>) => boolean;
  onClose: () => void;
}) {
  const [values, setValues] = useState(
    Object.fromEntries(fields.map((f) => [f.key, String(f.value ?? "")])),
  );
  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (onSave(values)) onClose();
        }}
      >
        <div className="form-grid">
          {fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.options ? (
                <select
                  required={f.required !== false}
                  value={values[f.key]}
                  onChange={(e) =>
                    setValues({ ...values, [f.key]: e.target.value })
                  }
                >
                  <option value="">Chọn…</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type || "text"}
                  required={f.required !== false}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={values[f.key]}
                  onChange={(e) =>
                    setValues({ ...values, [f.key]: e.target.value })
                  }
                />
              )}
            </Field>
          ))}
        </div>
        <div className="form-actions">
          <Button onClick={onClose} kind="ghost">
            Hủy
          </Button>
          <Button type="submit">
            Lưu thay đổi <ArrowUpRight size={16} />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function download(
  name: string,
  content: string,
  type = "text/csv;charset=utf-8",
) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([content], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Timer({ due, now }: { due: number; now: number }) {
  const delta = due - now;
  const sec = Math.floor(Math.abs(delta) / 1000);
  return (
    <span className={delta < 0 ? "text-red" : "timer"}>
      {delta < 0 ? "Quá hạn " : "Còn "}
      {Math.floor(sec / 3600)
        .toString()
        .padStart(2, "0")}
      :
      {Math.floor((sec % 3600) / 60)
        .toString()
        .padStart(2, "0")}
      :{(sec % 60).toString().padStart(2, "0")}
    </span>
  );
}
export function PrintButton({ onClick }: { onClick: () => void }) {
  return (
    <Button kind="ghost" onClick={onClick}>
      <Printer size={16} /> In phiếu
    </Button>
  );
}
