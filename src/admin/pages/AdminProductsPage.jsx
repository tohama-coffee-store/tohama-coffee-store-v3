import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Package,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  X,
  Coffee,
} from 'lucide-react';
import { formatCurrency } from '@services/catalog/productModel';
import { normalizeArabicText } from '@services/catalog/productFilters';
import {
  ADMIN_IMAGE_FITS,
  ADMIN_PRODUCT_BADGES,
  ADMIN_PRODUCT_UNITS,
  adminProductsService,
  createBlankProductDraft,
  mapProductToAdminDraft,
} from '@services/admin/adminProductsService';
import { ProductMedia } from '@storefront/components/ProductMedia';
import './AdminProductsPage.css';

const UNIT_BADGE_MAP = {
  kg: { label: 'بالوزن (كيلو)', cls: 'badge badge-gold' },
  cup: { label: 'مشروب (كوب)', cls: 'badge badge-warm' },
  piece: { label: 'بالقطعة', cls: 'badge badge-warm' },
};

function renderAdminPriceLines(product) {
  if (product.unitType === 'kg' && product.perKg) {
    const subParts = [];
    if (product.spicedPerKg) {
      subParts.push(`محوج: ${formatCurrency(product.spicedPerKg, product.currency)}`);
    }
    const minGrams = product.dbCategoryId === 'pure' ? 50 : 125;
    const startPrice = Math.round(product.perKg * minGrams) / 1000;
    subParts.push(`من ${minGrams} جم (${formatCurrency(startPrice, product.currency)})`);
    return {
      main: `الكيلو: ${formatCurrency(product.perKg, product.currency)}`,
      sub: subParts.join(' · '),
    };
  }

  if (product.unitType === 'cup' && product.priceD) {
    return {
      main: `دبل D: ${formatCurrency(product.priceD, product.currency)}`,
      sub: product.priceS
        ? `سنجل S: ${formatCurrency(product.priceS, product.currency)}`
        : 'حجم موحّد',
    };
  }

  return {
    main: formatCurrency(product.unitPrice ?? product.basePrice, product.currency) || '—',
    sub: product.bag ? `عبوة: ${product.bag}` : 'سعر القطعة',
  };
}

/**
 * صفحة إدارة المنتجات الحقيقية (عرض، بحث، فلترة، إضافة، تعديل، إظهار/إخفاء، رفع صور، حذف آمن).
 */
export function AdminProductsPage() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // فلاتر القائمة
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(() => searchParams.get('cat') || 'all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [unitFilter, setUnitFilter] = useState('all');

  // حالة نموذج الإضافة / التعديل والحذف الآمن
  const [editingProduct, setEditingProduct] = useState(null);
  const [formDraft, setFormDraft] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [notice, setNotice] = useState(null);

  const fileInputRef = useRef(null);
  const noticeTimerRef = useRef(null);

  const showNotice = useCallback((type, text) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice({ type, text });
    noticeTimerRef.current = setTimeout(() => {
      setNotice(null);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await adminProductsService.fetchAllCatalog();
      setCategories(data.categories || []);
      setProducts(data.products || []);
    } catch (err) {
      setLoadError(
        err?.message || 'تعذر تحميل المنتجات والأقسام من قاعدة البيانات.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const categoriesById = useMemo(() => {
    const map = new Map();
    for (const cat of categories) {
      if (cat?.dbId) map.set(cat.dbId, cat);
      if (cat?.id) map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  const stats = useMemo(() => {
    const total = products.length;
    const visible = products.filter((p) => p.visible !== false).length;
    const hidden = total - visible;
    const kgCount = products.filter((p) => p.unitType === 'kg').length;
    const cupCount = products.filter((p) => p.unitType === 'cup').length;
    const pieceCount = products.filter((p) => p.unitType === 'piece').length;

    return {
      total,
      visible,
      hidden,
      categoriesCount: categories.length,
      kgCount,
      cupCount,
      pieceCount,
    };
  }, [products, categories]);

  const filteredProducts = useMemo(() => {
    const term = normalizeArabicText(searchQuery);

    return products.filter((product) => {
      if (!product) return false;

      if (categoryFilter !== 'all') {
        const matchKeys = Array.isArray(product.categoryMatchKeys)
          ? product.categoryMatchKeys
          : [];
        const matchesCat =
          product.dbCategoryId === categoryFilter ||
          product.categoryId === categoryFilter ||
          product.categorySlug === categoryFilter ||
          matchKeys.includes(categoryFilter);
        if (!matchesCat) return false;
      }

      if (visibilityFilter === 'visible' && product.visible === false) return false;
      if (visibilityFilter === 'hidden' && product.visible !== false) return false;

      if (unitFilter !== 'all' && product.unitType !== unitFilter) return false;

      if (term) {
        const haystack = normalizeArabicText(
          [
            product.id,
            product.name,
            product.categoryName,
            product.groupName,
            product.origin,
            product.bag,
            product.description,
            product.searchKeywords,
          ].join(' ')
        );
        if (!haystack.includes(term)) return false;
      }

      return true;
    });
  }, [products, searchQuery, categoryFilter, visibilityFilter, unitFilter]);

  const hasActiveFilters = Boolean(
    searchQuery ||
      categoryFilter !== 'all' ||
      visibilityFilter !== 'all' ||
      unitFilter !== 'all'
  );

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setVisibilityFilter('all');
    setUnitFilter('all');
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormDraft(createBlankProductDraft(categories));
    setFormError('');
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormDraft(mapProductToAdminDraft(product));
    setFormError('');
  };

  const closeFormModal = () => {
    if (isSaving || isUploadingImage) return;
    setEditingProduct(null);
    setFormDraft(null);
    setFormError('');
  };

  const handleCategoryFieldChange = (nextCatId) => {
    setFormDraft((prev) => {
      if (!prev) return prev;
      const catMeta = categoriesById.get(nextCatId);
      const nextDraft = {
        ...prev,
        cat: nextCatId,
      };
      if (!editingProduct && catMeta) {
        nextDraft.group_name = catMeta.name || catMeta.label || prev.group_name;
      }
      return nextDraft;
    });
  };

  const handleUploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !formDraft) return;

    setFormError('');
    setIsUploadingImage(true);
    try {
      const { url } = await adminProductsService.uploadImage(file);
      setFormDraft((prev) => (prev ? { ...prev, image: url } : prev));
      showNotice('success', 'تم رفع الصورة إلى Supabase Storage بنجاح — احفظ المنتج لتثبيتها.');
    } catch (err) {
      setFormError(err?.message || 'تعذر رفع الصورة.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSaveForm = async (event) => {
    event.preventDefault();
    if (!formDraft || isSaving || isUploadingImage) return;

    setFormError('');
    setIsSaving(true);
    try {
      if (editingProduct) {
        const updated = await adminProductsService.updateProduct(
          editingProduct,
          formDraft,
          categories
        );
        setProducts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        showNotice('success', `تم حفظ تعديلات "${updated.name}" في قاعدة البيانات بنجاح.`);
      } else {
        const created = await adminProductsService.createProduct(
          formDraft,
          categories
        );
        setProducts((prev) => [created, ...prev]);
        showNotice('success', `تمت إضافة المنتج "${created.name}" بنجاح.`);
      }
      setEditingProduct(null);
      setFormDraft(null);
    } catch (err) {
      setFormError(err?.message || 'تعذر حفظ بيانات المنتج.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (product) => {
    if (!product?.id || togglingId) return;
    setTogglingId(product.id);
    try {
      const updated = await adminProductsService.toggleVisibility(product, categories);
      setProducts((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      showNotice(
        'success',
        updated.visible
          ? `تم إظهار "${updated.name}" في واجهة المتجر.`
          : `تم إخفاء "${updated.name}" مؤقتًا من واجهة المتجر.`
      );
    } catch (err) {
      showNotice('error', err?.message || 'تعذر تحديث حالة ظهور المنتج.');
    } finally {
      setTogglingId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await adminProductsService.deleteProductSafely(deleteTarget);
      setProducts((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showNotice('success', `تم حذف المنتج "${deleteTarget.name}" نهائيًا.`);
      setDeleteTarget(null);
    } catch (err) {
      showNotice('error', err?.message || 'تعذر حذف المنتج من قاعدة البيانات.');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleHideInsteadOfDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    if (target.visible !== false) {
      await handleToggleVisibility(target);
    }
  };

  const activeFormUnit = formDraft?.unit || 'piece';
  const activePerKg = Number(formDraft?.per_kg);
  const activeSpicedKg = Number(formDraft?.spiced_per_kg);
  const previewWeights = formDraft?.cat === 'pure' ? [50, 250, 500, 1000] : [125, 250, 500, 1000];

  return (
    <div className="admin-products">
      {/* ترويسة الصفحة وزر الإضافة */}
      <section className="admin-products__hero">
        <div className="stack-sm">
          <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
            <Package size={14} aria-hidden="true" />
            <span>كتالوج المنتجات الفعلي</span>
          </span>
          <h1>إدارة المنتجات</h1>
          <p className="text-sm text-secondary">
            إضافة وتعديل وإظهار وإخفاء وحذف منتجات متجر بن تهامة مع ربط مباشر بقاعدة
            بيانات Supabase وصور المتجر.
          </p>
        </div>

        <div className="cluster">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadCatalog()}
            disabled={isLoading}
          >
            <RefreshCw size={16} aria-hidden="true" />
            <span>تحديث القائمة</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreateModal}
          >
            <Plus size={18} aria-hidden="true" />
            <span>إضافة منتج جديد</span>
          </button>
        </div>
      </section>

      {/* بطاقات الإحصائيات السريعة */}
      <section className="admin-products__stats" aria-label="ملخص المنتجات">
        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>إجمالي المنتجات</span>
            <Package size={16} color="var(--color-gold-600)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.total}</div>
          <div className="admin-stat-card__sub">
            {stats.kgCount} كيلو · {stats.cupCount} كوب · {stats.pieceCount} قطعة
          </div>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>منتجات ظاهرة بالمتجر</span>
            <Eye size={16} color="var(--color-success)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.visible}</div>
          <div className="admin-stat-card__sub">متاحة حاليًا للعملاء</div>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>منتجات مخفية</span>
            <EyeOff size={16} color="var(--color-warning)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.hidden}</div>
          <div className="admin-stat-card__sub">غير معروضة للعملاء مؤقتًا</div>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>الأقسام المسجلة</span>
            <Coffee size={16} color="var(--color-brown-600)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.categoriesCount}</div>
          <div className="admin-stat-card__sub">أقسام قاعدة البيانات</div>
        </article>
      </section>

      {/* إشعار حالة العمليات */}
      {notice && (
        <div
          className={`admin-notice-banner ${
            notice.type === 'error'
              ? 'admin-notice-banner--error'
              : 'admin-notice-banner--success'
          }`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          <div className="cluster-sm">
            {notice.type === 'error' ? (
              <AlertTriangle size={17} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={17} aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setNotice(null)}
            aria-label="إغلاق الإشعار"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* شريط البحث والفلترة */}
      <section className="admin-products__toolbar" aria-label="البحث وتصفية المنتجات">
        <div className="admin-products__filters">
          <div className="admin-products__search">
            <Search size={17} color="var(--color-text-muted)" aria-hidden="true" />
            <input
              id="admin-products-search"
              name="search"
              type="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="ابحث بالاسم أو المعرف أو المنشأ أو المجموعة..."
              aria-label="بحث في منتجات الإدارة"
            />
          </div>

          <select
            id="admin-products-category-filter"
            name="categoryFilter"
            className="input-field"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="تصفية حسب القسم"
          >
            <option value="all">كل الأقسام ({categories.length})</option>
            {categories.map((cat) => (
              <option key={cat.dbId || cat.id} value={cat.dbId || cat.id}>
                {cat.name || cat.label} ({cat.productCount ?? 0})
              </option>
            ))}
          </select>

          <select
            id="admin-products-visibility-filter"
            name="visibilityFilter"
            className="input-field"
            value={visibilityFilter}
            onChange={(event) => setVisibilityFilter(event.target.value)}
            aria-label="تصفية حسب حالة الظهور"
          >
            <option value="all">كل حالات الظهور</option>
            <option value="visible">الظاهر بالمتجر فقط</option>
            <option value="hidden">المخفي فقط</option>
          </select>

          <select
            id="admin-products-unit-filter"
            name="unitFilter"
            className="input-field"
            value={unitFilter}
            onChange={(event) => setUnitFilter(event.target.value)}
            aria-label="تصفية حسب نوع الوحدة"
          >
            <option value="all">كل أنواع التسعير</option>
            <option value="kg">بالوزن / الكيلو (kg)</option>
            <option value="cup">مشروب (cup)</option>
            <option value="piece">بالقطعة (piece)</option>
          </select>
        </div>

        <div className="admin-products__toolbar-meta">
          <span className="font-tabular">
            عرض <strong>{filteredProducts.length}</strong> من أصل{' '}
            <strong>{products.length}</strong> منتجًا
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
      </section>

      {/* المحتوى الرئيسي للمنتجات */}
      {isLoading ? (
        <div className="stack-md" aria-label="جاري تحميل المنتجات">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="skeleton-box" style={{ height: '72px' }} />
          ))}
        </div>
      ) : loadError ? (
        <div className="admin-empty-box" role="alert">
          <AlertTriangle size={28} color="var(--color-danger)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)' }}>تعذر تحميل المنتجات من Supabase</h2>
          <p className="text-sm text-secondary">{loadError}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void loadCatalog()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="admin-empty-box">
          <Search size={28} color="var(--color-brown-500)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)' }}>
            {products.length === 0
              ? 'لا توجد منتجات مسجلة حاليًا'
              : 'لا توجد منتجات مطابقة لخيارات التصفية'}
          </h2>
          <p className="text-sm text-secondary">
            {products.length === 0
              ? 'ابدأ بإضافة أول منتج لمتجر بن تهامة عبر الزر أدناه.'
              : 'جرّب تغيير عبارة البحث أو القسم أو حالة الظهور.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              إعادة ضبط الفلاتر
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} aria-hidden="true" />
              <span>إضافة منتج جديد</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* عرض الموبايل */}
          <div className="admin-products__mobile-list">
            {filteredProducts.map((product) => {
              const priceInfo = renderAdminPriceLines(product);
              const unitMeta = UNIT_BADGE_MAP[product.unitType] || UNIT_BADGE_MAP.piece;
              const isHidden = product.visible === false;
              const catLabel =
                categoriesById.get(product.dbCategoryId)?.name ||
                product.categoryName ||
                product.dbCategoryId;

              return (
                <article
                  key={product.id}
                  className={`admin-product-mobile-card ${
                    isHidden ? 'admin-row--hidden' : ''
                  }`}
                >
                  <div className="admin-product-mobile-card__media">
                    <ProductMedia
                      imageUrl={product.imageUrl}
                      imageCrop={product.imageCrop}
                      imageFit={product.imageFit}
                      productName={product.name}
                    />
                  </div>

                  <div className="admin-product-mobile-card__body">
                    <div className="cluster-sm">
                      <span className="badge badge-warm">{catLabel}</span>
                      <span className={unitMeta.cls}>{unitMeta.label}</span>
                      {product.badgeLabel && (
                        <span className="badge badge-gold">{product.badgeLabel}</span>
                      )}
                    </div>

                    <div className="admin-product-cell__name">{product.name}</div>

                    <div className="admin-price-summary">
                      <span className="admin-price-summary__main">{priceInfo.main}</span>
                      <span className="admin-price-summary__sub">{priceInfo.sub}</span>
                    </div>

                    <div className="admin-product-mobile-card__actions">
                      <button
                        type="button"
                        disabled={togglingId === product.id}
                        onClick={() => void handleToggleVisibility(product)}
                        className={`admin-vis-btn ${
                          isHidden ? 'admin-vis-btn--hidden' : 'admin-vis-btn--visible'
                        }`}
                      >
                        {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{isHidden ? 'مخفي' : 'ظاهر'}</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(product)}
                        aria-label={`تعديل ${product.name}`}
                      >
                        <Pencil size={14} />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setDeleteTarget(product)}
                        aria-label={`حذف ${product.name}`}
                      >
                        <Trash2 size={14} />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* جدول الكمبيوتر */}
          <div className="admin-products__table-card">
            <div className="admin-products__table-scroll">
              <table className="admin-products__table">
                <thead>
                  <tr>
                    <th>المنتج</th>
                    <th>القسم</th>
                    <th>الوحدة</th>
                    <th>التسعير</th>
                    <th>الظهور</th>
                    <th style={{ textAlign: 'end' }}>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const priceInfo = renderAdminPriceLines(product);
                    const unitMeta =
                      UNIT_BADGE_MAP[product.unitType] || UNIT_BADGE_MAP.piece;
                    const isHidden = product.visible === false;
                    const catLabel =
                      categoriesById.get(product.dbCategoryId)?.name ||
                      product.categoryName ||
                      product.dbCategoryId;

                    return (
                      <tr
                        key={product.id}
                        className={isHidden ? 'admin-row--hidden' : ''}
                      >
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-cell__thumb">
                              <ProductMedia
                                imageUrl={product.imageUrl}
                                imageCrop={product.imageCrop}
                                imageFit={product.imageFit}
                                productName={product.name}
                              />
                            </div>
                            <div className="stack-sm" style={{ gap: '2px' }}>
                              <div className="admin-product-cell__name">
                                {product.name}
                              </div>
                              <div className="admin-product-cell__sub">
                                <span dir="ltr" className="font-latin">
                                  {product.id}
                                </span>
                                {product.groupName ? ` · ${product.groupName}` : ''}
                                {product.origin ? ` · ${product.origin}` : ''}
                              </div>
                              {product.badgeLabel && (
                                <span
                                  className="badge badge-gold"
                                  style={{ alignSelf: 'flex-start' }}
                                >
                                  {product.badgeLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="badge badge-warm">{catLabel}</span>
                        </td>

                        <td>
                          <span className={unitMeta.cls}>{unitMeta.label}</span>
                        </td>

                        <td>
                          <div className="admin-price-summary">
                            <span className="admin-price-summary__main">
                              {priceInfo.main}
                            </span>
                            <span className="admin-price-summary__sub">
                              {priceInfo.sub}
                            </span>
                          </div>
                        </td>

                        <td>
                          <button
                            type="button"
                            disabled={togglingId === product.id}
                            onClick={() => void handleToggleVisibility(product)}
                            className={`admin-vis-btn ${
                              isHidden
                                ? 'admin-vis-btn--hidden'
                                : 'admin-vis-btn--visible'
                            }`}
                            aria-label={
                              isHidden
                                ? `إظهار ${product.name}`
                                : `إخفاء ${product.name}`
                            }
                          >
                            {isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
                            <span>{isHidden ? 'مخفي' : 'ظاهر'}</span>
                          </button>
                        </td>

                        <td>
                          <div className="admin-row-actions">
                            <Link
                              to={`/product/${product.slug}`}
                              className="btn btn-ghost btn-sm"
                              title="معاينة في المتجر"
                              aria-label={`معاينة ${product.name} في المتجر`}
                            >
                              <ExternalLink size={15} />
                            </Link>

                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(product)}
                              aria-label={`تعديل ${product.name}`}
                            >
                              <Pencil size={14} />
                              <span>تعديل</span>
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setDeleteTarget(product)}
                              aria-label={`حذف ${product.name}`}
                            >
                              <Trash2 size={14} />
                              <span>حذف</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* نافذة إضافة / تعديل المنتج */}
      {formDraft && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={editingProduct ? 'تعديل منتج' : 'إضافة منتج جديد'}
          onClick={closeFormModal}
        >
          <form
            className="admin-modal-panel"
            onClick={(event) => event.stopPropagation()}
            onSubmit={handleSaveForm}
            noValidate
          >
            <div className="admin-modal-head">
              <div className="cluster-sm">
                <Package size={18} color="var(--color-brown-600)" aria-hidden="true" />
                <h2 style={{ fontSize: 'var(--text-lg)' }}>
                  {editingProduct ? `تعديل: ${editingProduct.name}` : 'إضافة منتج جديد'}
                </h2>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={closeFormModal}
                aria-label="إغلاق النافذة"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-form-grid">
                <div className="admin-form-field admin-form-span-full">
                  <label htmlFor="prod-name">اسم المنتج *</label>
                  <input
                    id="prod-name"
                    name="name"
                    type="text"
                    autoComplete="off"
                    required
                    className="input-field"
                    value={formDraft.name}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, name: event.target.value }))
                    }
                    placeholder="مثال: توليفة بن تهامة المخصوصة"
                  />
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-cat">القسم *</label>
                  <select
                    id="prod-cat"
                    name="cat"
                    className="input-field"
                    value={formDraft.cat}
                    onChange={(event) => handleCategoryFieldChange(event.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat.dbId || cat.id} value={cat.dbId || cat.id}>
                        {cat.name || cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-group">المجموعة / التصنيف الفرعي</label>
                  <input
                    id="prod-group"
                    name="group_name"
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    value={formDraft.group_name}
                    onChange={(event) =>
                      setFormDraft((prev) => ({
                        ...prev,
                        group_name: event.target.value,
                      }))
                    }
                    placeholder="مثال: صافي / فرنساوي / الأدوات النحاسية"
                  />
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-origin">المنشأ (اختياري)</label>
                  <input
                    id="prod-origin"
                    name="origin"
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    value={formDraft.origin}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, origin: event.target.value }))
                    }
                    placeholder="مثال: برازيلي / إثيوبي / كولمبي"
                  />
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-bag">نوع العبوة / الكيس (اختياري)</label>
                  <input
                    id="prod-bag"
                    name="bag"
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    value={formDraft.bag}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, bag: event.target.value }))
                    }
                    placeholder="مثال: أحمر / ذهبي"
                  />
                </div>

                {/* نوع الوحدة ونظام التسعير */}
                <div className="admin-form-field admin-form-span-full">
                  <span id="prod-unit-label" className="admin-field-group-label">
                    نوع الوحدة ونظام التسعير *
                  </span>
                  <div className="admin-unit-tabs" role="group" aria-labelledby="prod-unit-label">
                    {ADMIN_PRODUCT_UNITS.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        className={`admin-unit-tab ${
                          activeFormUnit === mode.id ? 'admin-unit-tab--active' : ''
                        }`}
                        aria-pressed={activeFormUnit === mode.id}
                        onClick={() =>
                          setFormDraft((prev) => ({ ...prev, unit: mode.id }))
                        }
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-muted">
                    {ADMIN_PRODUCT_UNITS.find((u) => u.id === activeFormUnit)?.hint}
                  </span>
                </div>

                {activeFormUnit === 'kg' ? (
                  <>
                    <div className="admin-form-field">
                      <label htmlFor="prod-per-kg">سعر الكيلو سادة (ج.م) *</label>
                      <input
                        id="prod-per-kg"
                        name="per_kg"
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        autoComplete="off"
                        className="input-field"
                        value={formDraft.per_kg}
                        onChange={(event) =>
                          setFormDraft((prev) => ({
                            ...prev,
                            per_kg: event.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="admin-form-field">
                      <label htmlFor="prod-spiced-kg">
                        سعر الكيلو محوج (ج.م — اختياري)
                      </label>
                      <input
                        id="prod-spiced-kg"
                        name="spiced_per_kg"
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        autoComplete="off"
                        className="input-field"
                        value={formDraft.spiced_per_kg}
                        onChange={(event) =>
                          setFormDraft((prev) => ({
                            ...prev,
                            spiced_per_kg: event.target.value,
                          }))
                        }
                        placeholder="اتركه فارغًا إن لم يتوفر محوج"
                      />
                    </div>

                    {Number.isFinite(activePerKg) && activePerKg > 0 && (
                      <div className="admin-kg-preview admin-form-span-full">
                        <strong>معاينة أسعار الأوزان تلقائيًا:</strong>
                        {previewWeights.map((g) => {
                          const label = g >= 1000 ? `${g / 1000} كيلو` : `${g} جم`;
                          const plainPrice = Math.round(activePerKg * g) / 1000;
                          const spicedPrice =
                            Number.isFinite(activeSpicedKg) && activeSpicedKg > 0
                              ? Math.round(activeSpicedKg * g) / 1000
                              : null;
                          return (
                            <span key={g} className="badge badge-warm font-tabular">
                              {label}: {formatCurrency(plainPrice)}
                              {spicedPrice
                                ? ` / محوج ${formatCurrency(spicedPrice)}`
                                : ''}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : activeFormUnit === 'cup' ? (
                  <>
                    <div className="admin-form-field">
                      <label htmlFor="prod-price-d">سعر الحجم دبل D (ج.م) *</label>
                      <input
                        id="prod-price-d"
                        name="price_d"
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        autoComplete="off"
                        className="input-field"
                        value={formDraft.price_d}
                        onChange={(event) =>
                          setFormDraft((prev) => ({
                            ...prev,
                            price_d: event.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="admin-form-field">
                      <label htmlFor="prod-price-s">
                        سعر الحجم سنجل S (ج.م — اختياري)
                      </label>
                      <input
                        id="prod-price-s"
                        name="price_s"
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        autoComplete="off"
                        className="input-field"
                        value={formDraft.price_s}
                        onChange={(event) =>
                          setFormDraft((prev) => ({
                            ...prev,
                            price_s: event.target.value,
                          }))
                        }
                        placeholder="فارغ = حجم واحد فقط"
                      />
                    </div>
                  </>
                ) : (
                  <div className="admin-form-field admin-form-span-full">
                    <label htmlFor="prod-price">سعر القطعة (ج.م) *</label>
                    <input
                      id="prod-price"
                      name="price"
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      autoComplete="off"
                      className="input-field"
                      value={formDraft.price}
                      onChange={(event) =>
                        setFormDraft((prev) => ({ ...prev, price: event.target.value }))
                      }
                    />
                  </div>
                )}

                {/* رفع ومعاينة صورة المنتج */}
                <div className="admin-form-field admin-form-span-full">
                  <label htmlFor="prod-image-url">صورة المنتج</label>
                  <div className="admin-image-box">
                    <div className="admin-image-box__preview">
                      <ProductMedia
                        imageUrl={formDraft.image}
                        imageCrop={!formDraft.image ? formDraft.imageCrop : null}
                        imageFit={formDraft.fit || 'cover'}
                        productName={formDraft.name || 'معاينة الصورة'}
                      />
                    </div>

                    <div className="admin-image-box__controls">
                      <div className="cluster-sm">
                        <label htmlFor="prod-image-file" className="sr-only">
                          ملف صورة المنتج
                        </label>
                        <input
                          ref={fileInputRef}
                          id="prod-image-file"
                          name="imageFile"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleUploadImage}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isUploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload size={14} aria-hidden="true" />
                          <span>
                            {isUploadingImage
                              ? 'جارٍ رفع الصورة...'
                              : 'رفع صورة من الجهاز'}
                          </span>
                        </button>

                        {formDraft.image && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              setFormDraft((prev) => ({ ...prev, image: '' }))
                            }
                          >
                            إزالة الصورة المخصصة
                          </button>
                        )}
                      </div>

                      <input
                        id="prod-image-url"
                        name="image"
                        type="url"
                        dir="ltr"
                        autoComplete="url"
                        className="input-field"
                        value={formDraft.image}
                        onChange={(event) =>
                          setFormDraft((prev) => ({ ...prev, image: event.target.value }))
                        }
                        placeholder="https://... أو مسار الصورة"
                        aria-label="رابط صورة المنتج المباشر"
                      />

                      <span className="text-xs text-muted">
                        تُرفع الصور إلى حاوية <code className="font-latin">product-images</code> بحد
                        أقصى 5 ميجابايت (JPG, PNG, WEBP, GIF).
                      </span>
                    </div>
                  </div>
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-badge">شارة التمييز</label>
                  <select
                    id="prod-badge"
                    name="badge"
                    className="input-field"
                    value={formDraft.badge}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, badge: event.target.value }))
                    }
                  >
                    {ADMIN_PRODUCT_BADGES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-fit">أسلوب عرض الصورة</label>
                  <select
                    id="prod-fit"
                    name="fit"
                    className="input-field"
                    value={formDraft.fit}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, fit: event.target.value }))
                    }
                  >
                    <option value="">تلقائي حسب الصورة</option>
                    {ADMIN_IMAGE_FITS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-sort">ترتيب العرض (Sort Order)</label>
                  <input
                    id="prod-sort"
                    name="sort_order"
                    type="number"
                    autoComplete="off"
                    className="input-field"
                    value={formDraft.sort_order}
                    onChange={(event) =>
                      setFormDraft((prev) => ({
                        ...prev,
                        sort_order: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="admin-form-field" style={{ justifyContent: 'flex-end' }}>
                  <label htmlFor="prod-visible" className="admin-checkbox-label">
                    <input
                      id="prod-visible"
                      name="visible"
                      type="checkbox"
                      checked={formDraft.visible !== false}
                      onChange={(event) =>
                        setFormDraft((prev) => ({
                          ...prev,
                          visible: event.target.checked,
                        }))
                      }
                    />
                    <span>ظاهر للعملاء في المتجر</span>
                  </label>
                </div>

                <div className="admin-form-field admin-form-span-full">
                  <label htmlFor="prod-desc">وصف المنتج (اختياري)</label>
                  <textarea
                    id="prod-desc"
                    name="description"
                    rows={3}
                    autoComplete="off"
                    className="input-field"
                    style={{ minHeight: '88px' }}
                    value={formDraft.description}
                    onChange={(event) =>
                      setFormDraft((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                    placeholder="اكتب وصفًا مختصرًا يظهر للعملاء في صفحة المنتج..."
                  />
                </div>
              </div>

              {formError && (
                <div className="admin-auth-alert admin-auth-alert--danger" role="alert">
                  <div className="cluster-sm">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-modal-foot">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={closeFormModal}
                disabled={isSaving || isUploadingImage}
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSaving || isUploadingImage}
              >
                {isSaving
                  ? 'جارٍ الحفظ في Supabase...'
                  : editingProduct
                    ? 'حفظ التعديلات'
                    : 'إضافة المنتج الآن'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة تأكيد الحذف الآمن */}
      {deleteTarget && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف المنتج"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="admin-modal-panel admin-modal-panel--sm"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-modal-head">
              <h2 style={{ fontSize: 'var(--text-lg)', color: 'var(--color-danger)' }}>
                تأكيد حذف المنتج
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => !isDeleting && setDeleteTarget(null)}
                aria-label="إغلاق نافذة الحذف"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-modal-body">
              <p className="text-sm text-secondary">
                هل أنت متأكد من رغبتك في حذف <strong>«{deleteTarget.name}»</strong> نهائيًا من
                قاعدة البيانات؟
              </p>

              <div className="admin-auth-alert admin-auth-alert--gold">
                <span>
                  لحفظ تاريخ الطلبات وإمكانية الإرجاع لاحقًا، يُفضّل{' '}
                  <strong>إخفاء المنتج مؤقتًا</strong> بدل حذفه نهائيًا.
                </span>
              </div>
            </div>

            <div className="admin-modal-foot">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                تراجع
              </button>

              {deleteTarget.visible !== false && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => void handleHideInsteadOfDelete()}
                  disabled={isDeleting}
                >
                  <EyeOff size={15} aria-hidden="true" />
                  <span>إخفاء بدل الحذف</span>
                </button>
              )}

              <button
                type="button"
                className="btn btn-warm"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>{isDeleting ? 'جارٍ الحذف...' : 'نعم، احذف نهائيًا'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
