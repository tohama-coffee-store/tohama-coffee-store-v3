import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  LogIn,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '@shared/components/BrandLogo';
import { useAuth } from '@admin/context/AuthContext';
import './AdminLoginPage.css';

/**
 * صفحة تسجيل دخول الأدمن بالبريد الإلكتروني وكلمة المرور عبر Supabase Auth (RTL).
 */
export function AdminLoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    authError,
    isLoading,
    isSubmitting,
    isAuthenticated,
    isAdmin,
    isForbidden,
    isSessionExpired,
    hasVerificationError,
    isConfigError,
    signIn,
    signOut,
    refreshSession,
    clearAuthError,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  const requestedFrom = location.state?.from?.pathname;
  const targetAfterLogin =
    requestedFrom &&
    requestedFrom.startsWith('/admin') &&
    requestedFrom !== '/admin/login'
      ? `${requestedFrom}${location.state?.from?.search || ''}`
      : '/admin';

  const expiredFromRedirect =
    location.state?.reason === 'expired' || isSessionExpired;

  useEffect(() => {
    setLocalError('');
  }, [email, password]);

  if (isLoading) {
    return (
      <div className="admin-auth-shell" aria-busy="true">
        <section className="admin-auth-card">
          <div className="admin-auth-brand">
            <BrandLogo size="md" showSince />
          </div>
          <span className="badge badge-gold">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>بوابة الإدارة</span>
          </span>
          <h1>جارٍ استعادة الجلسة...</h1>
          <p className="text-sm text-secondary">
            يتم التحقق من الجلسة الحالية قبل عرض نموذج تسجيل الدخول.
          </p>
          <div className="skeleton-box" style={{ height: '48px', width: '100%' }} />
        </section>
      </div>
    );
  }

  if (isAuthenticated && isAdmin) {
    return <Navigate to={targetAfterLogin} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    setLocalError('');
    clearAuthError();

    const result = await signIn(trimmedEmail, password);
    if (result.ok) {
      setPassword('');
      navigate(targetAfterLogin, { replace: true });
    }
  };

  const activeError = localError || authError;

  return (
    <div className="admin-auth-shell">
      <section className="admin-auth-card" aria-label="تسجيل دخول لوحة الإدارة">
        <div className="admin-auth-brand">
          <BrandLogo size="md" showSince />
        </div>

        <span className="badge badge-gold">
          <Lock size={14} aria-hidden="true" />
          <span>بوابة إدارة بن تهامة</span>
        </span>

        <div className="stack-sm">
          <h1>تسجيل دخول الأدمن</h1>
          <p className="text-sm text-secondary">
            الدخول مقتصر على مسؤولي المتجر المعتمدين في جدول{' '}
            <code className="font-latin">store_admins</code>.
          </p>
        </div>

        {isConfigError && (
          <div className="admin-auth-alert admin-auth-alert--danger" role="alert">
            <strong>تعذر تهيئة Supabase Auth</strong>
            <span>{authError}</span>
          </div>
        )}

        {expiredFromRedirect && !activeError && (
          <div className="admin-auth-alert admin-auth-alert--warning" role="status">
            <strong>انتهت صلاحية الجلسة</strong>
            <span>
              {location.state?.message ||
                'انتهت جلسة الدخول السابقة أو تم تسجيل الخروج. يرجى تسجيل الدخول مرة أخرى.'}
            </span>
          </div>
        )}

        {hasVerificationError && (
          <div className="admin-auth-alert admin-auth-alert--warning" role="alert">
            <strong>تعذر التحقق من الصلاحيات</strong>
            <span>{authError}</span>
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void refreshSession()}
              >
                إعادة محاولة التحقق
              </button>
            </div>
          </div>
        )}

        {isAuthenticated && isForbidden ? (
          <div className="stack-md">
            <div className="admin-auth-alert admin-auth-alert--danger" role="alert">
              <div className="cluster-sm">
                <ShieldAlert size={16} aria-hidden="true" />
                <strong>هذا الحساب غير مصرح له كأدمن</strong>
              </div>
              <span>
                الحساب المسجل حاليًا (
                <strong dir="ltr" className="font-latin">
                  {user?.email}
                </strong>
                ) غير موجود في جدول مدراء المتجر (<code className="font-latin">store_admins</code>
                ).
              </span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg w-full"
              onClick={() => void signOut()}
            >
              <LogOut size={18} aria-hidden="true" />
              <span>تسجيل الخروج والدخول بحساب الأدمن</span>
            </button>
          </div>
        ) : (
          <form className="admin-auth-form" onSubmit={handleSubmit} noValidate>
            <div className="admin-auth-field">
              <label htmlFor="admin-email" className="admin-auth-field__label">
                البريد الإلكتروني للأدمن
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                required
                className="input-field"
                placeholder="admin@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (authError) clearAuthError();
                }}
                disabled={isSubmitting || isConfigError}
              />
            </div>

            <div className="admin-auth-field">
              <label htmlFor="admin-password" className="admin-auth-field__label">
                كلمة المرور
              </label>
              <div className="admin-auth-input-wrap">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  required
                  className="input-field input-field--with-action"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (authError) clearAuthError();
                  }}
                  disabled={isSubmitting || isConfigError}
                />
                <button
                  type="button"
                  className="admin-auth-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {activeError && (
              <div className="admin-auth-alert admin-auth-alert--danger" role="alert">
                <div className="cluster-sm">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>{activeError}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={isSubmitting || isConfigError}
            >
              <LogIn size={18} aria-hidden="true" />
              <span>
                {isSubmitting ? 'جارٍ تسجيل الدخول والتحقق...' : 'دخول لوحة الإدارة'}
              </span>
            </button>
          </form>
        )}

        <div className="admin-auth-footer">
          <p className="text-xs text-muted">
            تُدار المصادقة عبر Supabase Auth مع التحقق الفعلي من سياسات RLS في قاعدة
            البيانات.
          </p>
          <Link to="/" className="btn btn-ghost btn-sm">
            <ArrowRight size={15} aria-hidden="true" />
            <span>العودة إلى واجهة المتجر</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
