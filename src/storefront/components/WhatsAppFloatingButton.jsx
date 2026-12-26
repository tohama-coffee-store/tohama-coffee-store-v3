import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { STORE_CONTACT } from '@shared/config/brand';
import { useCart } from '@storefront/context/CartContext';
import {
  buildWhatsAppOrderUrl,
  loadWhatsAppCustomerDraft,
  WHATSAPP_DRAFT_UPDATED_EVENT,
} from '@services/whatsapp/whatsappService';
import './WhatsAppFloatingButton.css';

function WhatsAppBrandIcon({ size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="wa-float-btn__svg"
    >
      <path
        fill="currentColor"
        d="M12.04 2C6.51 2 2 6.46 2 11.96c0 1.94.56 3.83 1.62 5.45L2.5 22l4.74-1.24a10.04 10.04 0 0 0 4.8 1.22h.01c5.52 0 10.02-4.46 10.02-9.96A9.97 9.97 0 0 0 12.04 2Zm5.84 14.12c-.25.7-1.45 1.33-2 1.41-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.6-.37.8-.37.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.61.86 2.09.94 2.24.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.63.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.37 2.45 1.52.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.67-.15.28.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.17 1.43Z"
      />
    </svg>
  );
}

export function WhatsAppFloatingButton() {
  const location = useLocation();
  const isCartPage = location?.pathname === '/cart';
  const { items, totalItems, subtotal, totalSavings } = useCart();
  const [customerDraft, setCustomerDraft] = useState(() => loadWhatsAppCustomerDraft());

  useEffect(() => {
    const syncDraft = () => {
      setCustomerDraft(loadWhatsAppCustomerDraft());
    };

    if (typeof window === 'undefined') return undefined;

    window.addEventListener(WHATSAPP_DRAFT_UPDATED_EVENT, syncDraft);
    window.addEventListener('storage', syncDraft);
    return () => {
      window.removeEventListener(WHATSAPP_DRAFT_UPDATED_EVENT, syncDraft);
      window.removeEventListener('storage', syncDraft);
    };
  }, []);

  const whatsappHref = useMemo(() => {
    const pagePath = `${location?.pathname || '/'}${location?.search || ''}`;
    return buildWhatsAppOrderUrl({
      items,
      totals: {
        totalItems,
        subtotal,
        totalSavings,
        currency: items[0]?.currency,
      },
      customer: customerDraft,
      extras: customerDraft.additions,
      pagePath,
    });
  }, [items, totalItems, subtotal, totalSavings, customerDraft, location?.pathname, location?.search]);

  const ariaLabel =
    totalItems > 0
      ? `اطلب عبر واتساب الآن (${totalItems} منتجات في السلة) على الرقم ${STORE_CONTACT.phoneLocal}`
      : `تواصل واطلب عبر واتساب على الرقم ${STORE_CONTACT.phoneLocal}`;

  return (
    <div
      className={`wa-float-dock${isCartPage ? ' wa-float-dock--cart' : ''}`}
      aria-label="الطلب السريع عبر واتساب"
    >
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-float-btn"
        data-testid="whatsapp-floating-button"
        aria-label={ariaLabel}
        title={`واتساب بن تهامة: ${STORE_CONTACT.phoneLocal}`}
      >
        <span className="wa-float-btn__icon-wrap">
          <WhatsAppBrandIcon size={22} />
          {totalItems > 0 && (
            <span className="wa-float-btn__count" aria-hidden="true">
              {totalItems}
            </span>
          )}
        </span>

        <span className="wa-float-btn__text-group">
          <span className="wa-float-btn__label">اطلب عبر واتساب</span>
          <span className="wa-float-btn__phone" dir="ltr">
            {STORE_CONTACT.phoneLocal}
          </span>
        </span>
      </a>
    </div>
  );
}
