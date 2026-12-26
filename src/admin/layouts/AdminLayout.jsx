import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Package,
  Layers,
  ShoppingBag,
  Settings,
  ShieldCheck,
  Store,
  LogOut,
} from 'lucide-react';
import { BrandLogo } from '@shared/components/BrandLogo';
import { useOptionalAuth } from '@admin/context/AuthContext';
import './AdminLayout.css';

const UPCOMING_MODULES = [
  { id: 'orders', label: 'الطلبات', icon: ShoppingBag },
  { id: 'settings', label: 'الإعدادات والدفع', icon: Settings },
];

/**
 * الهيكل الرئيسي للوحة إدارة بن تهامة (RTL) بالهوية الكريمية والبيج والذهبية الفاتحة.
 */
export function AdminLayout() {
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const adminEmail = auth?.adminRecord?.email || auth?.user?.email || '';

  const handleLogout = async () => {
    if (!auth?.signOut) return;
    await auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-layout" dir="rtl">
      <header className="admin-layout__header">
        <div className="container admin-layout__topbar">
          <div className="admin-layout__brand-group">
            <Link to="/admin/products" aria-label="لوحة إدارة بن تهامة">
              <BrandLogo size="sm" showSince />
            </Link>
            <span className="badge badge-gold">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>لوحة إدارة المتجر</span>
            </span>
          </div>

          <div className="admin-layout__actions">
            {adminEmail && (
              <span className="badge badge-warm font-latin" dir="ltr">
                {adminEmail}
              </span>
            )}

            <Link to="/products" className="btn btn-secondary btn-sm">
              <Store size={15} aria-hidden="true" />
              <span>معاينة المتجر</span>
            </Link>

            {auth && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => void handleLogout()}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            )}
          </div>
        </div>

        <nav className="admin-layout__nav-wrap" aria-label="أقسام لوحة الإدارة">
          <div className="container admin-layout__nav">
            <NavLink
              to="/admin/products"
              className={({ isActive }) =>
                `admin-layout__nav-link ${
                  isActive ? 'admin-layout__nav-link--active' : ''
                }`
              }
            >
              <Package size={16} aria-hidden="true" />
              <span>إدارة المنتجات</span>
            </NavLink>

            <NavLink
              to="/admin/categories"
              className={({ isActive }) =>
                `admin-layout__nav-link ${
                  isActive ? 'admin-layout__nav-link--active' : ''
                }`
              }
            >
              <Layers size={16} aria-hidden="true" />
              <span>إدارة التصنيفات</span>
            </NavLink>

            {UPCOMING_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.id}
                  className="admin-layout__nav-soon"
                  aria-disabled="true"
                  title="سيتم تفعيل هذا القسم في المراحل القادمة"
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                  <span className="admin-layout__nav-soon-tag">قريبًا</span>
                </span>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="admin-layout__main">
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="admin-layout__footer">
        <div className="container admin-layout__footer-inner">
          <span>لوحة إدارة بن تهامة – TOHAMA COFFEE</span>
          <span>جميع التعديلات تُحفظ مباشرة في Supabase وتخضع لسياسات RLS.</span>
        </div>
      </footer>
    </div>
  );
}
