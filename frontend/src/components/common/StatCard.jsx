import { Link } from 'react-router-dom';

const TONE_CLASS = {
  primary: '',
  accent: 'stat-icon-accent',
  gold: 'stat-icon-gold',
  sage: 'stat-icon-sage',
};

export function StatCard({ label, value, helper, icon: Icon, tone = 'primary', to = null }) {
  const content = (
    <>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {helper && <div className="stat-helper">{helper}</div>}
      </div>
      {Icon && (
        <div className={`stat-icon ${TONE_CLASS[tone] || ''}`}>
          <Icon size={19} strokeWidth={1.9} />
        </div>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className="stat-card stat-card-link">
        {content}
      </Link>
    );
  }

  return <div className="stat-card">{content}</div>;
}
