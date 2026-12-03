import { AlertTriangle, RefreshCw } from 'lucide-react';

export function ErrorState({ message = 'Gagal memuat data.', onRetry }) {
  return (
    <div className="alert alert-danger" role="alert">
      <div className="alert-content">
        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Terjadi Kesalahan:</strong> {message}
        </div>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Coba Lagi
        </button>
      )}
    </div>
  );
}
