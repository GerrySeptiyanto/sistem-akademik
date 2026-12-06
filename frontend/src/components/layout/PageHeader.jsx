import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DEFAULT_ROUTE_BY_ROLE, NAVIGATION_BY_ROLE, ROLES } from '../../config/navigation';

function resolveBreadcrumbs(pathname, title) {
  let matchedRole = null;
  let matchedSection = null;
  let matchedItem = null;

  for (const [role, sections] of Object.entries(NAVIGATION_BY_ROLE)) {
    for (const group of sections) {
      const item = group.items.find(
        (i) => pathname === i.path || (i.path !== '/admin/dashboard' && pathname.startsWith(`${i.path}/`)),
      );
      if (item) {
        matchedRole = role;
        matchedSection = group.section;
        matchedItem = item;
        break;
      }
    }
    if (matchedItem) break;
  }

  if (!matchedRole) {
    if (pathname.startsWith('/admin')) matchedRole = ROLES.ADMIN;
    else if (pathname.startsWith('/dosen')) matchedRole = ROLES.DOSEN;
    else if (pathname.startsWith('/mahasiswa')) matchedRole = ROLES.MAHASISWA;
  }

  if (!matchedRole) return [];

  const rootLabel =
    matchedRole === ROLES.ADMIN ? 'Admin' : matchedRole === ROLES.DOSEN ? 'Dosen' : 'Mahasiswa';
  const rootPath = DEFAULT_ROUTE_BY_ROLE[matchedRole];
  const crumbs = [{ label: rootLabel, to: pathname === rootPath ? null : rootPath }];

  if (matchedSection && matchedItem && matchedItem.path !== rootPath) {
    crumbs.push({ label: matchedSection });
  }

  const currentLabel = matchedItem?.label || title;
  if (currentLabel && currentLabel !== rootLabel) {
    crumbs.push({ label: currentLabel });
  }

  return crumbs;
}

export function PageHeader({ title, description, actions = null, breadcrumbs = null }) {
  const { pathname } = useLocation();
  const crumbs = breadcrumbs || resolveBreadcrumbs(pathname, title);

  return (
    <div className="page-header">
      <div className="page-header-main">
        {crumbs.length > 0 && (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {crumbs.map((crumb, idx) => {
              const isLast = idx === crumbs.length - 1;
              return (
                <Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && (
                    <span className="breadcrumb-sep" aria-hidden="true">
                      <ChevronRight size={13} />
                    </span>
                  )}
                  {crumb.to && !isLast ? (
                    <Link to={crumb.to} className="breadcrumb-link">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'breadcrumb-current' : ''}>{crumb.label}</span>
                  )}
                </Fragment>
              );
            })}
          </nav>
        )}
        <h1 className="page-header-title">{title}</h1>
        {description && <p className="page-header-desc">{description}</p>}
      </div>
      {actions && <div className="flex-row">{actions}</div>}
    </div>
  );
}
