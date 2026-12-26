import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, MessageCircle, Minus, Plus, X } from 'lucide-react';
import { STORE_CONTACT } from '@shared/config/brand';
import {
  formatCurrency,
  getOptionLabel,
  resolveProductSelection,
} from '@services/catalog/productModel';
import {
  buildDirectBuyWhatsAppUrl,
  loadWhatsAppCustomerDraft,
  validateDirectBuySelection,
} from '@services/whatsapp/whatsappService';
import { ProductMedia } from './ProductMedia';
import './QuickBuyModal.css';

/**
 * نافذة الشراء السريع المباشر عبر واتساب من بطاقة المنتج:
 * تتيح للعميل اختيار الوزن/الخيار والكمية والتحقق من التوفر والسعر ثم الانتقال مباشرةً لواتساب برسالة جاهزة دون المرور بالسلة أو الإرسال التلقائي.
 */
export function QuickBuyModal({ product, isOpen, onClose }) {
  const location = useLocation();
  const initialSelection = useMemo(() => resolveProductSelection(product), [product]);
  const [selectedVariantId, setSelectedVariantId] = useState(
    initialSelection?.selectedVariant?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const nextSel = resolveProductSelection(product);
    setSelectedVariantId(nextSel?.selectedVariant?.id ?? null);
    setQuantity(1);
    return undefined;
  }, [isOpen, product]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current?.();
      }
    };

    const previousOverflow =
      typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = previousOverflow;
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, [isOpen]);

  const selection = useMemo(
    () => resolveProductSelection(product, selectedVariantId),
    [product, selectedVariantId]
  );

  const optionLabel = useMemo(() => getOptionLabel(product), [product]);

  const validation = useMemo(
    () =>
      validateDirectBuySelection({
        product,
        variant: selection?.selectedVariant || null,
        quantity,
      }),
    [product, selection?.selectedVariant, quantity]
  );

  const directBuyUrl = useMemo(() => {
    if (!validation.valid) return '';
    const customerDraft = loadWhatsAppCustomerDraft();
    const pagePath = `${location?.pathname || '/'}${location?.search || ''}`;
    return buildDirectBuyWhatsAppUrl({
      product,
      variant: selection?.selectedVariant || null,
      quantity,
      customer: customerDraft,
      extras: customerDraft.additions,
      pagePath,
    });
  }, [validation.valid, product, selection?.selectedVariant, quantity, location?.pathname, location?.search]);

  if (!isOpen || !product) return null;

  const { stockMeta } = selection || { stockMeta: { available: false, maxQuantity: 0, label: 'غير متوفر', tone: 'danger' } };
  const primaryImage = product.images?.[0] || null;
  const maxAllowed = Math.max(1, stockMeta?.maxQuantity || 99);

  const handleSelectVariant = (variant) => {
    setSelectedVariantId(variant.id);
    const nextMax = Math.max(1, variant.stock ?? 99);
    setQuantity((prev) => Math.max(1, Math.min(prev, nextMax)));
  };

  const modalContent = (
    <div
      className="quick-buy-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`شراء مباشر: ${product.name}`}
      data-testid="quick-buy-modal"
      onClick={() => onClose?.()}
    >
      <div className="quick-buy-panel" onClick={(event) => event.stopPropagation()}>
        <div className="quick-buy-head">
          <h2 className="quick-buy-head__title">اشتري الآن عبر واتساب</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onClose?.()}
            aria-label="إغلاق نافذة الشراء السريع"
          >
            <X size={18} />
          </button>
        </div>

        <div className="quick-buy-body">
          <div className="quick-buy-product">
            <div className="quick-buy-product__media">
              <ProductMedia
                imageUrl={primaryImage?.url || product.imageUrl}
                imageCrop={product.imageCrop}
                imageFit={product.imageFit}
                productName={product.name}
                subtitle={product.categoryName || ''}
                imgClassName="quick-buy-product__img"
                loading="eager"
              />
            </div>

            <div className="quick-buy-product__info">
              <h3 className="quick-buy-product__name">{product.name}</h3>
              <div className="cluster-sm">
                {product.categoryName && (
                  <span className="badge badge-warm">{product.categoryName}</span>
                )}
                <span className={`badge badge-${stockMeta.tone}`}>{stockMeta.label}</span>
              </div>
            </div>
          </div>

          {product.variants?.length > 0 && (
            <div className="quick-buy-group">
              <span className="quick-buy-group__label">
                اختر {optionLabel || 'الخيار'}:
              </span>
              <div
                className="quick-buy-variants"
                role="group"
                aria-label={`اختيار ${optionLabel || 'الخيار'}`}
              >
                {product.variants.map((variant) => {
                  const isActive = selection?.selectedVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      className={`quick-buy-variant-btn ${
                        isActive ? 'quick-buy-variant-btn--active' : ''
                      }`}
                      onClick={() => handleSelectVariant(variant)}
                      aria-pressed={isActive}
                    >
                      <span className="quick-buy-variant-btn__title">{variant.label}</span>
                      <span className="quick-buy-variant-btn__price">
                        {formatCurrency(variant.price, product.currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        <div className="quick-buy-foot">
          <div className="quick-buy-qty-row">
            <span className="quick-buy-group__label">الكمية:</span>
            <div className="quick-buy-qty" aria-label="اختيار الكمية للشراء المباشر">
              <button
                type="button"
                className="quick-buy-qty__btn"
                disabled={!stockMeta.available || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="تقليل الكمية"
              >
                <Minus size={16} />
              </button>
              <span className="quick-buy-qty__val" data-testid="quick-buy-qty-val">
                {quantity}
              </span>
              <button
                type="button"
                className="quick-buy-qty__btn"
                disabled={!stockMeta.available || quantity >= maxAllowed}
                onClick={() => setQuantity((q) => Math.min(maxAllowed, q + 1))}
                aria-label="زيادة الكمية"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {validation.valid ? (
            <div className="quick-buy-summary">
              {selection?.selectedVariant?.label && (
                <div className="quick-buy-summary__row">
                  <span>{optionLabel || 'الخيار'} المختار</span>
                  <strong>{selection.selectedVariant.label}</strong>
                </div>
              )}
              <div className="quick-buy-summary__row">
                <span>سعر الوحدة</span>
                <strong className="font-tabular">
                  {formatCurrency(validation.unitPrice, product.currency)}
                </strong>
              </div>
              <div className="quick-buy-summary__total">
                <span>الإجمالي التقديري</span>
                <span className="quick-buy-summary__total-val" data-testid="quick-buy-total">
                  {formatCurrency(validation.lineTotal, product.currency)}
                </span>
              </div>
            </div>
          ) : (
            <div className="quick-buy-alert" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{validation.error}</span>
            </div>
          )}

          {validation.valid ? (
            <a
              href={directBuyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-lg w-full quick-buy-wa-btn"
              data-testid="quick-buy-whatsapp-btn"
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>متابعة الشراء عبر واتساب</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="btn btn-primary btn-lg w-full"
              data-testid="quick-buy-whatsapp-btn"
            >
              <span>غير متاح للطلب حاليًا</span>
            </button>
          )}

          <p className="quick-buy-caption">
            يُفتح واتساب برسالة مجهزة دون إرسال تلقائي على{' '}
            <strong dir="ltr">{STORE_CONTACT.phoneLocal}</strong>
          </p>

          <Link
            to={`/product/${product.slug}`}
            className="btn btn-ghost btn-sm w-full"
            onClick={() => onClose?.()}
          >
            عرض صفحة تفاصيل المنتج الكاملة
          </Link>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
