import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEFAULT_ROUTE_BY_ROLE } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';

export function ForbiddenPage() {
  const { user } = useAuth();
  const homePath = user ? DEFAULT_ROUTE_BY_ROLE[user.role] || '/' : '/login';

  return (
    <div className="status-page">
      <div className="status-card">
        <ShieldAlert size={44} style={{ color: 'var(--color-danger)', marginBottom: 12 }} />
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>403 — Akses Ditolak</h1>
        <p className="text-secondary" style={{ marginBottom: 20 }}>
          Akun Anda tidak memiliki hak akses untuk membuka halaman ini.
        </p>
        <Link to={homePath} className="btn btn-primary">
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
