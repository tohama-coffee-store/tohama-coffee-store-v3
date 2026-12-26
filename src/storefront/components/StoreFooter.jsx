import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { BRAND } from '@shared/config/brand';
import { FOOTER_COLUMNS } from '@shared/config/storefrontData';
import { BrandLogo } from '@shared/components/BrandLogo';
import './StoreFooter.css';

/**
 * التذييل الاحترافي لمتجر بن تهامة – TOHAMA COFFEE
 */
export function StoreFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="store-footer">
      <button
        type="button"
        className="store-footer__backtop"
        onClick={scrollToTop}
      >
        <span className="cluster-sm" style={{ justifyContent: 'center' }}>
          <ArrowUp size={15} aria-hidden="true" />
          <span>العودة إلى الأعلى</span>
        </span>
      </button>

      <div className="container store-footer__grid">
        <div className="store-footer__brand">
          <BrandLogo size="md" showTagline showSince />
          <p className="store-footer__summary">
            متجر إلكتروني متخصص في أجود التوليفات والبن الصافي والقهوة الفرنسية
            والمشروبات والأدوات النحاسية وأدوات القهوة المختصة بخبرة تمتد منذ عام 1999.
          </p>
          <div className="cluster-sm">
            <span className="badge badge-gold">الدفع عند الاستلام</span>
            <span className="badge badge-warm">InstaPay</span>
            <span className="badge badge-warm">العربون المعتمد</span>
          </div>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <div key={column.id}>
            <h3 className="store-footer__col-title">{column.title}</h3>
            <ul className="store-footer__links">
              {column.links.map((item) => (
                <li key={item.label}>
                  {item.upcoming ? (
                    <span
                      className="store-footer__upcoming-item"
                      aria-label={`${item.label} - قريبًا`}
                    >
                      <span>{item.label}</span>
                      <span className="store-footer__soon-pill">قريبًا</span>
                    </span>
                  ) : item.href.startsWith('/') ? (
                    <Link to={item.href} className="store-footer__link">
                      {item.label}
                    </Link>
                  ) : (
                    <a href={item.href} className="store-footer__link">
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="store-footer__bottom">
        <div className="container store-footer__bottom-inner">
          <span>
            © {new Date().getFullYear()} {BRAND.fullName} — {BRAND.tagline}. جميع الحقوق محفوظة.
          </span>
          <span>متجر القهوة العربية والمختصة</span>
        </div>
      </div>
    </footer>
  );
}
