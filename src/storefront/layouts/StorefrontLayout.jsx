import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { StoreHeader } from '@storefront/components/StoreHeader';
import { StoreFooter } from '@storefront/components/StoreFooter';
import { MobileBottomNav } from '@storefront/components/MobileBottomNav';
import { WhatsAppFloatingButton } from '@storefront/components/WhatsAppFloatingButton';
import { useCart } from '@storefront/context/CartContext';
import { catalogService } from '@services/catalog/catalogService';
import './StorefrontLayout.css';

/**
 * الهيكل الرئيسي لواجهة متجر العملاء (Storefront Shell)
 * مفصول تمامًا عن لوحة الإدارة والخدمات وقاعدة البيانات.
 */
export function StorefrontLayout() {
  const location = useLocation();
  const { totalItems, feedback, clearFeedback } = useCart();
  const [actionBanner, setActionBanner] = useState('');
  const [categories, setCategories] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    if (!location.hash) {
      if (typeof window.scrollTo === 'function') {
        try {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch {
          window.scrollTo(0, 0);
        }
      }
      return undefined;
    }

    const targetId = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!targetId) return undefined;

    const scrollToTarget = () => {
      const targetEl = document.getElementById(targetId);
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return true;
      }
      return false;
    };

    if (scrollToTarget()) return undefined;
    const timerId = window.setTimeout(scrollToTarget, 80);
    return () => window.clearTimeout(timerId);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    let isMounted = true;
    catalogService
      .getCategories()
      .then((rows) => {
        if (isMounted && Array.isArray(rows)) {
          setCategories(rows);
        }
      })
      .catch(() => {
        // يُترك السقوط التلقائي للأقسام المحلية في الهيدر عند تعذر الجلب
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (
      feedback?.persistent &&
      feedback.pathname &&
      location.pathname !== feedback.pathname
    ) {
      clearFeedback();
    }
  }, [location.pathname, feedback, clearFeedback]);

  const isInlinePdpFeedback =
    feedback?.source === 'pdp' &&
    Boolean(feedback?.productId) &&
    location.pathname.startsWith('/product/');

  const handleUnavailableFeatureNotice = (featureKey) => {
    if (featureKey === 'account') {
      setActionBanner(
        'صفحة حساب العميل قيد التجهيز وستتوفر قريبًا؛ يمكنك إتمام الطلب مباشرة عبر السلة أو زر واتساب دون تسجيل دخول.'
      );
      return;
    }
    setActionBanner(
      'صفحة قائمة المفضلة الموحّدة قيد التجهيز وستتوفر قريبًا؛ يمكنك حفظ مشترياتك مباشرة داخل سلة المشتريات.'
    );
  };

  return (
    <div className="store-shell">
      <StoreHeader
        categories={categories}
        cartCount={totalItems}
        wishlistCount={0}
        onAccountClick={() => handleUnavailableFeatureNotice('account')}
        onWishlistClick={() => handleUnavailableFeatureNotice('wishlist')}
        isDrawerOpen={isDrawerOpen}
        onDrawerOpenChange={setIsDrawerOpen}
      />

      {feedback && !isInlinePdpFeedback && (
        <div
          className={`store-cart-toast store-cart-toast--${feedback.type || 'success'}`}
          role="status"
          aria-live="polite"
        >
          <div className="container store-cart-toast__inner">
            <div className="cluster-sm">
              {feedback.type === 'success' ? (
                <CheckCircle2 size={16} aria-hidden="true" />
              ) : (
                <AlertTriangle size={16} aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>

            <div className="cluster-sm">
              <Link
                to="/cart"
                className="btn btn-primary btn-sm"
                onClick={clearFeedback}
              >
                عرض السلة ({totalItems})
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearFeedback}
                aria-label="إغلاق إشعار السلة"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {actionBanner && (
        <div className="store-action-notice" role="status">
          <div className="container store-action-notice__inner">
            <span>{actionBanner}</span>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setActionBanner('')}
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      <main className="store-main">
        <Outlet />
      </main>

      <StoreFooter />
      <MobileBottomNav
        cartCount={totalItems}
        onOpenCategories={() => setIsDrawerOpen(true)}
        onAccountClick={() => handleUnavailableFeatureNotice('account')}
      />
      <WhatsAppFloatingButton />
    </div>
  );
}
