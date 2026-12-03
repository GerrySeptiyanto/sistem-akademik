import { FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEFAULT_ROUTE_BY_ROLE } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';

export function NotFoundPage() {
  const { user } = useAuth();
  const homePath = user ? DEFAULT_ROUTE_BY_ROLE[user.role] || '/' : '/login';

  return (
    <div className="status-page">
      <div className="status-card">
        <FileQuestion size={44} style={{ color: 'var(--color-primary)', marginBottom: 12 }} />
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>404 — Halaman Tidak Ditemukan</h1>
        <p className="text-secondary" style={{ marginBottom: 20 }}>
          Alamat halaman yang Anda buka tidak tersedia atau telah dipindahkan.
        </p>
        <Link to={homePath} className="btn btn-primary">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
