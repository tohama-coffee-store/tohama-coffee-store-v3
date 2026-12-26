import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, ShoppingBag, Star } from 'lucide-react';
import {
  formatCurrency,
  getOptionLabel,
  getProductPriceBounds,
  resolveProductSelection,
} from '@services/catalog/productModel';
import { ProductMedia } from './ProductMedia';
import { QuickBuyModal } from './QuickBuyModal';
import './ProductCard.css';

const BADGE_CLASS_MAP = {
  best: 'badge badge-danger',
  featured: 'badge badge-gold',
  new: 'badge badge-warm',
};

/**
 * بطاقة عرض منتج احترافية قابلة لإعادة الاستخدام في صفحات المنتجات والتصنيفات والمنتجات المشابهة.
 */
export function ProductCard({
  product,
  onAddToCart,
  onToggleWishlist,
  isWishlisted = false,
}) {
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);

  if (!product) return null;

  const selection = resolveProductSelection(product);
  const priceBounds = getProductPriceBounds(product);
  const optionLabel = getOptionLabel(product);
  const primaryImage = product.images?.[0] || null;
  const { stockMeta, discountPercent, hasDiscount, compareAtPrice } = selection;

  const priceText =
    priceBounds.minPrice !== null
      ? priceBounds.hasRange
        ? `يبدأ من ${formatCurrency(priceBounds.minPrice, product.currency)}`
        : formatCurrency(priceBounds.minPrice, product.currency)
      : 'السعر عند التوفر';

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link
          to={`/product/${product.slug}`}
          className="w-full"
          style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          aria-label={product.name}
        >
          <ProductMedia
            imageUrl={primaryImage?.url || product.imageUrl}
            imageCrop={product.imageCrop}
            imageFit={product.imageFit}
            productName={product.name}
            subtitle={product.categoryName || product.bag || ''}
            imgClassName="product-card__img"
          />
        </Link>

        <div className="product-card__top-badges">
          {hasDiscount && (
            <span className="badge badge-danger font-tabular">خصم {discountPercent}%</span>
          )}
          {product.badgeLabel && (
            <span className={BADGE_CLASS_MAP[product.badge] || 'badge badge-gold'}>
              {product.badgeLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          className="product-card__wish-btn"
          onClick={() => onToggleWishlist?.(product)}
          aria-label={isWishlisted ? `إزالة ${product.name} من المفضلة` : `إضافة ${product.name} للمفضلة`}
          aria-pressed={isWishlisted}
        >
          <Heart
            size={16}
            fill={isWishlisted ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="product-card__body">
        <div className="product-card__meta">
          {product.categoryName && (
            <Link to={`/category/${product.categorySlug}`} className="badge badge-warm">
              {product.categoryName}
            </Link>
          )}
          <span className={`badge badge-${stockMeta.tone}`}>{stockMeta.label}</span>
        </div>

        <Link to={`/product/${product.slug}`} className="product-card__title">
          {product.name}
        </Link>

        {product.shortDescription && (
          <p className="text-xs text-secondary">{product.shortDescription}</p>
        )}

        {product.rating > 0 && (
          <div className="product-card__rating">
            <span className="product-card__stars" aria-hidden="true">
              <Star size={14} fill="currentColor" />
            </span>
            <span className="font-tabular">{product.rating.toFixed(1)}</span>
            {product.reviewCount > 0 && (
              <span className="text-muted font-tabular">({product.reviewCount})</span>
            )}
          </div>
        )}

        {(optionLabel && product.variants?.length > 0) || product.perKg ? (
          <div className="product-card__option-note">
            {product.unitType === 'kg' && product.perKg
              ? `سعر الكيلو ${formatCurrency(product.perKg, product.currency)}${
                  product.spicedPerKg ? ' · متوفر سادة ومحوج' : ''
                }`
              : `تتوفر خيارات ${optionLabel} (${product.variants.length})`}
          </div>
        ) : null}

        <div className="product-card__footer">
          <div className="product-card__price-row">
            <span className="product-card__price">{priceText}</span>
            {hasDiscount && compareAtPrice && !priceBounds.hasRange && (
              <span className="product-card__compare-price">
                {formatCurrency(compareAtPrice, product.currency)}
              </span>
            )}
          </div>

          <div className="product-card__actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!stockMeta.available}
              onClick={() => onAddToCart?.(product, selection.selectedVariant)}
            >
              <ShoppingBag size={15} aria-hidden="true" />
              <span>{stockMeta.available ? 'إضافة للسلة' : 'غير متوفر'}</span>
            </button>

            <Link to={`/product/${product.slug}`} className="btn btn-outline btn-sm">
              التفاصيل
            </Link>

            <button
              type="button"
              className="btn btn-sm product-card__buy-now"
              data-testid="card-buy-now-btn"
              disabled={!stockMeta.available}
              onClick={() => setIsQuickBuyOpen(true)}
            >
              <MessageCircle size={15} aria-hidden="true" />
              <span>{stockMeta.available ? 'اشتري الآن' : 'غير متوفر حاليًا'}</span>
            </button>
          </div>
        </div>
      </div>

      {isQuickBuyOpen && (
        <QuickBuyModal
          product={product}
          isOpen={isQuickBuyOpen}
          onClose={() => setIsQuickBuyOpen(false)}
        />
      )}
    </article>
  );
}
