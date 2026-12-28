import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  Sparkles,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import { BRAND, STORE_DEPARTMENTS } from '@shared/config/brand';
import { BrandLogo } from '@shared/components/BrandLogo';
import { MobileDrawer } from './MobileDrawer';
import './StoreHeader.css';

/**
 * الهيدر الرئيسي لمتجر بن تهامة – TOHAMA COFFEE
 * مستوحى من تنظيم وسهولة Amazon مع الحفاظ الكامل على الهوية العربية الدافئة.
 */
export function StoreHeader({
  categories = [],
  cartCount = 0,
  wishlistCount = 0,
  onSearchSubmit,
  onAccountClick,
  onWishlistClick,
  isDrawerOpen: controlledDrawerOpen,
  onDrawerOpenChange,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScope, setSelectedScope] = useState('all');
  const [internalDrawerOpen, setInternalDrawerOpen] = useState(false);

  const isDrawerOpen =
    typeof controlledDrawerOpen === 'boolean' ? controlledDrawerOpen : internalDrawerOpen;
  const setDrawerOpen = (next) => {
    if (typeof onDrawerOpenChange === 'function') {
      onDrawerOpenChange(next);
    } else {
      setInternalDrawerOpen(next);
    }
  };

  const pathname = location.pathname;
  const searchParams = new URLSearchParams(location.search || '');
  const isOffersActive = pathname === '/products' && searchParams.get('offers') === '1';
  const isAllProductsActive = pathname === '/products' && !isOffersActive;

  const liveTopCategories = Array.isArray(categories) && categories.length > 0
    ? categories.filter((cat) => !cat.parent)
    : [];

  const navDepartments =
    liveTopCategories.length > 0
      ? liveTopCategories.map((cat) => ({
          id: cat.routeSlug || cat.slug || cat.id,
          label: cat.label || cat.name,
        }))
      : STORE_DEPARTMENTS;

  const searchScopes =
    Array.isArray(categories) && categories.length > 0
      ? categories.map((cat) => ({
          id: cat.routeSlug || cat.slug || cat.id,
          label: cat.label || cat.name,
        }))
      : STORE_DEPARTMENTS;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (onSearchSubmit) {
      onSearchSubmit({ query: trimmed, scope: selectedScope });
      return;
    }

    const targetPath =
      selectedScope === 'all' ? '/products' : `/category/${selectedScope}`;
    const querySuffix = trimmed ? `?q=${encodeURIComponent(trimmed)}` : '';
    navigate(`${targetPath}${querySuffix}`);
  };

  return (
    <>
      {/* الشريط العلوي الترحيبي */}
      <div className="store-topbar">
        <div className="container store-topbar__inner">
          <div className="store-topbar__heritage">
            <Sparkles size={14} aria-hidden="true" />
            <span>{BRAND.tagline}</span>
          </div>
          <div className="store-topbar__links">
            <Link to="/#features" className="store-topbar__link">
              <Truck size={14} aria-hidden="true" />
              <span>شحن منظم ومتابعة الطلب</span>
            </Link>
            <Link to="/#offers" className="store-topbar__link">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>جودة محمصة بن تهامة</span>
            </Link>
          </div>
        </div>
      </div>

      {/* الهيدر الرئيسي */}
      <header className="store-header">
        <div className="container store-header__main">
          {/* زر القائمة للموبايل + الشعار */}
          <div className="store-header__start">
            <button
              type="button"
              className="store-menu-trigger"
              onClick={() => setDrawerOpen(true)}
              aria-label="فتح قائمة التصنيفات"
              aria-expanded={isDrawerOpen}
            >
              <Menu size={18} />
            </button>

            <Link to="/" aria-label={BRAND.fullName}>
              <BrandLogo size="sm" showSince />
            </Link>
          </div>

          {/* شريط البحث الكبير المستوحى من Amazon */}
          <form
            className="store-search"
            role="search"
            onSubmit={handleSubmit}
            aria-label="البحث في متجر بن تهامة"
          >
            <select
              id="header-search-scope"
              name="searchScope"
              className="store-search__scope"
              value={selectedScope}
              onChange={(event) => setSelectedScope(event.target.value)}
              aria-label="نطاق البحث في الأقسام"
            >
              <option value="all">جميع الأقسام</option>
              {searchScopes.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.label}
                </option>
              ))}
            </select>

            <input
              id="header-search-input"
              name="searchQuery"
              type="search"
              autoComplete="off"
              className="store-search__input"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="ابحث عن التوليفات، البن الصافي، القهوة الفرنسية، الأدوات النحاسية..."
              aria-label="ابحث في متجر بن تهامة"
            />

            <button
              type="submit"
              className="store-search__btn"
              aria-label="تنفيذ البحث"
            >
              <Search size={18} aria-hidden="true" />
              <span className="store-search__btn-text">بحث</span>
            </button>
          </form>

          {/* أزرار حسابي والمفضلة وسلة المشتريات */}
          <div className="store-actions" aria-label="إجراءات العميل">
            <button
              type="button"
              id="account"
              className="store-action-btn store-action-btn--soon"
              onClick={onAccountClick}
              aria-label="حساب العميل — قريبًا"
              title="حساب العميل قيد التجهيز وسيتوفر قريبًا"
            >
              <User size={20} aria-hidden="true" />
              <span className="store-action-btn__text">
                <span className="store-action-btn__sub">قريبًا</span>
                <span className="store-action-btn__main">حسابي</span>
              </span>
              <span className="store-soon-pill">قريبًا</span>
            </button>

            <button
              type="button"
              id="wishlist"
              className="store-action-btn store-action-btn--soon"
              onClick={onWishlistClick}
              aria-label="قائمة المفضلة — قريبًا"
              title="صفحة المفضلة الموحّدة قيد التجهيز وستتوفر قريبًا"
            >
              <Heart size={20} aria-hidden="true" />
              <span className="store-action-btn__text">
                <span className="store-action-btn__sub">قريبًا</span>
                <span className="store-action-btn__main">المفضلة</span>
              </span>
              <span className="store-soon-pill">قريبًا</span>
            </button>

            <Link
              to="/cart"
              id="cart"
              className="store-action-btn store-action-btn--cart"
              aria-label={`سلة المشتريات (${cartCount})`}
              title="سلة المشتريات"
            >
              <ShoppingBag size={20} aria-hidden="true" />
              <span className="store-action-btn__text">
                <span className="store-action-btn__sub">المشتريات</span>
                <span className="store-action-btn__main">السلة</span>
              </span>
              <span className="store-count-badge">{cartCount}</span>
            </Link>
          </div>
        </div>

        {/* شريط التنقل الرئيسي للتصنيفات */}
        <nav className="store-nav" aria-label="شريط تصنيفات المتجر">
          <div className="container store-nav__inner">
            <button
              type="button"
              className="store-nav__all-btn"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={14} aria-hidden="true" />
              <span>كل الأقسام</span>
            </button>

            <ul className="store-nav__list">
              <li>
                <Link
                  to="/products"
                  className={`store-nav__item ${
                    isAllProductsActive ? 'store-nav__item--active' : ''
                  }`}
                  aria-current={isAllProductsActive ? 'page' : undefined}
                >
                  جميع المنتجات
                </Link>
              </li>
              {navDepartments.map((dept) => {
                const target = `/category/${dept.id}`;
                const isActive = pathname === target;
                return (
                  <li key={dept.id}>
                    <Link
                      to={target}
                      className={`store-nav__item ${
                        isActive ? 'store-nav__item--active' : ''
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      {dept.label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/products?offers=1"
                  className={`store-nav__item store-nav__item--offers ${
                    isOffersActive ? 'store-nav__item--active' : ''
                  }`}
                  aria-current={isOffersActive ? 'page' : undefined}
                >
                  العروض
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </header>

      {/* القائمة الجانبية للموبايل */}
      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        onAccountClick={onAccountClick}
        onWishlistClick={onWishlistClick}
      />
    </>
  );
}
