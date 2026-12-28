import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Tag, ShoppingBag, User } from 'lucide-react';
import './MobileBottomNav.css';

/**
 * شريط تنقل سفلي ثابت للموبايل بأسلوب تطبيقات التسوق،
 * مع توضيح الصفحة النشطة وعدم إنشاء صفحات وهمية للحساب.
 */
export function MobileBottomNav({
  cartCount = 0,
  onOpenCategories,
  onAccountClick,
}) {
  const location = useLocation();
  const pathname = location.pathname;
  const searchParams = new URLSearchParams(location.search || '');

  const isOffers = pathname === '/products' && searchParams.get('offers') === '1';
  const isHome = pathname === '/';
  const isCart = pathname === '/cart';
  const isCategories =
    pathname.startsWith('/category/') || (pathname === '/products' && !isOffers);

  return (
    <nav
      className="mobile-bottom-nav"
      aria-label="التنقل السفلي للموبايل"
      data-testid="mobile-bottom-nav"
    >
      <Link
        to="/"
        className={`mobile-bottom-nav__item ${isHome ? 'mobile-bottom-nav__item--active' : ''}`}
        aria-current={isHome ? 'page' : undefined}
      >
        <Home size={20} aria-hidden="true" />
        <span>الرئيسية</span>
      </Link>

      <button
        type="button"
        className={`mobile-bottom-nav__item ${isCategories ? 'mobile-bottom-nav__item--active' : ''}`}
        onClick={onOpenCategories}
        aria-label="فتح قائمة الأقسام"
      >
        <LayoutGrid size={20} aria-hidden="true" />
        <span>الأقسام</span>
      </button>

      <Link
        to="/products?offers=1"
        className={`mobile-bottom-nav__item ${isOffers ? 'mobile-bottom-nav__item--active' : ''}`}
        aria-current={isOffers ? 'page' : undefined}
      >
        <Tag size={20} aria-hidden="true" />
        <span>العروض</span>
      </Link>

      <Link
        to="/cart"
        className={`mobile-bottom-nav__item ${isCart ? 'mobile-bottom-nav__item--active' : ''}`}
        aria-current={isCart ? 'page' : undefined}
        aria-label={`سلة المشتريات (${cartCount})`}
      >
        <span className="mobile-bottom-nav__icon-wrap">
          <ShoppingBag size={20} aria-hidden="true" />
          <span className="mobile-bottom-nav__badge">{cartCount}</span>
        </span>
        <span>السلة</span>
      </Link>

      <button
        type="button"
        className="mobile-bottom-nav__item"
        onClick={onAccountClick}
        aria-label="حسابي — قريبًا"
      >
        <span className="mobile-bottom-nav__icon-wrap">
          <User size={20} aria-hidden="true" />
          <span className="mobile-bottom-nav__soon">قريبًا</span>
        </span>
        <span>حسابي</span>
      </button>
    </nav>
  );
}
