import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  MessageCircle,
  Truck,
} from 'lucide-react';
import { STORE_CONTACT } from '@shared/config/brand';
import { formatCurrency } from '@services/catalog/productModel';
import { ProductMedia } from '@storefront/components/ProductMedia';
import { useCart } from '@storefront/context/CartContext';
import {
  buildWhatsAppOrderUrl,
  clearWhatsAppCustomerDraft,
  loadWhatsAppCustomerDraft,
  saveWhatsAppCustomerDraft,
} from '@services/whatsapp/whatsappService';
import './CartPage.css';

/**
 * صفحة سلة المشتريات (/cart)
 * تعرض العناصر، الخيارات المحددة، أسعار الوحدات، التحكم بالكمية، الإجمالي، وحالة السلة الفارغة.
 */
export function CartPage() {
  const {
    items,
    totalItems,
    uniqueItemsCount,
    subtotal,
    totalSavings,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [checkoutNotice, setCheckoutNotice] = useState('');
  const [customerDraft, setCustomerDraft] = useState(() => loadWhatsAppCustomerDraft());
  const isInitialDraftMountRef = useRef(true);

  useEffect(() => {
    if (isInitialDraftMountRef.current) {
      isInitialDraftMountRef.current = false;
      return;
    }
    saveWhatsAppCustomerDraft(customerDraft);
  }, [customerDraft]);

  const primaryCurrency = items[0]?.currency || 'ج.م';

  const hasAnyCustomerDraft = Boolean(
    customerDraft.customerName.trim() ||
      customerDraft.customerPhone.trim() ||
      customerDraft.governorate.trim() ||
      customerDraft.address.trim() ||
      customerDraft.additions.trim() ||
      customerDraft.notes.trim()
  );

  const handleCustomerFieldChange = (field, value) => {
    setCustomerDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleResetCustomerDraft = () => {
    setCustomerDraft(clearWhatsAppCustomerDraft());
  };

  const whatsappOrderUrl = useMemo(
    () =>
      buildWhatsAppOrderUrl({
        items,
        totals: {
          totalItems,
          subtotal,
          totalSavings,
          currency: primaryCurrency,
        },
        customer: customerDraft,
        extras: customerDraft.additions,
        pagePath: '/cart',
      }),
    [items, totalItems, subtotal, totalSavings, primaryCurrency, customerDraft]
  );

  const handleCheckoutPlaceholder = () => {
    setCheckoutNotice(
      'صفحة إتمام الطلب وطرق الدفع (الدفع عند الاستلام، InstaPay، والعربون) سيتم ربطها في المرحلة القادمة.'
    );
  };

  return (
    <>
      <section className="cart-hero">
        <div className="container">
          <nav className="cart-breadcrumbs" aria-label="مسار الصفحة">
            <Link to="/">الرئيسية</Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <span>سلة المشتريات</span>
          </nav>

          <div className="cart-header-row">
            <div className="stack-sm">
              <h1>سلة المشتريات</h1>
              <p className="text-sm text-secondary font-tabular">
                {items.length > 0
                  ? `لديك ${totalItems} قطعة (${uniqueItemsCount} صنف) في سلتك حاليًا.`
                  : 'استعرض سلة مشترياتك وعدّل الكميات قبل إتمام الطلب.'}
              </p>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearCart}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>إفراغ السلة</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="section cart-section">
        <div className="container">
          {items.length === 0 ? (
            <div className="cart-empty container-narrow">
              <span className="cart-empty__icon">
                <ShoppingBag size={32} aria-hidden="true" />
              </span>
              <h2>سلة المشتريات فارغة حاليًا</h2>
              <p className="cart-empty__desc">
                لم تقم بإضافة أي منتجات إلى سلة المشتريات بعد. تصفح أقسام بن تهامة
                واختر ما يناسب ذوقك من التوليفات والبن الصافي والأدوات.
              </p>
              <div className="cluster">
                <Link to="/products" className="btn btn-primary btn-lg">
                  <span>تصفح المنتجات</span>
                  <ArrowLeft size={18} aria-hidden="true" />
                </Link>
                <a
                  href={whatsappOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn cart-whatsapp-btn btn-lg"
                  data-testid="cart-empty-whatsapp-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>اطلب عبر واتساب</span>
                </a>
                <Link to="/" className="btn btn-secondary btn-lg">
                  <ArrowRight size={18} aria-hidden="true" />
                  <span>العودة للرئيسية</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-main-col stack-lg">
                {/* قائمة عناصر السلة */}
                <div className="cart-items" role="list" aria-label="المنتجات في السلة">
                {items.map((item) => {
                  const lineTotal = item.unitPrice * item.quantity;
                  const atMaxStock =
                    item.maxStock !== null && item.quantity >= item.maxStock;

                  return (
                    <article key={item.cartKey} className="cart-item" role="listitem">
                      <Link
                        to={`/product/${item.slug}`}
                        className="cart-item__media"
                        aria-label={item.name}
                      >
                        <ProductMedia
                          imageUrl={item.imageUrl || ''}
                          imageCrop={item.imageCrop || null}
                          imageFit={item.imageFit || (item.imageCrop ? 'contain' : 'cover')}
                          productName={item.name}
                          subtitle={item.categoryName || ''}
                          imgClassName="cart-item__img"
                          loading="eager"
                        />
                      </Link>

                      <div className="cart-item__body">
                        <div className="cart-item__top">
                          <div className="stack-sm">
                            <Link
                              to={`/product/${item.slug}`}
                              className="cart-item__title"
                            >
                              {item.name}
                            </Link>

                            <div className="cart-item__meta">
                              {item.categoryName &&
                                (item.categorySlug ? (
                                  <Link
                                    to={`/category/${item.categorySlug}`}
                                    className="badge badge-warm"
                                  >
                                    {item.categoryName}
                                  </Link>
                                ) : (
                                  <span className="badge badge-warm">
                                    {item.categoryName}
                                  </span>
                                ))}

                              {item.variantLabel && (
                                <span className="badge badge-gold">
                                  {item.optionLabel ? `${item.optionLabel}: ` : ''}
                                  {item.variantLabel}
                                </span>
                              )}

                              {item.maxStock !== null && (
                                <span className="text-xs text-muted font-tabular">
                                  المتاح بالمخزون: {item.maxStock}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="cart-remove-btn"
                            onClick={() => removeItem(item.cartKey)}
                            aria-label={`حذف ${item.name} من السلة`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>حذف</span>
                          </button>
                        </div>

                        <div className="cart-item__unit-price">
                          <span>سعر الوحدة: </span>
                          <strong>
                            {formatCurrency(item.unitPrice, item.currency)}
                          </strong>
                          {Boolean(
                            item.compareAtPrice && item.compareAtPrice > item.unitPrice
                          ) && (
                            <span className="cart-item__compare">
                              {formatCurrency(item.compareAtPrice, item.currency)}
                            </span>
                          )}
                        </div>

                        <div className="cart-item__controls">
                          <div className="cart-qty" aria-label={`الكمية من ${item.name}`}>
                            <button
                              type="button"
                              className="cart-qty__btn"
                              disabled={item.quantity <= 1}
                              onClick={() =>
                                updateQuantity(item.cartKey, item.quantity - 1)
                              }
                              aria-label="تقليل الكمية"
                            >
                              <Minus size={15} />
                            </button>
                            <span className="cart-qty__val">{item.quantity}</span>
                            <button
                              type="button"
                              className="cart-qty__btn"
                              disabled={atMaxStock}
                              onClick={() =>
                                updateQuantity(item.cartKey, item.quantity + 1)
                              }
                              aria-label="زيادة الكمية"
                            >
                              <Plus size={15} />
                            </button>
                          </div>

                          <div className="cart-item__totals">
                            <span className="text-xs text-muted">الإجمالي</span>
                            <span className="cart-item__line-total">
                              {formatCurrency(lineTotal, item.currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
                </div>

                {/* بيانات التوصيل والإضافات الاختيارية لطلب واتساب */}
                <section
                  className="cart-whatsapp-panel"
                  aria-labelledby="cart-whatsapp-panel-title"
                >
                  <div className="cart-whatsapp-panel__head">
                    <div className="cluster-sm">
                      <span className="cart-whatsapp-panel__icon" aria-hidden="true">
                        <Truck size={18} />
                      </span>
                      <div>
                        <h2 id="cart-whatsapp-panel-title" className="cart-whatsapp-panel__title">
                          بيانات العميل والتوصيل والإضافات (اختياري للطلب عبر واتساب)
                        </h2>
                        <p className="cart-whatsapp-panel__subtitle">
                          تُضاف هذه التفاصيل تلقائيًا مع المنتجات والأوزان والأسعار عند الطلب عبر واتساب.
                        </p>
                      </div>
                    </div>

                    {hasAnyCustomerDraft && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={handleResetCustomerDraft}
                      >
                        مسح البيانات
                      </button>
                    )}
                  </div>

                  <div className="cart-whatsapp-form">
                    <div className="cart-whatsapp-field">
                      <label htmlFor="wa-customer-name">اسم العميل</label>
                      <input
                        id="wa-customer-name"
                        name="customerName"
                        type="text"
                        autoComplete="name"
                        className="input-field"
                        placeholder="مثال: أحمد محمود"
                        value={customerDraft.customerName}
                        onChange={(e) => handleCustomerFieldChange('customerName', e.target.value)}
                      />
                    </div>

                    <div className="cart-whatsapp-field">
                      <label htmlFor="wa-customer-phone">رقم الهاتف</label>
                      <input
                        id="wa-customer-phone"
                        name="customerPhone"
                        type="tel"
                        dir="ltr"
                        autoComplete="tel"
                        className="input-field"
                        placeholder="01xxxxxxxxx"
                        value={customerDraft.customerPhone}
                        onChange={(e) => handleCustomerFieldChange('customerPhone', e.target.value)}
                      />
                    </div>

                    <div className="cart-whatsapp-field">
                      <label htmlFor="wa-customer-governorate">المحافظة / المدينة</label>
                      <input
                        id="wa-customer-governorate"
                        name="governorate"
                        type="text"
                        autoComplete="address-level1"
                        className="input-field"
                        placeholder="مثال: القاهرة / الجيزة"
                        value={customerDraft.governorate}
                        onChange={(e) => handleCustomerFieldChange('governorate', e.target.value)}
                      />
                    </div>

                    <div className="cart-whatsapp-field">
                      <label htmlFor="wa-customer-address">العنوان بالتفصيل</label>
                      <input
                        id="wa-customer-address"
                        name="address"
                        type="text"
                        autoComplete="street-address"
                        className="input-field"
                        placeholder="الشارع، رقم العمارة، الدور..."
                        value={customerDraft.address}
                        onChange={(e) => handleCustomerFieldChange('address', e.target.value)}
                      />
                    </div>

                    <div className="cart-whatsapp-field cart-whatsapp-field--full">
                      <label htmlFor="wa-customer-additions">الإضافات أو التجهيز المطلوب</label>
                      <input
                        id="wa-customer-additions"
                        name="additions"
                        type="text"
                        autoComplete="off"
                        className="input-field"
                        placeholder="مثال: تحويجة زيادة هيل، طحن وسط للإسبريسو، تغليف هدية..."
                        value={customerDraft.additions}
                        onChange={(e) => handleCustomerFieldChange('additions', e.target.value)}
                      />
                    </div>

                    <div className="cart-whatsapp-field cart-whatsapp-field--full">
                      <label htmlFor="wa-customer-notes">ملاحظات التوصيل</label>
                      <textarea
                        id="wa-customer-notes"
                        name="notes"
                        rows={2}
                        autoComplete="off"
                        className="input-field cart-whatsapp-textarea"
                        placeholder="مواعيد التوصيل المفضلة أو أي تعليمات إضافية..."
                        value={customerDraft.notes}
                        onChange={(e) => handleCustomerFieldChange('notes', e.target.value)}
                      />
                    </div>
                  </div>
                </section>
              </div>

              {/* ملخص الطلب */}
              <aside className="cart-summary" aria-label="ملخص السلة">
                <h2 style={{ fontSize: 'var(--text-xl)' }}>ملخص سلة المشتريات</h2>

                <div className="cart-summary__row">
                  <span>عدد المنتجات</span>
                  <strong className="font-tabular">{totalItems} قطعة</strong>
                </div>

                {totalSavings > 0 && (
                  <div className="cart-summary__row">
                    <span>إجمالي التوفير</span>
                    <strong className="font-tabular" style={{ color: 'var(--color-success)' }}>
                      {formatCurrency(totalSavings, primaryCurrency)}
                    </strong>
                  </div>
                )}

                <div className="cart-summary__total-row">
                  <span className="cart-summary__total-label">إجمالي قيمة المنتجات</span>
                  <span className="cart-summary__total-value">
                    {formatCurrency(subtotal, primaryCurrency)}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-lg w-full"
                  onClick={handleCheckoutPlaceholder}
                >
                  <span>متابعة إتمام الطلب</span>
                  <ArrowLeft size={18} aria-hidden="true" />
                </button>

                {checkoutNotice && (
                  <div className="cart-checkout-notice" role="status">
                    {checkoutNotice}
                  </div>
                )}

                <a
                  href={whatsappOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-lg w-full cart-whatsapp-btn"
                  data-testid="cart-whatsapp-order-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>اطلب عبر واتساب</span>
                </a>

                <p className="cart-whatsapp-caption">
                  إرسال الطلب تلقائيًا ببيانات السلة والإضافات إلى رقم{' '}
                  <strong dir="ltr">{STORE_CONTACT.phoneLocal}</strong>
                </p>

                <Link to="/products" className="btn btn-secondary w-full">
                  <span>متابعة التسوق</span>
                </Link>

                <div className="cluster-sm text-xs text-muted" style={{ justifyContent: 'center' }}>
                  <ShieldCheck size={14} color="var(--color-gold-700)" aria-hidden="true" />
                  <span>تحفظ سلة المشتريات تلقائيًا على جهازك</span>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
