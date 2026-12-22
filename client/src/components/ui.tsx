import type { ReactNode } from 'react';

const icons: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></>,
  door: <><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12h.01" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6" /></>,
  bolt: <path d="m13 2-9 12h8l-1 8 9-12h-8z" />,
  receipt: <><path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2zM9 7h6M9 11h6M9 15h3" /></>,
  chart: <><path d="M3 3v18h18M7 16l4-5 3 3 5-7" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  arrow: <path d="m9 18 6-6-6-6" />,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="2.5" /></>,
  edit: <><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" /></>,
  print: <><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6" /></>,
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

export function Stat({
  label,
  value,
  note,
  dark = false,
}: {
  label: string;
  value: string;
  note: string;
  dark?: boolean;
}) {
  return (
    <article className={`stat-card ${dark ? 'dark' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  onAction,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <section className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && onAction && (
        <button className="primary-button" onClick={onAction}>
          <Icon name="plus" size={18} />
          {action}
        </button>
      )}
    </section>
  );
}

export function DataTable<T>({
  columns,
  items,
  renderCells,
  actions,
  empty = 'Không có dữ liệu phù hợp.',
}: {
  columns: string[];
  items: T[];
  renderCells: (item: T) => string[];
  actions?: (item: T) => ReactNode;
  empty?: string;
}) {
  if (!items.length) {
    return (
      <div className="empty">
        <strong>Chưa tìm thấy dữ liệu</strong>
        <span>{empty}</span>
      </div>
    );
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
            {actions && <th>Thao tác</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => {
            const cells = renderCells(item);
            return (
              <tr key={i}>
                {cells.map((cell, j) => (
                  <td key={`${j}-${cell}`}>
                    <span className={j === cells.length - 1 ? 'tag' : ''}>{cell}</span>
                  </td>
                ))}
                {actions && <td className="row-actions">{actions(item)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Panel({
  title,
  children,
  toolbar,
}: {
  title: string;
  children: ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <section className="data-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">DỮ LIỆU HỆ THỐNG</p>
          <h2>{title}</h2>
        </div>
        {toolbar}
      </div>
      {children}
    </section>
  );
}

export function Search({
  value,
  onChange,
  placeholder = 'Tìm trong danh sách...',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="table-search">
      <Icon name="search" size={17} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

export function ModalShell({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-title">
          <div>
            <p className="eyebrow">THAO TÁC NGHIỆP VỤ</p>
            <h2>{title}</h2>
          </div>
          <button onClick={close} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ModalActions({
  close,
  disabled = false,
  submitLabel = 'Lưu thông tin',
}: {
  close: () => void;
  disabled?: boolean;
  submitLabel?: string;
}) {
  return (
    <div className="modal-actions">
      <button type="button" onClick={close}>
        Hủy
      </button>
      <button className="primary-button" type="submit" disabled={disabled}>
        {submitLabel}
      </button>
    </div>
  );
}
