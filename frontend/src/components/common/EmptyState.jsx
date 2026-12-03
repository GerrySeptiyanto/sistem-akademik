import { Inbox } from 'lucide-react';

export function EmptyState({ title = 'Belum ada data', description = '', action = null }) {
  return (
    <div className="state-box">
      <Inbox size={32} style={{ color: 'var(--color-text-muted)', marginBottom: 8 }} />
      <div style={{ fontWeight: 600, color: 'var(--color-text)', marginBottom: 4 }}>{title}</div>
      {description && (
        <p className="text-muted" style={{ marginBottom: action ? 14 : 0 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
