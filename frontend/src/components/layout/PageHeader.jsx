export function PageHeader({ title, description, actions = null }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-header-title">{title}</h1>
        {description && <p className="page-header-desc">{description}</p>}
      </div>
      {actions && <div className="flex-row">{actions}</div>}
    </div>
  );
}
