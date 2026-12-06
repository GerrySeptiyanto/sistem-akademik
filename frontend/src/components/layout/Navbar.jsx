import { LogOut, Menu } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NAVIGATION_BY_ROLE, ROLE_LABELS, ROLES } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { StatusBadge } from '../common/StatusBadge';

export function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const displayName = user?.nama || user?.username || 'Pengguna';
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const sections = NAVIGATION_BY_ROLE[user?.role] || [];
  let activeLabel = 'Sistem Informasi Akademik';
  for (const group of sections) {
    const matched = group.items.find((item) => location.pathname === item.path);
    if (matched) {
      activeLabel = matched.label;
      break;
    }
  }

  const portalLabel =
    user?.role === ROLES.ADMIN
      ? 'Administrasi Akademik'
      : ROLE_LABELS[user?.role] || user?.role;

  async function handleLogout() {
    await logout();
    toast.info('Anda telah keluar dari sistem.');
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Buka menu navigasi"
        >
          <Menu size={19} />
        </button>
        <div className="navbar-context">
          <span className="navbar-title">{activeLabel}</span>
          <span className="navbar-divider" aria-hidden="true" />
          <StatusBadge variant="sage">{portalLabel}</StatusBadge>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-user">
          <div className="navbar-avatar" aria-hidden="true">
            {initials || 'U'}
          </div>
          <div className="navbar-user-meta">
            <span className="navbar-user-name">{displayName}</span>
            <span className="navbar-user-role">@{user?.username}</span>
          </div>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
          <LogOut size={14} />
          <span>Keluar</span>
        </button>
      </div>
    </header>
  );
}
