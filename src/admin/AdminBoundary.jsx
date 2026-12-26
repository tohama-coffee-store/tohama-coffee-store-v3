import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, LogOut, Lock, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '@shared/components/BrandLogo';
import { useOptionalAuth } from '@admin/context/AuthContext';
import '@admin/pages/AdminLoginPage.css';

/**
 * حدود لوحة الإدارة المحمية (المرحلة الثالثة: المصادقة والصلاحيات).
 * تخضع جميع مساراتها لحماية ProtectedRoute ولا تنفذ عمليات تعديل المنتجات أو الطلبات في هذه المرحلة.
 */
export function AdminBoundary() {
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const adminEmail = auth?.adminRecord?.email || auth?.user?.email || '';

  const handleLogout = async () => {
    if (!auth?.signOut) return;
    await auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="container admin-topbar__inner">
          <div className="admin-topbar__meta">
            <Link to="/admin" aria-label="بوابة إدارة بن تهامة">
              <BrandLogo size="sm" showSince />
            </Link>
            <span className="badge badge-gold">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>منطقة الإدارة المفصولة</span>
            </span>
          </div>

          <div className="admin-topbar__meta">
            {adminEmail && (
              <span className="badge badge-warm font-latin" dir="ltr">
                {adminEmail}
              </span>
            )}

            <Link to="/" className="btn btn-secondary btn-sm">
              <ArrowRight size={15} aria-hidden="true" />
              <span>العودة إلى واجهة المتجر</span>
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
      </header>

      <main className="admin-shell__main">
        <section className="admin-auth-card admin-auth-card--wide">
          <span className="badge badge-success">
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>جلسة أدمن موثقة من store_admins</span>
          </span>

          <h1>لوحة تحكم بن تهامة – محمية وجاهزة للتشغيل</h1>

          <p className="text-sm text-secondary">
            تم التحقق من هويتك وصلاحياتك عبر{' '}
            <strong className="font-latin">Supabase Auth</strong> وجدول{' '}
            <code className="font-latin">store_admins</code> بنجاح. جميع عمليات
            المنتجات والتصنيفات والطلبات محمية بسياسات RLS وسيتم ربطها في المرحلة
            الرابعة.
          </p>

          <div className="admin-auth-alert admin-auth-alert--gold">
            <div className="cluster-sm">
              <Lock size={15} aria-hidden="true" />
              <strong>ملخص الحماية المفعّلة</strong>
            </div>
            <span>
              • منع الوصول المباشر دون جلسة صالحة إلى مسارات{' '}
              <code className="font-latin">/admin/*</code>.
            </span>
            <span>
              • منع أي مستخدم مسجل غير مدرج في{' '}
              <code className="font-latin">store_admins</code> من دخول الإدارة.
            </span>
            <span>
              • استعادة الجلسة تلقائيًا عند إعادة التحميل والتحقق الفعلي من صلاحية JWT.
            </span>
          </div>

          <div className="cluster" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn btn-primary">
              <ArrowRight size={16} aria-hidden="true" />
              <span>تصفح واجهة المتجر</span>
            </Link>
            {auth && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void handleLogout()}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
