import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  User,
  Heart,
  ShoppingBag,
  ChevronLeft,
  Tag,
  Sparkles,
  Coffee,
} from 'lucide-react';
import { BRAND, STORE_DEPARTMENTS } from '@shared/config/brand';
import { BrandLogo } from '@shared/components/BrandLogo';
import './MobileDrawer.css';

/**
 * القائمة الجانبية للموبايل والوصول السريع لجميع أقسام المتجر (RTL)
 */
export function MobileDrawer({
  isOpen,
  onClose,
  categories = [],
  cartCount = 0,
  wishlistCount = 0,
  onAccountClick,
  onWishlistClick,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNavigate = (callback) => {
    onClose();
    if (callback) callback();
  };

  const navCategories =
    Array.isArray(categories) && categories.length > 0
      ? categories
      : STORE_DEPARTMENTS.map((dept) => ({
          id: dept.id,
          routeSlug: dept.id,
          label: dept.label,
        }));

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="قائمة التنقل الرئيسية"
      onClick={onClose}
    >
      <aside className="drawer-panel" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header">
          <BrandLogo size="sm" showSince />
          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="إغلاق القائمة"
          >
            <X size={18} />
          </button>
        </div>

        {/* بطاقة الحساب السريعة */}
        <div className="drawer-account-box">
          <div className="drawer-account-box__info">
            <span className="drawer-account-box__avatar">
              <User size={18} aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs text-muted">صفحة الحساب قيد التجهيز</div>
              <div className="text-sm font-heading">حساب العميل</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleNavigate(onAccountClick)}
          >
            قريبًا
          </button>
        </div>

        {/* أقسام المتجر */}
        <div className="drawer-section">
          <div className="drawer-section__title">أقسام متجر بن تهامة</div>
          <ul className="drawer-links">
            <li>
              <Link to="/products" className="drawer-link" onClick={() => onClose()}>
                <span className="drawer-link__start">
                  <Coffee size={15} color="var(--color-gold-700)" aria-hidden="true" />
                  <span>جميع المنتجات</span>
                </span>
                <ChevronLeft size={16} color="var(--color-text-muted)" aria-hidden="true" />
              </Link>
            </li>
            {navCategories.map((dept) => {
              const targetSlug = dept.routeSlug || dept.slug || dept.id;
              return (
                <li key={dept.id || targetSlug}>
                  <Link
                    to={`/category/${targetSlug}`}
                    className="drawer-link"
                    onClick={() => onClose()}
                  >
                    <span className="drawer-link__start">
                      <Coffee size={15} color="var(--color-brown-500)" aria-hidden="true" />
                      <span>{dept.label || dept.name}</span>
                    </span>
                    <ChevronLeft size={16} color="var(--color-text-muted)" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* روابط التسوق السريعة */}
        <div className="drawer-section">
          <div className="drawer-section__title">التسوق والحساب</div>
          <ul className="drawer-links">
            <li>
              <Link
                to="/products?offers=1"
                className="drawer-link"
                onClick={() => onClose()}
              >
                <span className="drawer-link__start">
                  <Tag size={15} color="var(--color-gold-700)" aria-hidden="true" />
                  <span>العروض والباقات</span>
                </span>
                <ChevronLeft size={16} color="var(--color-text-muted)" aria-hidden="true" />
              </Link>
            </li>
            <li>
              <button
                type="button"
                className="drawer-link w-full"
                onClick={() => handleNavigate(onWishlistClick)}
              >
                <span className="drawer-link__start">
                  <Heart size={15} color="var(--color-brown-500)" aria-hidden="true" />
                  <span>قائمة المفضلة</span>
                </span>
                <span className="badge badge-warm">قريبًا</span>
              </button>
            </li>
            <li>
              <Link
                to="/cart"
                className="drawer-link"
                onClick={() => onClose()}
              >
                <span className="drawer-link__start">
                  <ShoppingBag size={15} color="var(--color-brown-600)" aria-hidden="true" />
                  <span>سلة المشتريات</span>
                </span>
                <span className="badge badge-gold font-tabular">{cartCount}</span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="drawer-footer">
          <div className="cluster-sm" style={{ justifyContent: 'center' }}>
            <Sparkles size={14} color="var(--color-gold-600)" aria-hidden="true" />
            <span>{BRAND.tagline}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
