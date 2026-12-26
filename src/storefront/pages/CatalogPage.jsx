import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronLeft,
  Coffee,
  ArrowRight,
  Database,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  catalogService,
  getCategoryBySlug,
} from '@services/catalog/catalogService';
import {
  SORT_OPTIONS,
  filterAndSortProducts,
} from '@services/catalog/productFilters';
import { CatalogFilters } from '@storefront/components/CatalogFilters';
import { ProductCard } from '@storefront/components/ProductCard';
import { useCart } from '@storefront/context/CartContext';
import './CatalogPage.css';

/**
 * صفحة عرض جميع المنتجات وصفحات التصنيفات المستقلة
 * مرتبطة بقاعدة بيانات Supabase وتدعم البحث والفلترة بالتصنيف والسعر والتوفر والترتيب.
 */
export function CatalogPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const { addToCart } = useCart();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [wishlistIds, setWishlistIds] = useState([]);

  const query = searchParams.get('q') || '';
  const subCategory = searchParams.get('sub') || 'all';
  const minPrice = searchParams.get('min') || '';
  const maxPrice = searchParams.get('max') || '';
  const inStockOnly = searchParams.get('stock') === '1';
  const offersOnly = searchParams.get('offers') === '1';
  const sortBy = searchParams.get('sort') || 'featured';

  const activeCategory = slug || 'all';
  const categoryMeta = slug ? getCategoryBySlug(slug, categories) : null;
  const isUnknownCategory = Boolean(slug && !isLoading && !loadError && !categoryMeta);

  const loadCatalogData = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [categoriesRows, productsRows] = await Promise.all([
        catalogService.getCategories({ forceRefresh }),
        catalogService.getProducts({ forceRefresh }),
      ]);
      setCategories(categoriesRows || []);
      setProducts(productsRows || []);
    } catch (err) {
      setLoadError(
        err?.message || 'تعذر تحميل المنتجات من قاعدة البيانات. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setLoadError('');

    Promise.all([catalogService.getCategories(), catalogService.getProducts()])
      .then(([categoriesRows, productsRows]) => {
        if (!isMounted) return;
        setCategories(categoriesRows || []);
        setProducts(productsRows || []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(
          err?.message || 'تعذر تحميل المنتجات من قاعدة البيانات. يرجى المحاولة مرة أخرى.'
        );
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (
      value === '' ||
      value === false ||
      value === null ||
      value === undefined ||
      value === 'all' ||
      (key === 'sort' && value === 'featured')
    ) {
      next.delete(key);
    } else {
      next.set(key, value === true ? '1' : String(value));
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    if (isUnknownCategory) return [];
    return filterAndSortProducts(products, {
      query,
      category: activeCategory,
      subCategory,
      minPrice,
      maxPrice,
      inStockOnly,
      offersOnly,
      sortBy,
    });
  }, [
    products,
    isUnknownCategory,
    query,
    activeCategory,
    subCategory,
    minPrice,
    maxPrice,
    inStockOnly,
    offersOnly,
    sortBy,
  ]);

  const hasActiveFilters = Boolean(
    query ||
      subCategory !== 'all' ||
      minPrice !== '' ||
      maxPrice !== '' ||
      inStockOnly ||
      offersOnly ||
      sortBy !== 'featured'
  );

  const handleAddToCart = (product, variant) => {
    addToCart(product, variant, 1);
  };

  const handleToggleWishlist = (product) => {
    setWishlistIds((prev) =>
      prev.includes(product.id)
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id]
    );
  };

  const pageTitle = isUnknownCategory
    ? 'التصنيف غير موجود'
    : categoryMeta
      ? categoryMeta.label || categoryMeta.name
      : offersOnly
        ? 'العروض والخصومات'
        : 'جميع منتجات بن تهامة';

  const pageDescription = isUnknownCategory
    ? 'لم يتم العثور على هذا القسم ضمن تصنيفات متجر بن تهامة الرسمية.'
    : categoryMeta?.description ||
      categoryMeta?.blurb ||
      'تصفح كافة التوليفات والبن الصافي والقهوة الفرنسية والمشروبات والأدوات النحاسية وأدوات القهوة المختصة والصوصات ومستلزمات الكافيهات.';

  const availableCategories = categories.length > 0 ? categories : CATALOG_CATEGORIES;

  return (
    <>
      {/* ترويسة الصفحة ومسار التنقل */}
      <section className="catalog-hero">
        <div className="container">
          <nav className="catalog-breadcrumbs" aria-label="مسار الصفحة">
            <Link to="/">الرئيسية</Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <Link to="/products">جميع المنتجات</Link>
            {categoryMeta && (
              <>
                <ChevronLeft size={14} aria-hidden="true" />
                <span>{categoryMeta.label || categoryMeta.name}</span>
              </>
            )}
          </nav>

          <div className="catalog-hero__inner">
            <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
              {categoryMeta ? 'صفحة تصنيف مستقلة' : 'دليل منتجات المتجر'}
            </span>
            <h1>{pageTitle}</h1>
            <p className="text-sm text-secondary" style={{ maxWidth: '64ch' }}>
              {pageDescription}
            </p>

            {/* تصنيفات فرعية سريعة داخل القسم */}
            {categoryMeta?.subCategories?.length > 0 && (
              <div className="catalog-subchips" aria-label="تصنيفات فرعية">
                <button
                  type="button"
                  className={`catalog-chip ${
                    subCategory === 'all' ? 'catalog-chip--active' : ''
                  }`}
                  onClick={() => updateParam('sub', 'all')}
                >
                  الكل
                </button>
                {categoryMeta.subCategories.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    className={`catalog-chip ${
                      subCategory === sub.id ? 'catalog-chip--active' : ''
                    }`}
                    onClick={() => updateParam('sub', sub.id)}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container catalog-layout">
          {/* لوحة الفلاتر الجانبية */}
          <div
            className={`catalog-sidebar-wrap ${
              showMobileFilters ? 'catalog-sidebar-wrap--open' : ''
            }`}
          >
            <CatalogFilters
              categories={availableCategories}
              totalCount={products.length > 0 ? products.length : null}
              activeCategory={activeCategory}
              activeSubCategory={subCategory}
              subCategories={categoryMeta?.subCategories || []}
              minPrice={minPrice}
              maxPrice={maxPrice}
              inStockOnly={inStockOnly}
              offersOnly={offersOnly}
              onSubCategoryChange={(val) => updateParam('sub', val)}
              onPriceChange={({ minPrice: minVal, maxPrice: maxVal }) => {
                const next = new URLSearchParams(searchParams);
                if (minVal) next.set('min', minVal);
                else next.delete('min');
                if (maxVal) next.set('max', maxVal);
                else next.delete('max');
                setSearchParams(next, { replace: true });
              }}
              onInStockChange={(checked) => updateParam('stock', checked)}
              onOffersChange={(checked) => updateParam('offers', checked)}
              onResetFilters={resetFilters}
            />
          </div>

          {/* منطقة البحث والترتيب وشبكة المنتجات */}
          <div>
            <div className="catalog-toolbar">
              <div className="catalog-toolbar__top">
                <div className="catalog-toolbar__search">
                  <Search size={17} color="var(--color-text-muted)" aria-hidden="true" />
                  <input
                    id="catalog-search-input"
                    name="q"
                    type="search"
                    autoComplete="off"
                    className="catalog-toolbar__search-input"
                    value={query}
                    onChange={(event) => updateParam('q', event.target.value)}
                    placeholder="ابحث داخل المنتجات بالاسم أو الوصف أو النوع..."
                    aria-label="مربع البحث عن المنتجات"
                  />
                </div>

                <div className="catalog-toolbar__controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm catalog-mobile-filter-btn"
                    onClick={() => setShowMobileFilters((prev) => !prev)}
                    aria-expanded={showMobileFilters}
                  >
                    <SlidersHorizontal size={15} aria-hidden="true" />
                    <span>{showMobileFilters ? 'إخفاء الفلاتر' : 'فلترة النتائج'}</span>
                  </button>

                  <label htmlFor="catalog-sort-select" className="catalog-toolbar__sort">
                    <ArrowUpDown size={15} color="var(--color-brown-600)" aria-hidden="true" />
                    <span className="text-xs font-heading hide-mobile">ترتيب حسب:</span>
                    <select
                      id="catalog-sort-select"
                      name="sort"
                      className="input-field"
                      value={sortBy}
                      onChange={(event) => updateParam('sort', event.target.value)}
                      aria-label="ترتيب المنتجات"
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="catalog-toolbar__bottom">
                <span className="font-tabular">
                  عدد النتائج المعروضة: <strong>{filteredProducts.length}</strong>
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={resetFilters}
                  >
                    مسح كافة الفلاتر
                  </button>
                )}
              </div>
            </div>

            {isLoading ? (
              <div className="product-grid" aria-label="جاري تحميل المنتجات">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div
                    key={item}
                    className="skeleton-box"
                    style={{ height: '320px' }}
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="catalog-empty" role="alert">
                <span className="catalog-empty__icon">
                  <AlertTriangle size={26} aria-hidden="true" />
                </span>
                <h2>تعذر تحميل المنتجات من الخادم</h2>
                <p className="catalog-empty__desc">{loadError}</p>
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => loadCatalogData(true)}
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>إعادة المحاولة</span>
                  </button>
                  <Link to="/" className="btn btn-secondary">
                    <ArrowRight size={16} aria-hidden="true" />
                    <span>العودة للرئيسية</span>
                  </Link>
                </div>
              </div>
            ) : isUnknownCategory ? (
              <div className="catalog-empty">
                <span className="catalog-empty__icon">
                  <Coffee size={26} aria-hidden="true" />
                </span>
                <h2>هذا التصنيف غير متوفر</h2>
                <p className="catalog-empty__desc">
                  يمكنك استعراض جميع أقسام متجر بن تهامة المتاحة من صفحة جميع المنتجات.
                </p>
                <Link to="/products" className="btn btn-primary">
                  <span>عرض جميع المنتجات</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="product-grid">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="catalog-empty">
                <span className="catalog-empty__icon">
                  <Database size={26} aria-hidden="true" />
                </span>
                <h2>
                  {categoryMeta
                    ? `لا توجد منتجات منشورة حاليًا في قسم "${categoryMeta.label || categoryMeta.name}"`
                    : 'لا توجد منتجات منشورة حاليًا'}
                </h2>
                <p className="catalog-empty__desc">
                  لم يتم العثور على منتجات متاحة للعرض في الوقت الحالي. يمكنك تحديث الصفحة أو تصفح أقسام المتجر الأخرى.
                </p>
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => loadCatalogData(true)}
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>تحديث القائمة</span>
                  </button>
                  <Link to="/products" className="btn btn-primary">
                    عرض جميع التصنيفات
                  </Link>
                </div>

                <div className="cluster-sm mt-4" style={{ justifyContent: 'center' }}>
                  {availableCategories.slice(0, 8).map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.routeSlug || cat.slug || cat.id}`}
                      className={`catalog-chip ${
                        activeCategory === (cat.routeSlug || cat.slug || cat.id)
                          ? 'catalog-chip--active'
                          : ''
                      }`}
                    >
                      {cat.label || cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="catalog-empty">
                <span className="catalog-empty__icon">
                  <Search size={26} aria-hidden="true" />
                </span>
                <h2>لا توجد منتجات مطابقة لخيارات البحث الحالية</h2>
                <p className="catalog-empty__desc">
                  جرّب تعديل كلمة البحث أو نطاق السعر أو إعادة ضبط الفلاتر لعرض المزيد من
                  النتائج.
                </p>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  إعادة ضبط الفلاتر
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
