import { GraduationCap, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { env } from '../../config/env';
import { NAVIGATION_BY_ROLE, ROLE_LABELS } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';

export function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const sections = NAVIGATION_BY_ROLE[user?.role] || [];

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Navigasi utama">
        <div className="sidebar-brand">
          <div className="sidebar-brand-title">
            <div className="sidebar-brand-mark" aria-hidden="true">
              <GraduationCap size={19} />
            </div>
            <div>
              <div>{env.appName}</div>
              <span className="sidebar-brand-sub">
                Portal {ROLE_LABELS[user?.role] || 'Akademik'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {sections.map((group) => (
            <div key={group.section} className="sidebar-section">
              <div className="sidebar-section-label">{group.section}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/mahasiswa/krs' || item.path === '/dosen/kelas'}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={onClose}
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>{env.useMockApi ? 'Mode: Mock API' : 'Terhubung: Laravel API'}</span>
          <span className="sidebar-footer-dot" aria-hidden="true" />
        </div>
      </aside>
    </>
  );
}
