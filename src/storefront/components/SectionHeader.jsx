import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * ترويسة موحدة وقابلة لإعادة الاستخدام لأقسام الصفحة الرئيسية والكتالوج
 */
export function SectionHeader({
  badge,
  title,
  subtitle,
  actionLabel,
  actionTo,
  actionHref,
  onActionClick,
}) {
  return (
    <div className="home-section-head">
      <div className="home-section-head__text">
        {badge && <span className="badge badge-gold">{badge}</span>}
        <h2>{title}</h2>
        {subtitle && <p className="text-sm text-secondary">{subtitle}</p>}
      </div>

      {actionLabel && (
        actionTo ? (
          <Link to={actionTo} className="btn btn-outline btn-sm">
            <span>{actionLabel}</span>
            <ArrowLeft size={15} aria-hidden="true" />
          </Link>
        ) : actionHref ? (
          <a href={actionHref} className="btn btn-outline btn-sm">
            <span>{actionLabel}</span>
            <ArrowLeft size={15} aria-hidden="true" />
          </a>
        ) : (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onActionClick}
          >
            <span>{actionLabel}</span>
            <ArrowLeft size={15} aria-hidden="true" />
          </button>
        )
      )}
    </div>
  );
}
