import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  Star,
  Truck,
  ShieldCheck,
  Database,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  X,
  MessageCircle,
} from 'lucide-react';
import { STORE_CONTACT } from '@shared/config/brand';
import { catalogService } from '@services/catalog/catalogService';
import {
  formatCurrency,
  getOptionLabel,
  resolveProductSelection,
} from '@services/catalog/productModel';
import { findSimilarProducts } from '@services/catalog/productFilters';
import {
  buildDirectBuyWhatsAppUrl,
  loadWhatsAppCustomerDraft,
  validateDirectBuySelection,
  WHATSAPP_DRAFT_UPDATED_EVENT,
} from '@services/whatsapp/whatsappService';
import { ProductGallery } from '@storefront/components/ProductGallery';
import { ProductSpecs } from '@storefront/components/ProductSpecs';
import { ProductCard } from '@storefront/components/ProductCard';
import { SectionHeader } from '@storefront/components/SectionHeader';
import { useCart } from '@storefront/context/CartContext';
import './ProductDetailPage.css';

/**
 * صفحة تفاصيل المنتج المستقلة
 * تعرض بيانات المنتج الحقيقي من Supabase (الصور، الأوزان/الأحجام/القطع، الأسعار، الوصف، والمواصفات).
 */
export function ProductDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const { addToCart, feedback, clearFeedback, totalItems } = useCart();

  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [customerDraft, setCustomerDraft] = useState(() => loadWhatsAppCustomerDraft());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncDraft = () => setCustomerDraft(loadWhatsAppCustomerDraft());
    window.addEventListener(WHATSAPP_DRAFT_UPDATED_EVENT, syncDraft);
    window.addEventListener('storage', syncDraft);
    return () => {
      window.removeEventListener(WHATSAPP_DRAFT_UPDATED_EVENT, syncDraft);
      window.removeEventListener('storage', syncDraft);
    };
  }, []);

  const loadProductData = useCallback(
    async (forceRefresh = false) => {
      setIsLoading(true);
      setLoadError('');
      setSelectedVariantId(null);
      setQuantity(1);
      setIsWishlisted(false);

      try {
        const [foundProduct, productsList] = await Promise.all([
          catalogService.getProductBySlug(slug, { forceRefresh }),
          catalogService.getProducts({ forceRefresh }),
        ]);
        setProduct(foundProduct);
        setAllProducts(productsList);
        if (foundProduct?.variants?.length > 0) {
          const initialSelection = resolveProductSelection(foundProduct);
          setSelectedVariantId(
            initialSelection?.selectedVariant?.id ?? foundProduct.variants[0].id
          );
        }
      } catch (err) {
        setLoadError(
          err?.message || 'تعذر تحميل تفاصيل المنتج من قاعدة البيانات حاليًا.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setLoadError('');
    setSelectedVariantId(null);
    setQuantity(1);
    setIsWishlisted(false);

    Promise.all([
      catalogService.getProductBySlug(slug),
      catalogService.getProducts(),
    ])
      .then(([foundProduct, productsList]) => {
        if (!isMounted) return;
        setProduct(foundProduct);
        setAllProducts(productsList);
        if (foundProduct?.variants?.length > 0) {
          const initialSelection = resolveProductSelection(foundProduct);
          setSelectedVariantId(
            initialSelection?.selectedVariant?.id ?? foundProduct.variants[0].id
          );
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(
          err?.message || 'تعذر تحميل تفاصيل المنتج من قاعدة البيانات حاليًا.'
        );
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const selection = useMemo(
    () => resolveProductSelection(product, selectedVariantId),
    [product, selectedVariantId]
  );

  const similarProducts = useMemo(
    () => findSimilarProducts(product, allProducts, 4),
    [product, allProducts]
  );

  const optionLabel = useMemo(() => getOptionLabel(product), [product]);

  const handleSelectVariant = (variant) => {
    setSelectedVariantId(variant.id);
    const nextMax = variant.stock ?? 99;
    setQuantity((prev) => Math.max(1, Math.min(prev, Math.max(1, nextMax))));
  };

  const handleAddToCart = () => {
    if (!product || !selection?.stockMeta?.available) return;
    addToCart(product, selection.selectedVariant, quantity, {
      source: 'pdp',
      persistent: true,
      pathname: location.pathname,
    });
  };

  const handleToggleWishlist = () => {
    setIsWishlisted((prev) => !prev);
  };

  if (isLoading) {
    return (
      <section className="pdp-shell" aria-label="جاري تحميل تفاصيل المنتج">
        <div className="container pdp-grid">
          <div className="skeleton-box" style={{ height: '380px' }} />
          <div className="skeleton-box" style={{ height: '380px' }} />
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="pdp-shell">
        <div className="container container-narrow">
          <div className="pdp-ready-card" role="alert">
            <span className="catalog-empty__icon">
              <AlertTriangle size={26} aria-hidden="true" />
            </span>
            <h1>تعذر تحميل بيانات المنتج</h1>
            <p className="text-sm text-secondary" style={{ maxWidth: '58ch' }}>
              {loadError}
            </p>
            <div className="cluster">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => loadProductData(true)}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>إعادة المحاولة</span>
              </button>
              <Link to="/products" className="btn btn-secondary">
                <span>تصفح جميع المنتجات</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="pdp-shell">
        <div className="container container-narrow">
          <nav className="pdp-breadcrumbs" aria-label="مسار الصفحة">
            <Link to="/">الرئيسية</Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <Link to="/products">جميع المنتجات</Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <span>المنتج غير موجود</span>
          </nav>

          <div className="pdp-ready-card">
            <span className="catalog-empty__icon">
              <Database size={26} aria-hidden="true" />
            </span>

            <h1>لم يتم العثور على هذا المنتج</h1>

            <p className="text-sm text-secondary" style={{ maxWidth: '58ch' }}>
              قد يكون هذا المنتج غير متاح حاليًا أو تم تغيير رابطه. يمكنك استعراض بقية
              منتجات بن تهامة المتوفرة في المتجر.
            </p>

            <div className="cluster">
              <Link to="/products" className="btn btn-primary">
                <span>تصفح صفحة المنتجات</span>
              </Link>
              <Link to="/" className="btn btn-secondary">
                <ArrowRight size={16} aria-hidden="true" />
                <span>العودة للرئيسية</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { selectedVariant, price, compareAtPrice, discountPercent, hasDiscount, sku, stockMeta } =
    selection;
  const directBuyValidation = validateDirectBuySelection({
    product,
    variant: selectedVariant,
    quantity,
  });
  const directBuyUrl = directBuyValidation.valid
    ? buildDirectBuyWhatsAppUrl({
        product,
        variant: selectedVariant,
        quantity,
        customer: customerDraft,
        extras: customerDraft.additions,
        pagePath: `${location.pathname}${location.search || ''}`,
      })
    : '';
  const showPdpFeedback =
    Boolean(feedback) &&
    feedback.source === 'pdp' &&
    String(feedback.productId) === String(product.id);

  return (
    <div className="pdp-shell">
      <div className="container stack-lg">
        {/* مسار التنقل */}
        <nav className="pdp-breadcrumbs" aria-label="مسار الصفحة">
          <Link to="/">الرئيسية</Link>
          <ChevronLeft size={14} aria-hidden="true" />
          <Link to="/products">جميع المنتجات</Link>
          {product.categoryName && (
            <>
              <ChevronLeft size={14} aria-hidden="true" />
              <Link to={`/category/${product.categorySlug}`}>{product.categoryName}</Link>
            </>
          )}
          <ChevronLeft size={14} aria-hidden="true" />
          <span>{product.name}</span>
        </nav>

        {/* معرض الصور + لوحة الشراء والخيارات */}
        <div className="pdp-grid">
          <ProductGallery
            images={product.images}
            imageCrop={product.imageCrop}
            imageFit={product.imageFit}
            productName={product.name}
            subtitle={product.categoryName || product.bag || ''}
            activeVariantImage={selectedVariant?.imageUrl}
          />

          <article className="pdp-info-card">
            <div className="pdp-meta-row">
              {product.categoryName && (
                <Link to={`/category/${product.categorySlug}`} className="badge badge-warm">
                  {product.categoryName}
                </Link>
              )}
              {product.badgeLabel && (
                <span className="badge badge-gold">{product.badgeLabel}</span>
              )}
              <span className={`badge badge-${stockMeta.tone}`}>{stockMeta.label}</span>
            </div>

            <h1>{product.name}</h1>

            {product.shortDescription && (
              <p className="text-sm text-secondary">{product.shortDescription}</p>
            )}

            {product.rating > 0 && (
              <div className="product-card__rating">
                <span className="product-card__stars" aria-hidden="true">
                  <Star size={16} fill="currentColor" />
                </span>
                <strong className="font-tabular">{product.rating.toFixed(1)}</strong>
                {product.reviewCount > 0 && (
                  <span className="text-muted font-tabular">
                    ({product.reviewCount} تقييم)
                  </span>
                )}
              </div>
            )}

            {/* السعر المحدّث ديناميكيًا */}
            <div className="pdp-price-box">
              <div className="pdp-price-row">
                <span className="pdp-price-current">
                  {price !== null ? formatCurrency(price, product.currency) : 'يُحدّد لاحقًا'}
                </span>
                {hasDiscount && compareAtPrice && (
                  <span className="pdp-price-old">
                    {formatCurrency(compareAtPrice, product.currency)}
                  </span>
                )}
                {hasDiscount && (
                  <span className="badge badge-danger font-tabular">
                    وفر {discountPercent}%
                  </span>
                )}
              </div>
              {product.unitType === 'kg' && product.perKg && (
                <span className="text-xs text-secondary">
                  سعر الكيلو الأساسي: {formatCurrency(product.perKg, product.currency)}
                  {product.spicedPerKg
                    ? ` · المحوج: ${formatCurrency(product.spicedPerKg, product.currency)}`
                    : ''}
                </span>
              )}
              {sku && (
                <span className="text-xs text-muted font-latin">SKU: {sku}</span>
              )}
            </div>

            {/* اختيار الوزن / الحجم / السعة / الخيار المناسب */}
            {product.variants?.length > 0 && (
              <div className="pdp-variants">
                <span className="pdp-variants__label">
                  اختر {optionLabel || 'الخيار'}:
                </span>
                <div className="pdp-variants__grid" role="group" aria-label={optionLabel || 'خيارات المنتج'}>
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        className={`pdp-variant-btn ${
                          isSelected ? 'pdp-variant-btn--active' : ''
                        }`}
                        onClick={() => handleSelectVariant(variant)}
                        aria-pressed={isSelected}
                      >
                        <span className="pdp-variant-btn__title">{variant.label}</span>
                        <span className="pdp-variant-btn__price">
                          {formatCurrency(variant.price, product.currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* اختيار الكمية وأزرار السلة والمفضلة */}
            <div className="pdp-purchase-row">
              <div className="pdp-qty" aria-label="اختيار الكمية">
                <button
                  type="button"
                  className="pdp-qty__btn"
                  disabled={!stockMeta.available || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="تقليل الكمية"
                >
                  <Minus size={16} />
                </button>
                <span className="pdp-qty__val">{quantity}</span>
                <button
                  type="button"
                  className="pdp-qty__btn"
                  disabled={!stockMeta.available || quantity >= stockMeta.maxQuantity}
                  onClick={() =>
                    setQuantity((q) => Math.min(stockMeta.maxQuantity, q + 1))
                  }
                  aria-label="زيادة الكمية"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg pdp-cta-main"
                disabled={!stockMeta.available}
                onClick={handleAddToCart}
              >
                <ShoppingBag size={18} aria-hidden="true" />
                <span>{stockMeta.available ? 'إضافة إلى السلة' : 'غير متوفر حاليًا'}</span>
              </button>

              <button
                type="button"
                className="btn btn-outline btn-lg"
                onClick={handleToggleWishlist}
                aria-pressed={isWishlisted}
                aria-label="إضافة إلى المفضلة"
              >
                <Heart
                  size={18}
                  fill={isWishlisted ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>{isWishlisted ? 'في المفضلة' : 'المفضلة'}</span>
              </button>
            </div>

            {directBuyValidation.valid ? (
              <div className="pdp-direct-buy">
                <a
                  href={directBuyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-lg w-full pdp-buy-now-btn"
                  data-testid="pdp-buy-now-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>
                    اشتري الآن عبر واتساب — {formatCurrency(directBuyValidation.lineTotal, product.currency)}
                  </span>
                </a>
                <span className="pdp-direct-buy__hint">
                  طلب مباشر بالوزن والكمية المختارة دون المرور بالسلة · يفتح واتساب على{' '}
                  <strong dir="ltr">{STORE_CONTACT.phoneLocal}</strong> دون إرسال تلقائي
                </span>
              </div>
            ) : (
              <div className="pdp-direct-buy">
                <button
                  type="button"
                  disabled
                  className="btn btn-outline btn-lg w-full"
                  data-testid="pdp-buy-now-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>اشتري الآن غير متاح حاليًا</span>
                </button>
                {directBuyValidation.error && (
                  <span className="pdp-direct-buy__error" role="alert">
                    {directBuyValidation.error}
                  </span>
                )}
              </div>
            )}

            {showPdpFeedback && (
              <div
                className={`store-cart-toast store-cart-toast--${
                  feedback.type || 'success'
                } pdp-cart-toast`}
                role="status"
                aria-live="polite"
                data-testid="pdp-cart-feedback"
              >
                <div className="pdp-cart-toast__content">
                  {feedback.type === 'success' ? (
                    <CheckCircle2
                      size={18}
                      aria-hidden="true"
                      className="pdp-cart-toast__icon"
                    />
                  ) : (
                    <AlertTriangle
                      size={18}
                      aria-hidden="true"
                      className="pdp-cart-toast__icon"
                    />
                  )}
                  <span className="pdp-cart-toast__text">{feedback.text}</span>
                </div>

                <div className="pdp-cart-toast__actions">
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
            )}

            <hr className="divider" />

            <div className="cluster">
              <span className="pdp-trust-item">
                <Truck size={14} color="var(--color-gold-700)" aria-hidden="true" />
                تغليف آمن وشحن منظم
              </span>
              <span className="pdp-trust-item">
                <ShieldCheck size={14} color="var(--color-gold-700)" aria-hidden="true" />
                دفع عند الاستلام و InstaPay
              </span>
            </div>
          </article>
        </div>

        {/* قسم تفاصيل ومواصفات المنتج */}
        <ProductSpecs
          specifications={product.specifications}
          description={product.description}
        />

        {/* قسم منتجات مشابهة */}
        <section aria-label="منتجات مشابهة">
          <SectionHeader
            badge="قد يعجبك أيضًا"
            title="منتجات مشابهة"
            actionLabel="عرض جميع المنتجات"
            actionTo="/products"
          />

          {similarProducts.length > 0 ? (
            <div className="grid-4">
              {similarProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onAddToCart={(prod, variant) => addToCart(prod, variant, 1)}
                />
              ))}
            </div>
          ) : (
            <div className="surface-cream p-6 text-sm text-secondary text-center">
              لا توجد منتجات مشابهة إضافية في هذا القسم حاليًا.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
