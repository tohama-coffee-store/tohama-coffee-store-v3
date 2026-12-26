import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Coffee,
  Globe2,
  Sparkles,
  CupSoda,
  Flame,
  Wrench,
  Zap,
  Tag,
  ArrowLeft,
  Award,
  Truck,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import heroCoffeeImg from '@/assets/images/hero-coffee.jpg';
import beansOffersImg from '@/assets/images/editorial-beans-offers.jpg';
import beveragesImg from '@/assets/images/editorial-beverages.jpg';
import copperToolsImg from '@/assets/images/editorial-copper-tools.jpg';
import specialtyGearImg from '@/assets/images/editorial-specialty-gear.jpg';
import { BRAND } from '@shared/config/brand';
import {
  BLEND_TYPES,
  PURE_ORIGINS,
  FRENCH_PROFILES,
  BEVERAGE_TYPES,
  COPPER_TOOLS_TYPES,
  SPECIALTY_GEAR_TYPES,
  OFFER_CHANNELS,
  STORE_FEATURES,
} from '@shared/config/storefrontData';
import { catalogService } from '@services/catalog/catalogService';
import { formatCurrency } from '@services/catalog/productModel';
import { SectionHeader } from '@storefront/components/SectionHeader';
import { ProductCard } from '@storefront/components/ProductCard';
import { useCart } from '@storefront/context/CartContext';
import './HomePage.css';

const PRIMARY_CATEGORY_CARDS = [
  {
    id: 'blends',
    dbKeys: ['beans', 'blends'],
    title: 'التوليفات',
    description: 'فاتح، وسط، غامق، مخصوص، اكسبشن، جلوبال، وإسبريسو.',
    to: '/category/blends',
    icon: Coffee,
  },
  {
    id: 'single-origin',
    dbKeys: ['pure', 'single-origin'],
    title: 'البن الصافي',
    description: 'محاصيل منتقاة من البرازيل وإثيوبيا وكولومبيا والهند.',
    to: '/category/single-origin',
    icon: Globe2,
  },
  {
    id: 'french-coffee',
    dbKeys: ['french', 'french-coffee'],
    title: 'القهوة الفرنسية',
    description: 'قهوة فرنسية كريمية ناعمة محمصة ومجهزة لعشاق المذاق المخملي.',
    to: '/category/french-coffee',
    icon: Sparkles,
  },
  {
    id: 'instant',
    dbKeys: ['instant'],
    title: 'المنتجات سريعة الذوبان',
    description: 'تحضير فوري وسريع في أي وقت بجودة بن تهامة المعتمدة.',
    to: '/category/instant',
    icon: Zap,
  },
  {
    id: 'beverages',
    dbKeys: ['drinks', 'beverages'],
    title: 'المشروبات',
    description: 'تشكيلة مشروبات ساخنة ومثلجة وخلطات الضيافة المتكاملة.',
    to: '/category/beverages',
    icon: CupSoda,
  },
  {
    id: 'copper-tools',
    dbKeys: ['copper', 'copper-tools'],
    title: 'الأدوات النحاسية',
    description: 'كنك ودلال وسبرتايات نحاسية تقليدية مطروقة بإتقان.',
    to: '/category/copper-tools',
    icon: Flame,
  },
  {
    id: 'specialty-gear',
    dbKeys: ['specialty', 'specialty-gear', 'barista'],
    title: 'أدوات القهوة المختصة',
    description: 'أدوات التقطير V60 والمطاحن والموازين الدقيقة وأباريق الصب.',
    to: '/category/specialty-gear',
    icon: Wrench,
  },
  {
    id: 'offers',
    dbKeys: ['sauce', 'supplies'],
    title: 'قسم العروض ومستلزمات الكافيه',
    description: 'الصوصات والبيوريه ومستلزمات الكافيهات والمنتجات الأكثر طلبًا.',
    to: '/products',
    icon: Tag,
  },
];

const BLEND_ROAST_DOTS = {
  light: '#E8C97E',
  medium: '#C89B3C',
  dark: '#6F4A28',
  special: '#8C6239',
  exception: '#4F3319',
  global: '#B38528',
  espresso: '#6B5038',
};

const BLEND_PRODUCT_IDS = {
  light: 'beans-fateh',
  medium: 'beans-wasat',
  dark: 'beans-ghamek',
  special: 'beans-makhsoos',
  exception: 'beans-excite',
  global: 'beans-global',
  espresso: 'beans-espresso',
};

const ORIGIN_PRODUCT_IDS = {
  brazil: 'beans-brazilian',
  ethiopia: 'beans-habashi',
  colombia: 'beans-colombian',
  india: 'beans-hindi',
};

const FEATURE_ICONS = {
  'heritage-1999': Award,
  'fresh-roast': Flame,
  'fast-shipping': Truck,
  'flexible-payment': Wallet,
};

/**
 * الصفحة الرئيسية لواجهة عملاء متجر بن تهامة – TOHAMA COFFEE
 */
export function HomePage() {
  const { addToCart } = useCart();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [wishlistIds, setWishlistIds] = useState([]);

  const loadHomeCatalog = useCallback(async (forceRefresh = false) => {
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

    Promise.all([catalogService.getCategories(), catalogService.getProducts()])
      .then(([categoriesRows, productsRows]) => {
        if (!isMounted) return;
        setCategories(categoriesRows || []);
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

  const productsById = useMemo(() => {
    const map = new Map();
    for (const prod of products) {
      map.set(prod.id, prod);
    }
    return map;
  }, [products]);

  const categoriesByKey = useMemo(() => {
    const map = new Map();
    for (const cat of categories) {
      if (cat.dbId) map.set(cat.dbId, cat);
      if (cat.slug) map.set(cat.slug, cat);
      if (cat.id) map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  const featuredProducts = useMemo(() => {
    if (!products.length) return [];
    const prioritized = [...products].sort((a, b) => {
      const scoreA = (a.isBestseller ? 3 : 0) + (a.isFeatured ? 2 : 0) + (a.isNew ? 1 : 0);
      const scoreB = (b.isBestseller ? 3 : 0) + (b.isFeatured ? 2 : 0) + (b.isNew ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
    return prioritized.slice(0, 8);
  }, [products]);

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

      {/* 1. Hero رئيسي بصورة قهوة واقعية واحترافية */}
      <section id="hero" className="home-hero home-section-anchor">
        <div className="container home-hero__grid">
          <div className="home-hero__content">
            <span className="badge badge-gold">
              <Sparkles size={14} aria-hidden="true" />
              <span>محمصة ومتجر القهوة العربية والمختصة</span>
            </span>

            <h1>{BRAND.fullName}</h1>

            <p className="home-hero__tagline">{BRAND.tagline}</p>

            <p className="home-hero__desc">
              اكتشف عالم بن تهامة للتوليفات الأصيلة والبن الصافي من أشهر المزارع
              العالمية، إلى جانب القهوة الفرنسية والمشروبات والأدوات النحاسية وأدوات
              القهوة المختصة في تجربة تسوق عربية متكاملة وسريعة.
            </p>

            <div className="home-hero__cta-row">
              <Link to="/products" className="btn btn-primary btn-lg">
                <span>تسوق الآن</span>
                <ArrowLeft size={18} aria-hidden="true" />
              </Link>
              <Link to="/category/blends" className="btn btn-secondary btn-lg">
                <span>استكشف التوليفات</span>
              </Link>
            </div>

            <div className="home-hero__trust" aria-label="مميزات سريعة">
              <span className="home-hero__trust-item">
                <CheckCircle2 size={14} color="var(--color-gold-700)" aria-hidden="true" />
                تحميص طازج يوميًا
              </span>
              <span className="home-hero__trust-item">
                <CheckCircle2 size={14} color="var(--color-gold-700)" aria-hidden="true" />
                أدوات نحاسية ومختصة
              </span>
              <span className="home-hero__trust-item">
                <ShieldCheck size={14} color="var(--color-gold-700)" aria-hidden="true" />
                دفع عند الاستلام و InstaPay
              </span>
            </div>
          </div>

          <div className="home-hero__media">
            <img
              src={heroCoffeeImg}
              alt="فنجان قهوة بن تهامة الطازج مع حبوب البن المحمصة وملعقة نحاسية"
              className="home-hero__img"
            />
            <div className="home-hero__caption">
              <div className="home-hero__caption-title">{BRAND.nameAr}</div>
              <div className="home-hero__caption-sub">{BRAND.tagline}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. قسم تصنيفات المتجر */}
      <section id="categories" className="section section-cream home-section-anchor">
        <div className="container">
          <SectionHeader
            badge="تسوق حسب القسم"
            title="تصنيفات متجر بن تهامة"
            subtitle={
              categories.length > 0
                ? `تصفح جميع أقسام المتجر (${categories.length} قسمًا) و${products.length} منتجًا متوفرًا بتنظيم مريح وسهل الوصول.`
                : 'تصفح الأقسام الرئيسية وقسم العروض بتنظيم مريح وسهل الوصول.'
            }
            actionLabel="عرض جميع المنتجات"
            actionTo="/products"
          />

          <div className="grid-4">
            {PRIMARY_CATEGORY_CARDS.map((category) => {
              const Icon = category.icon;
              const matchedLive = category.dbKeys
                .map((key) => categoriesByKey.get(key))
                .find(Boolean);
              const liveCount =
                category.id === 'offers'
                  ? (categoriesByKey.get('sauce')?.productCount || 0) +
                    (categoriesByKey.get('supplies')?.productCount || 0)
                  : matchedLive?.productCount;

              return (
                <Link key={category.id} to={category.to} className="category-card">
                  <div className="stack-sm">
                    <div className="category-card__top">
                      <span className="category-card__icon">
                        <Icon size={22} aria-hidden="true" />
                      </span>
                      <span className="badge badge-warm font-tabular">
                        {typeof liveCount === 'number' && liveCount > 0
                          ? `${liveCount} منتج`
                          : 'قسم رسمي'}
                      </span>
                    </div>
                    <h3 className="category-card__title">
                      {matchedLive?.label && category.id !== 'offers'
                        ? matchedLive.label
                        : category.title}
                    </h3>
                    <p className="text-sm text-secondary">
                      {matchedLive?.blurb && category.id !== 'offers'
                        ? matchedLive.blurb
                        : category.description}
                    </p>
                  </div>
                  <span className="category-card__link">
                    <span>الانتقال إلى القسم</span>
                    <ArrowLeft size={15} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>

          {categories.length > 0 && (
            <div className="home-subcats-strip" aria-label="جميع أقسام قاعدة البيانات">
              <span className="text-xs font-heading text-secondary">
                كافة أقسام المتجر ({categories.length}):
              </span>
              <div className="home-subcats-strip__list">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.routeSlug || cat.slug || cat.id}`}
                    className="home-subcat-pill"
                  >
                    <span>{cat.label || cat.name}</span>
                    <span className="badge badge-gold font-tabular">
                      {cat.productCount ?? 0}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* قسم المنتجات الأكثر مبيعًا والمنتجات المختارة */}
      <section id="bestsellers" className="section home-section-anchor">
        <div className="container">
          <SectionHeader
            badge="اختيارات العملاء"
            title="المنتجات الأكثر مبيعًا والمميزة"
            subtitle="تشكيلة مختارة مباشرة من كتالوج بن تهامة الفعلي جاهزة للإضافة الفورية للسلة."
            actionLabel="استعراض كل المنتجات"
            actionTo="/products"
          />

          {isLoading ? (
            <div className="grid-4" aria-label="جاري تحميل المنتجات">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="skeleton-box"
                  style={{ height: '320px' }}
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
          ) : featuredProducts.length > 0 ? (
            <div className="grid-4">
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

      {/* 3. قسم التوليفات */}
      <section id="blends" className="section section-cream home-section-anchor">
        <div className="container">
          <SectionHeader
            badge="خلطات المحمصة"
            title="قسم التوليفات"
            subtitle="توليفات متوازنة تناسب كل ذوق من الفاتح حتى الإسبريسو، بسعر الكيلو أو أوزان متعددة."
            actionLabel="تصفح كل التوليفات"
            actionTo="/category/blends"
          />

          <div className="editorial-split">
            <article className="editorial-media-card">
              <div className="editorial-media-card__img-wrap">
                <img
                  src={beansOffersImg}
                  alt="حبوب بن محمصة وتوابل القهوة العربية مع ملعقة ذهبية"
                  className="editorial-media-card__img"
                />
              </div>
              <div className="editorial-media-card__body">
                <div className="stack-sm">
                  <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
                    تحميص بن تهامة
                  </span>
                  <h3>توليفات متقنة بوصفاتنا الخاصة</h3>
                  <p className="text-sm text-secondary">
                    يتم تجهيز التوليفات بنسب دقيقة من أجود حبوب الأرابيكا والروبوستا
                    مع خيارات سادة أو محوج وأوزان تبدأ من 125 جم.
                  </p>
                </div>
                <Link to="/category/blends" className="btn btn-primary">
                  <span>استعراض منتجات التوليفات</span>
                  <ArrowLeft size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>

            <div className="profile-grid profile-grid--blends">
              {BLEND_TYPES.map((blend) => {
                const liveBlend = productsById.get(BLEND_PRODUCT_IDS[blend.id]);
                const targetTo = liveBlend
                  ? `/product/${liveBlend.slug}`
                  : `/category/blends?sub=${blend.id}`;

                return (
                  <article key={blend.id} className="profile-card">
                    <div className="stack-sm">
                      <div className="profile-card__head">
                        <h4 className="profile-card__title">
                          {liveBlend?.name || `توليفة ${blend.label}`}
                        </h4>
                        <span
                          className="roast-dot"
                          style={{ backgroundColor: BLEND_ROAST_DOTS[blend.id] }}
                          title={`درجة ${blend.label}`}
                        />
                      </div>
                      <p className="text-xs text-secondary">{blend.summary}</p>
                      {liveBlend?.perKg && (
                        <div className="profile-card__price">
                          سعر الكيلو: {formatCurrency(liveBlend.perKg, liveBlend.currency)}
                        </div>
                      )}
                    </div>

                    <Link to={targetTo} className="btn btn-secondary btn-sm">
                      <span>عرض التوليفة</span>
                      <ArrowLeft size={14} aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. قسم البن الصافي */}
      <section id="single-origin" className="section home-section-anchor">
        <div className="container">
          <SectionHeader
            badge="محاصيل أحادية المصدر"
            title="قسم البن الصافي"
            subtitle="حبوب بن نقية غير مخلوطة من أعرق مناطق زراعة القهوة في العالم بأوزان تبدأ من 50 جم."
            actionLabel="استكشاف البن الصافي"
            actionTo="/category/single-origin"
          />

          <div className="grid-4">
            {PURE_ORIGINS.map((origin) => {
              const liveOrigin = productsById.get(ORIGIN_PRODUCT_IDS[origin.id]);
              return (
                <article key={origin.id} className="origin-card">
                  <div className="stack-sm">
                    <span className="badge badge-warm" style={{ alignSelf: 'flex-start' }}>
                      {origin.region}
                    </span>
                    <h3 style={{ fontSize: 'var(--text-xl)' }}>
                      {liveOrigin?.name || origin.label}
                    </h3>
                    <p className="text-sm text-secondary">{origin.note}</p>
                    {liveOrigin?.perKg && (
                      <div className="profile-card__price">
                        سعر الكيلو: {formatCurrency(liveOrigin.perKg, liveOrigin.currency)}
                      </div>
                    )}
                  </div>

                  <Link
                    to={liveOrigin ? `/product/${liveOrigin.slug}` : `/category/${origin.id}`}
                    className="btn btn-outline btn-sm"
                  >
                    <span>عرض {origin.label}</span>
                    <ArrowLeft size={14} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. قسم القهوة الفرنسية + 6. قسم المشروبات */}
      <section id="french-coffee" className="section section-cream home-section-anchor">
        <div className="container">
          <div className="editorial-split">
            <div className="stack-lg">
              <div>
                <SectionHeader
                  badge="مذاق ناعم وكريمي"
                  title="قسم القهوة الفرنسية"
                  subtitle="خيارات غنية لمحبي القهوة الفرنسية والمنتجات سريعة الذوبان."
                />
                <div className="profile-grid">
                  {FRENCH_PROFILES.map((item) => {
                    const isInstant = item.id === 'instant-range';
                    return (
                      <article
                        key={item.id}
                        id={isInstant ? 'instant' : undefined}
                        className="profile-card home-section-anchor"
                      >
                        <div className="stack-sm">
                          <h3 className="profile-card__title">{item.label}</h3>
                          <p className="text-xs text-secondary">{item.note}</p>
                        </div>
                        <Link
                          to={
                            isInstant
                              ? '/category/instant'
                              : `/category/french-coffee?sub=${item.id}`
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          <span>تصفح القسم</span>
                          <ArrowLeft size={14} aria-hidden="true" />
                        </Link>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div id="beverages" className="home-section-anchor">
                <SectionHeader
                  badge="ساخنة ومثلجة"
                  title="قسم المشروبات"
                  subtitle="تشكيلة متكاملة من مشروبات القهوة الساخنة بحجمي سنجل (S) ودبل (D)."
                />
                <div className="profile-grid">
                  {BEVERAGE_TYPES.map((bev) => (
                    <article key={bev.id} className="profile-card">
                      <div className="stack-sm">
                        <h3 className="profile-card__title">{bev.label}</h3>
                        <p className="text-xs text-secondary">{bev.note}</p>
                      </div>
                      <Link
                        to="/category/beverages"
                        className="btn btn-outline btn-sm"
                      >
                        <span>استعراض المشروبات</span>
                        <ArrowLeft size={14} aria-hidden="true" />
                      </Link>
                    </article>
                  ))}
                </div>
              </div>
            </div>

            <article className="editorial-media-card">
              <div className="editorial-media-card__img-wrap">
                <img
                  src={beveragesImg}
                  alt="قهوة فرنسية كريمية ومشروب قهوة مثلج على طاولة خشبية وكريمية"
                  className="editorial-media-card__img"
                />
              </div>
              <div className="editorial-media-card__body">
                <div className="stack-sm">
                  <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
                    القهوة الفرنسية والمشروبات
                  </span>
                  <h3>تجربة الكافيه في منزلك</h3>
                  <p className="text-sm text-secondary">
                    حضّر كوبك المفضل من القهوة الفرنسية أو المشروبات الساخنة والمثلجة
                    أو سريعة الذوبان بنفس قوام ونكهة المقاهي الراقية.
                  </p>
                </div>
                <div className="cluster">
                  <Link to="/category/french-coffee" className="btn btn-primary">
                    تصفح القهوة الفرنسية
                  </Link>
                  <Link to="/category/beverages" className="btn btn-secondary">
                    تصفح المشروبات
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 7. قسم الأدوات النحاسية + 8. قسم أدوات القهوة المختصة */}
      <section className="section">
        <div className="container">
          <SectionHeader
            badge="معدات التحضير والضيافة"
            title="الأدوات النحاسية وأدوات القهوة المختصة"
            subtitle="توازن بين عراقة الكنك النحاسي اليدوي ودقة معدات التحضير المختصة."
          />

          <div className="tools-showcase-grid">
            {/* الأدوات النحاسية */}
            <article id="copper-tools" className="tool-panel home-section-anchor">
              <div className="tool-panel__media">
                <img
                  src={copperToolsImg}
                  alt="أدوات قهوة نحاسية مطروقة يدويًا مع صينية نحاسية وفنجان قهوة"
                  className="tool-panel__img"
                />
              </div>
              <div className="tool-panel__body">
                <div className="stack-sm">
                  <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
                    صناعة تراثية أصيلة
                  </span>
                  <h3>قسم الأدوات النحاسية</h3>
                  <p className="text-sm text-secondary">
                    أوانٍ وكنك نحاس ثقيل يوزع الحرارة بانسيابية مثالية لتحضير القهوة
                    التركية والعربية بأجمل وجه.
                  </p>
                </div>

                <div className="tool-list">
                  {COPPER_TOOLS_TYPES.map((tool) => (
                    <div key={tool.id} className="tool-list__item">
                      <div className="tool-list__title">{tool.label}</div>
                      <p className="text-xs text-secondary">{tool.note}</p>
                    </div>
                  ))}
                </div>

                <Link to="/category/copper-tools" className="btn btn-primary">
                  <span>تصفح الأدوات النحاسية</span>
                  <ArrowLeft size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* أدوات القهوة المختصة */}
            <article id="specialty-gear" className="tool-panel home-section-anchor">
              <div className="tool-panel__media">
                <img
                  src={specialtyGearImg}
                  alt="أداة تقطير القهوة المختصة V60 مع إبريق صب كريمي"
                  className="tool-panel__img"
                />
              </div>
              <div className="tool-panel__body">
                <div className="stack-sm">
                  <span className="badge badge-warm" style={{ alignSelf: 'flex-start' }}>
                    تحضير احترافي دقيق
                  </span>
                  <h3>قسم أدوات القهوة المختصة</h3>
                  <p className="text-sm text-secondary">
                    أدوات ترشيح واستخلاص مصممة لإبراز النكهات الدقيقة في القهوة
                    الصافية والتوليفات المختصة.
                  </p>
                </div>

                <div className="tool-list">
                  {SPECIALTY_GEAR_TYPES.map((tool) => (
                    <div key={tool.id} className="tool-list__item">
                      <div className="tool-list__title">{tool.label}</div>
                      <p className="text-xs text-secondary">{tool.note}</p>
                    </div>
                  ))}
                </div>

                <Link to="/category/specialty-gear" className="btn btn-warm">
                  <span>تصفح أدوات القهوة المختصة</span>
                  <ArrowLeft size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 9. قسم العروض */}
      <section id="offers" className="section section-cream home-section-anchor">
        <div className="container">
          <div className="offers-banner">
            <div className="offers-banner__content">
              <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
                <Tag size={14} aria-hidden="true" />
                <span>عروض وباقات بن تهامة</span>
              </span>

              <h2>قسم العروض والمنتجات المختارة</h2>

              <p className="text-sm text-secondary">
                استكشف أحدث إضافات الكتالوج والمنتجات الأكثر مبيعًا والصوصات ومستلزمات
                الكافيهات المتوفرة مباشرة عبر المتجر.
              </p>

              <div className="offers-channels">
                {OFFER_CHANNELS.map((offer) => (
                  <article key={offer.id} className="offer-channel-card">
                    <span className="badge badge-warm" style={{ alignSelf: 'flex-start' }}>
                      {offer.badge}
                    </span>
                    <h3 style={{ fontSize: 'var(--text-base)' }}>{offer.title}</h3>
                    <p className="text-xs text-secondary">{offer.description}</p>
                  </article>
                ))}
              </div>

              <div className="cluster">
                <Link to="/products?sort=bestselling" className="btn btn-primary">
                  <span>استعراض الأكثر مبيعًا</span>
                  <ArrowLeft size={16} aria-hidden="true" />
                </Link>
                <Link to="/category/sauce" className="btn btn-secondary">
                  <span>الصوصات والبيوريه</span>
                </Link>
                <Link to="/category/supplies" className="btn btn-outline">
                  <span>مستلزمات الكافيهات</span>
                </Link>
              </div>
            </div>

            <div className="offers-banner__media">
              <img
                src={beansOffersImg}
                alt="ترتيب حبوب البن المحمصة والهيل والقرفة وملعقة ذهبية على قماش كريمي"
                className="offers-banner__img"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 10. قسم مميزات المتجر */}
      <section id="features" className="section section-beige home-section-anchor">
        <div className="container">
          <SectionHeader
            badge="لماذا بن تهامة"
            title="مميزات التسوق من بن تهامة"
            subtitle="التزام بالجودة منذ عام 1999 مع تجربة طلب ودفع واضحة وموثوقة."
          />

          <div className="grid-4">
            {STORE_FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.id] || ShieldCheck;
              return (
                <article key={feature.id} className="feature-card">
                  <span className="feature-card__icon">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 style={{ fontSize: 'var(--text-lg)' }}>{feature.title}</h3>
                  <p className="text-sm text-secondary">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
