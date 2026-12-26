import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  LogOut,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '@shared/components/BrandLogo';
import { useAuth } from '@admin/context/AuthContext';
import '@admin/pages/AdminLoginPage.css';

/**
 * بوابة حماية مسارات لوحة الإدارة (/admin/*):
 * - تمنع غير المسجلين بتحويلهم إلى /admin/login.
 * - تمنع المستخدمين المسجلين غير المدرجين في جدول store_admins.
 * - تعالج حالات تحميل الجلسة وأخطاء التحقق وانتهاء الصلاحية دون اعتماد على إخفاء الواجهة فقط.
 */
export function ProtectedRoute({ children }) {
  const location = useLocation();
  const {
    user,
    authError,
    isLoading,
    isAuthenticated,
    isAdmin,
    isForbidden,
    isSessionExpired,
    hasVerificationError,
    isConfigError,
    signOut,
    refreshSession,
  } = useAuth();

  if (isConfigError) {
    return (
      <div className="admin-auth-shell">
        <section className="admin-auth-card admin-auth-card--wide" role="alert">
          <div className="admin-auth-brand">
            <BrandLogo size="md" showSince />
          </div>
          <span className="badge badge-danger">
            <ShieldAlert size={14} aria-hidden="true" />
            <span>إعدادات الاتصال غير مكتملة</span>
          </span>
          <h1>تعذر تهيئة حماية لوحة الإدارة</h1>
          <p className="text-sm text-secondary">
            {authError || 'يرجى التحقق من إعدادات Supabase العامة في ملف البيئة .env.'}
          </p>
          <div className="cluster">
            <Link to="/" className="btn btn-primary">
              <ArrowRight size={16} aria-hidden="true" />
              <span>العودة إلى واجهة المتجر</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="admin-auth-shell" aria-busy="true" aria-label="جارٍ التحقق من الجلسة">
        <section className="admin-auth-card">
          <div className="admin-auth-brand">
            <BrandLogo size="md" showSince />
          </div>
          <span className="badge badge-gold">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>فحص صلاحيات الإدارة</span>
          </span>
          <h1>جارٍ التحقق من جلسة الإدارة...</h1>
          <p className="text-sm text-secondary">
            يتم الآن التأكد من صلاحية الجلسة عبر Supabase Auth وجدول{' '}
            <code className="font-latin">store_admins</code>.
          </p>
          <div className="skeleton-box" style={{ height: '48px', width: '100%' }} />
        </section>
      </div>
    );
  }

  if (hasVerificationError) {
    return (
      <div className="admin-auth-shell">
        <section className="admin-auth-card admin-auth-card--wide" role="alert">
          <div className="admin-auth-brand">
            <BrandLogo size="md" showSince />
          </div>
          <span className="badge badge-warning">
            <ShieldAlert size={14} aria-hidden="true" />
            <span>تعذر التحقق من الصلاحيات</span>
          </span>
          <h1>فشل التحقق من صلاحية الأدمن</h1>
          <p className="text-sm text-secondary">
            {authError ||
              'حدث خطأ مؤقت أثناء التحقق من سجل الإدارة في قاعدة البيانات. لا يمكن فتح لوحة التحكم قبل إتمام التحقق.'}
          </p>
          <div className="cluster" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void refreshSession()}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>إعادة التحقق</span>
            </button>
            {isAuthenticated && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => void signOut()}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            )}
            <Link to="/" className="btn btn-secondary">
              <ArrowRight size={16} aria-hidden="true" />
              <span>العودة إلى المتجر</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (isForbidden && isAuthenticated) {
    return (
      <div className="admin-auth-shell">
        <section className="admin-auth-card admin-auth-card--wide" role="alert">
          <div className="admin-auth-brand">
            <BrandLogo size="md" showSince />
          </div>
          <span className="badge badge-danger">
            <Lock size={14} aria-hidden="true" />
            <span>وصول غير مصرح به (403)</span>
          </span>
          <h1>غير مصرح لك بدخول لوحة الإدارة</h1>
          <p className="text-sm text-secondary">
            الحساب المسجل حاليًا (
            <strong dir="ltr" className="font-latin">
              {user?.email || 'حساب عميل'}
            </strong>
            ) هو حساب مستخدم عادي وليس مدرجًا ضمن مدراء المتجر في جدول{' '}
            <code className="font-latin">store_admins</code>.
          </p>
          <div className="admin-auth-alert admin-auth-alert--danger">
            <span>
              تظل كافة عمليات تعديل المنتجات والطلبات وإعدادات المتجر محمية بسياسات
              RLS في قاعدة البيانات.
            </span>
          </div>
          <div className="cluster" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void signOut()}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>تسجيل الخروج والدخول بحساب الأدمن</span>
            </button>
            <Link to="/" className="btn btn-secondary">
              <ArrowRight size={16} aria-hidden="true" />
              <span>العودة إلى المتجر</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (!isAuthenticated || isSessionExpired || !isAdmin) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          from: location,
          reason: isSessionExpired ? 'expired' : 'unauthenticated',
          message: isSessionExpired ? authError : '',
        }}
      />
    );
  }

  return children || <Outlet />;
}
