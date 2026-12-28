import { useCallback, useEffect, useMemo, useState } from 'react';
import { Coffee, AlertTriangle, RefreshCw } from 'lucide-react';
import { catalogService } from '@services/catalog/catalogService';
import { BrandLogo } from '@shared/components/BrandLogo';
import { SectionHeader } from '@storefront/components/SectionHeader';
import { ProductCard } from '@storefront/components/ProductCard';
import { useCart } from '@storefront/context/CartContext';
import './HomePage.css';

/**
 * الصفحة الرئيسية لواجهة عملاء متجر بن تهامة – TOHAMA COFFEE
 * تعرض قوائم وبطاقات المنتجات الفعلية فقط القادمة من مصدر بيانات المتجر.
 */
export function HomePage() {
  const { addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [wishlistIds, setWishlistIds] = useState([]);

  const loadHomeCatalog = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setLoadError('');
    try {
      const productsRows = await catalogService.getProducts({ forceRefresh });
      setProducts(productsRows || []);
    } catch (err) {
      setLoadError(
        err?.message || 'تعذر تحميل بيانات المتجر من قاعدة البيانات في الوقت الحالي.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setLoadError('');

    catalogService
      .getProducts()
      .then((productsRows) => {
        if (!isMounted) return;
        setProducts(productsRows || []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(
          err?.message || 'تعذر تحميل بيانات المتجر من قاعدة البيانات في الوقت الحالي.'
        );
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const bestSellerProducts = useMemo(() => {
    if (!products.length) return [];
    const prioritized = [...products].sort((a, b) => {
      const scoreA = (a.isBestseller ? 4 : 0) + (a.isFeatured ? 1 : 0);
      const scoreB = (b.isBestseller ? 4 : 0) + (b.isFeatured ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
    return prioritized.slice(0, 8);
  }, [products]);

  const featuredProducts = useMemo(() => {
    if (!products.length) return [];
    const usedIds = new Set(bestSellerProducts.map((p) => p.id));
    const remaining = products.filter((p) => !usedIds.has(p.id));
    const pool = remaining.length >= 4 ? remaining : products;
    const prioritized = [...pool].sort((a, b) => {
      const scoreA = (a.isFeatured ? 3 : 0) + (a.isNew ? 2 : 0) + (a.isBestseller ? 1 : 0);
      const scoreB = (b.isFeatured ? 3 : 0) + (b.isNew ? 2 : 0) + (b.isBestseller ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
    return prioritized.slice(0, 8);
  }, [products, bestSellerProducts]);

  const remainingProducts = useMemo(() => {
    if (!products.length) return [];
    const shownIds = new Set([
      ...bestSellerProducts.map((p) => p.id),
      ...featuredProducts.map((p) => p.id),
    ]);
    return products.filter((p) => !shownIds.has(p.id));
  }, [products, bestSellerProducts, featuredProducts]);

  const handleToggleWishlist = (product) => {
    setWishlistIds((prev) =>
      prev.includes(product.id)
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id]
    );
  };

  return (
    <>
      {loadError && (
        <div className="home-notice" role="alert">
          <div className="container home-notice__inner">
            <div className="cluster-sm">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadHomeCatalog(true)}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        </div>
      )}

      {/* القسم الافتتاحي (Hero Section) */}
      <section id="hero" className="home-intro-hero home-section-anchor" aria-labelledby="home-intro-hero-title">
        <div className="container">
          <div className="home-intro-hero__card">
            <div className="home-intro-hero__meta">
              <span className="home-intro-hero__en" dir="ltr">TOHAMA COFFEE</span>
              <span className="home-intro-hero__sep" aria-hidden="true" />
              <span className="home-intro-hero__since">منذ 1999</span>
            </div>

            <div className="home-intro-hero__brand-row">
              <span className="home-intro-hero__logo-inline" aria-hidden="true">
                <BrandLogo size="sm" showSince={false} />
              </span>
              <h1 id="home-intro-hero-title" className="home-intro-hero__title">
                بن تهامة
              </h1>
            </div>

            <p className="home-intro-hero__tagline">
              اسم لها تاريخ – تأسست منذ 1999
            </p>

            <span className="badge badge-gold home-intro-hero__badge">
              محمصة ومتجر القهوة العربية والمختصة
            </span>

            <p className="home-intro-hero__desc">
              اكتشف عالم بن تهامة للتوليفات الأصيلة والبن الصافي من أشهر المزارع العالمية، إلى جانب القهوة الفرنسية والمشروبات والأدوات النحاسية وأدوات القهوة المختصة في تجربة تسوق عربية متكاملة وسريعة.
            </p>
          </div>
        </div>
      </section>

      {/* 1. المنتجات الأكثر مبيعًا */}
      <section id="bestsellers" className="home-products-top home-section-anchor">
        <div className="container">
          <SectionHeader
            badge="الأكثر طلبًا"
            title="الأكثر مبيعًا"
            actionLabel="عرض الكل"
            actionTo="/products?sort=bestselling"
          />

          {isLoading ? (
            <div className="home-products-grid" aria-label="جاري تحميل المنتجات">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="skeleton-box"
                  style={{ height: '280px' }}
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="home-status-card" role="alert">
              <AlertTriangle size={26} color="var(--color-brown-600)" aria-hidden="true" />
              <h3 style={{ fontSize: 'var(--text-lg)' }}>تعذر تحميل قائمة المنتجات</h3>
              <p className="text-sm text-secondary">{loadError}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => loadHomeCatalog(true)}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          ) : bestSellerProducts.length > 0 ? (
            <div className="home-products-grid">
              {bestSellerProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={(prod, variant) => addToCart(prod, variant, 1)}
                />
              ))}
            </div>
          ) : (
            <div className="home-status-card">
              <Coffee size={26} color="var(--color-brown-600)" aria-hidden="true" />
              <p className="text-sm text-secondary">
                لا توجد منتجات منشورة حاليًا في الكتالوج.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 2. المنتجات المميزة */}
      {!isLoading && !loadError && featuredProducts.length > 0 && (
        <section id="featured" className="section section-cream home-section-anchor">
          <div className="container">
            <SectionHeader
              badge="مختارات بن تهامة"
              title="المنتجات المميزة"
              actionLabel="جميع المنتجات"
              actionTo="/products"
            />
            <div className="home-products-grid">
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={(prod, variant) => addToCart(prod, variant, 1)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. بقية المنتجات الفعلية */}
      {!isLoading && !loadError && remainingProducts.length > 0 && (
        <section id="all-products" className="section home-section-anchor">
          <div className="container">
            <SectionHeader
              badge={`${remainingProducts.length} منتج`}
              title="بقية المنتجات"
              actionLabel="تصفح مع الفلترة"
              actionTo="/products"
            />
            <div className="home-products-grid">
              {remainingProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={(prod, variant) => addToCart(prod, variant, 1)}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
