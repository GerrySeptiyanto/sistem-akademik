import { Inbox } from 'lucide-react';

export function EmptyState({ title = 'Belum ada data', description = '', action = null }) {
  return (
    <div className="state-box">
      <div className="state-icon-box" aria-hidden="true">
        <Inbox size={22} />
      </div>
      <div style={{ fontWeight: 600, color: 'var(--color-text)', marginBottom: 4 }}>{title}</div>
      {description && (
        <p className="text-muted" style={{ marginBottom: action ? 14 : 0, fontSize: 13 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
