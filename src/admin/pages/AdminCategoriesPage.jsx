import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  X,
  Package,
  GitBranch,
} from 'lucide-react';
import { normalizeArabicText } from '@services/catalog/productFilters';
import {
  adminCategoriesService,
  createBlankCategoryDraft,
  getCategoryRelations,
  mapCategoryToAdminDraft,
} from '@services/admin/adminCategoriesService';
import '@admin/pages/AdminProductsPage.css';
import './AdminCategoriesPage.css';

/**
 * صفحة إدارة التصنيفات الحقيقية:
 * عرض جميع الأقسام الـ 14، الإضافة، التعديل مع الحفاظ على ارتباط المنتجات، الظهور/الإخفاء، الترتيب، والحذف الآمن.
 */
export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // فلاتر القائمة
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [hierarchyFilter, setHierarchyFilter] = useState('all');

  // نموذج الإضافة / التعديل والحذف الآمن
  const [editingCategory, setEditingCategory] = useState(null);
  const [formDraft, setFormDraft] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [replacementCatId, setReplacementCatId] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [isReordering, setIsReordering] = useState(false);
  const [notice, setNotice] = useState(null);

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
      const data = await adminCategoriesService.fetchAllCatalog();
      setCategories(data.categories || []);
      setProducts(data.products || []);
    } catch (err) {
      setLoadError(
        err?.message || 'تعذر تحميل الأقسام والمنتجات من قاعدة البيانات.'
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

  const catalogCountByCat = useMemo(() => {
    const counts = new Map();
    for (const cat of categories) {
      const catKey = String(cat?.dbId || cat?.id || '').trim();
      if (!catKey) continue;
      if (typeof cat.productCount === 'number') {
        counts.set(catKey, cat.productCount);
      } else {
        const matchedCount = products.filter((prod) => {
          if (!prod) return false;
          const keys = Array.isArray(prod.categoryMatchKeys)
            ? prod.categoryMatchKeys
            : [prod.dbCategoryId, prod.categoryId, prod.categorySlug].filter(Boolean);
          return keys.includes(catKey) || (cat.routeSlug && keys.includes(cat.routeSlug));
        }).length;
        counts.set(catKey, matchedCount);
      }
    }
    return counts;
  }, [categories, products]);

  const stats = useMemo(() => {
    const total = categories.length;
    const visible = categories.filter((c) => c.visible !== false).length;
    const hidden = total - visible;
    const children = categories.filter((c) => Boolean(c.parent)).length;

    return {
      total,
      visible,
      hidden,
      children,
      productsTotal: products.length,
    };
  }, [categories, products]);

  const filteredCategories = useMemo(() => {
    const term = normalizeArabicText(searchQuery);

    return categories.filter((cat) => {
      if (!cat) return false;
      if (visibilityFilter === 'visible' && cat.visible === false) return false;
      if (visibilityFilter === 'hidden' && cat.visible !== false) return false;

      if (hierarchyFilter === 'parents' && cat.parent) return false;
      if (hierarchyFilter === 'children' && !cat.parent) return false;

      if (term) {
        const parentName = cat.parent ? categoriesById.get(cat.parent)?.name || '' : '';
        const haystack = normalizeArabicText(
          [cat.dbId || cat.id, cat.name, cat.blurb, cat.origin, parentName].join(' ')
        );
        if (!haystack.includes(term)) return false;
      }

      return true;
    });
  }, [categories, categoriesById, searchQuery, visibilityFilter, hierarchyFilter]);

  const hasActiveFilters = Boolean(
    searchQuery || visibilityFilter !== 'all' || hierarchyFilter !== 'all'
  );

  const canReorderDirectly = !hasActiveFilters && !isReordering;

  const resetFilters = () => {
    setSearchQuery('');
    setVisibilityFilter('all');
    setHierarchyFilter('all');
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormDraft(createBlankCategoryDraft(categories));
    setFormError('');
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setFormDraft(mapCategoryToAdminDraft(category));
    setFormError('');
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setEditingCategory(null);
    setFormDraft(null);
    setFormError('');
  };

  const handleSaveForm = async (event) => {
    event.preventDefault();
    if (!formDraft || isSaving) return;

    setFormError('');
    setIsSaving(true);
    try {
      if (editingCategory) {
        await adminCategoriesService.updateCategory(
          editingCategory,
          formDraft,
          categories
        );
        showNotice(
          'success',
          `تم تحديث قسم "${formDraft.name.trim()}" مع الحفاظ على ارتباط كافة منتجاته.`
        );
      } else {
        await adminCategoriesService.createCategory(formDraft, categories);
        showNotice('success', `تمت إضافة القسم "${formDraft.name.trim()}" بنجاح.`);
      }
      setEditingCategory(null);
      setFormDraft(null);
      await loadCatalog();
    } catch (err) {
      setFormError(err?.message || 'تعذر حفظ بيانات القسم.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (category) => {
    const id = category?.dbId || category?.id;
    if (!id || busyId) return;

    setBusyId(id);
    try {
      const updated = await adminCategoriesService.toggleVisibility(category);
      setCategories((prev) =>
        prev.map((item) =>
          (item.dbId || item.id) === id
            ? {
                ...item,
                visible: updated.visible !== false,
                rawMetadata: { ...(item.rawMetadata || {}), visible: updated.visible },
              }
            : item
        )
      );
      showNotice(
        'success',
        updated.visible
          ? `تم إظهار قسم "${category.name || category.label}" في المتجر.`
          : `تم إخفاء قسم "${category.name || category.label}" مؤقتًا دون حذف منتجاته.`
      );
    } catch (err) {
      showNotice('error', err?.message || 'تعذر تحديث حالة ظهور القسم.');
    } finally {
      setBusyId('');
    }
  };

  const handleMoveCategory = async (index, direction) => {
    if (!canReorderDirectly) return;
    setIsReordering(true);
    try {
      const updatedList = await adminCategoriesService.reorderCategories(
        categories,
        index,
        direction
      );
      setCategories(updatedList);
      showNotice('success', 'تم تحديث ترتيب الأقسام في قاعدة البيانات.');
    } catch (err) {
      showNotice('error', err?.message || 'تعذر إعادة ترتيب الأقسام.');
    } finally {
      setIsReordering(false);
    }
  };

  const openDeleteModal = (category) => {
    setDeleteTarget(category);
    setReplacementCatId('');
  };

  const deleteRelations = useMemo(
    () => getCategoryRelations(deleteTarget, categories, products),
    [deleteTarget, categories, products]
  );

  const availableReplacements = useMemo(() => {
    if (!deleteTarget) return [];
    const targetId = String(deleteTarget.dbId || deleteTarget.id);
    return categories.filter((c) => c && String(c.dbId || c.id) !== targetId);
  }, [categories, deleteTarget]);

  const deleteNeedsReplacement =
    deleteRelations.directProductsCount > 0 || deleteRelations.childCategoriesCount > 0;

  const handleHideInsteadOfDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    if (target.visible !== false) {
      await handleToggleVisibility(target);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    if (deleteNeedsReplacement && !replacementCatId) return;

    setIsDeleting(true);
    try {
      const result = await adminCategoriesService.deleteCategorySafely(deleteTarget, {
        targetCategoryId: replacementCatId,
        allCategories: categories,
        allProducts: products,
      });

      const movedText =
        result.reassignedProductsCount > 0
          ? ` وتم نقل ${result.reassignedProductsCount} منتجًا بأمان إلى القسم البديل.`
          : '';
      showNotice(
        'success',
        `تم حذف قسم "${deleteTarget.name || deleteTarget.label}"${movedText}`
      );
      setDeleteTarget(null);
      setReplacementCatId('');
      await loadCatalog();
    } catch (err) {
      showNotice('error', err?.message || 'تعذر حذف القسم.');
    } finally {
      setIsDeleting(false);
    }
  };

  const editingId = editingCategory ? editingCategory.dbId || editingCategory.id : null;
  const parentOptions = categories.filter(
    (c) => c && !c.parent && String(c.dbId || c.id) !== String(editingId || '')
  );

  return (
    <div className="admin-categories">
      {/* ترويسة الصفحة */}
      <section className="admin-products__hero">
        <div className="stack-sm">
          <span className="badge badge-gold" style={{ alignSelf: 'flex-start' }}>
            <Layers size={14} aria-hidden="true" />
            <span>هيكلة أقسام المتجر</span>
          </span>
          <h1>إدارة التصنيفات</h1>
          <p className="text-sm text-secondary">
            التحكم في أقسام متجر بن تهامة ({categories.length} قسمًا)، الظهور والترتيب،
            والإضافة والتعديل والحذف الآمن مع الحفاظ الكامل على ارتباط كافة المنتجات.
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
            <span>إضافة قسم جديد</span>
          </button>
        </div>
      </section>

      {/* بطاقات الإحصائيات */}
      <section className="admin-products__stats" aria-label="ملخص التصنيفات">
        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>إجمالي التصنيفات</span>
            <Layers size={16} color="var(--color-gold-600)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.total}</div>
          <div className="admin-stat-card__sub">
            {stats.total - stats.children} رئيسي · {stats.children} فرعي
          </div>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>أقسام ظاهرة بالمتجر</span>
            <Eye size={16} color="var(--color-success)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.visible}</div>
          <div className="admin-stat-card__sub">متاحة حاليًا للتصفح</div>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>أقسام مخفية</span>
            <EyeOff size={16} color="var(--color-warning)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.hidden}</div>
          <div className="admin-stat-card__sub">مخفية دون فقد منتجاتها</div>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-card__head">
            <span>المنتجات المرتبطة</span>
            <Package size={16} color="var(--color-brown-600)" aria-hidden="true" />
          </div>
          <div className="admin-stat-card__value">{stats.productsTotal}</div>
          <div className="admin-stat-card__sub">مربوطة بمعرفات الأقسام</div>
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
      <section className="admin-products__toolbar" aria-label="البحث وتصفية الأقسام">
        <div className="admin-products__filters">
          <div className="admin-products__search">
            <Search size={17} color="var(--color-text-muted)" aria-hidden="true" />
            <input
              id="admin-categories-search"
              name="search"
              type="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="ابحث باسم القسم أو المعرف أو الوصف..."
              aria-label="بحث في تصنيفات الإدارة"
            />
          </div>

          <select
            id="admin-categories-visibility-filter"
            name="visibilityFilter"
            className="input-field"
            value={visibilityFilter}
            onChange={(event) => setVisibilityFilter(event.target.value)}
            aria-label="تصفية حسب حالة الظهور"
          >
            <option value="all">كل حالات الظهور</option>
            <option value="visible">الظاهرة فقط</option>
            <option value="hidden">المخفية فقط</option>
          </select>

          <select
            id="admin-categories-hierarchy-filter"
            name="hierarchyFilter"
            className="input-field"
            value={hierarchyFilter}
            onChange={(event) => setHierarchyFilter(event.target.value)}
            aria-label="تصفية حسب المستوى"
          >
            <option value="all">كل التصنيفات</option>
            <option value="parents">الأقسام الرئيسية فقط</option>
            <option value="children">الأقسام الفرعية فقط</option>
          </select>
        </div>

        <div className="admin-products__toolbar-meta">
          <span className="font-tabular">
            عرض <strong>{filteredCategories.length}</strong> من أصل{' '}
            <strong>{categories.length}</strong> قسمًا
            {hasActiveFilters && ' (أعد ضبط الفلاتر لتفعيل الترتيب بالأسهم)'}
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

      {/* قائمة الأقسام */}
      {isLoading ? (
        <div className="stack-md" aria-label="جاري تحميل التصنيفات">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="skeleton-box" style={{ height: '64px' }} />
          ))}
        </div>
      ) : loadError ? (
        <div className="admin-empty-box" role="alert">
          <AlertTriangle size={28} color="var(--color-danger)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)' }}>تعذر تحميل التصنيفات من Supabase</h2>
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
      ) : filteredCategories.length === 0 ? (
        <div className="admin-empty-box">
          <Search size={28} color="var(--color-brown-500)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)' }}>
            {categories.length === 0
              ? 'لا توجد تصنيفات مسجلة حاليًا'
              : 'لا توجد تصنيفات مطابقة لخيارات البحث'}
          </h2>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              إعادة ضبط الفلاتر
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} aria-hidden="true" />
              <span>إضافة قسم جديد</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* عرض الموبايل */}
          <div className="admin-products__mobile-list">
            {filteredCategories.map((cat, idx) => {
              const catId = cat.dbId || cat.id;
              const isHidden = cat.visible === false;
              const categoryProductCount = catalogCountByCat.get(catId) ?? 0;
              const parentCat = cat.parent ? categoriesById.get(cat.parent) : null;

              return (
                <article
                  key={catId}
                  className={`admin-product-mobile-card ${
                    isHidden ? 'admin-row--hidden' : ''
                  }`}
                >
                  <div className="admin-product-mobile-card__body">
                    <div className="flex-between">
                      <span className="admin-product-cell__name">
                        {cat.name || cat.label}
                      </span>
                      <span className="badge badge-warm font-latin" dir="ltr">
                        {catId}
                      </span>
                    </div>

                    {cat.blurb && (
                      <p className="text-xs text-secondary">{cat.blurb}</p>
                    )}

                    <div className="cluster-sm">
                      {parentCat && (
                        <span className="badge badge-gold">
                          <GitBranch size={12} aria-hidden="true" />
                          <span>تابع لـ: {parentCat.name}</span>
                        </span>
                      )}
                      {cat.origin && (
                        <span className="badge badge-warm">المنشأ: {cat.origin}</span>
                      )}
                      <Link
                        to={`/admin/products?cat=${encodeURIComponent(catId)}`}
                        className="admin-cat-count-link"
                      >
                        <Package size={12} aria-hidden="true" />
                        <span>{categoryProductCount} منتج</span>
                      </Link>
                    </div>

                    <div className="admin-product-mobile-card__actions">
                      <div className="admin-cat-order-cell">
                        <button
                          type="button"
                          className="admin-cat-arrow-btn"
                          disabled={!canReorderDirectly || idx === 0}
                          onClick={() => void handleMoveCategory(idx, -1)}
                          aria-label={`تحريك ${cat.name} لأعلى`}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="admin-cat-arrow-btn"
                          disabled={!canReorderDirectly || idx === filteredCategories.length - 1}
                          onClick={() => void handleMoveCategory(idx, 1)}
                          aria-label={`تحريك ${cat.name} لأسفل`}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === catId}
                        onClick={() => void handleToggleVisibility(cat)}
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
                        onClick={() => openEditModal(cat)}
                        aria-label={`تعديل ${cat.name}`}
                      >
                        <Pencil size={14} />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openDeleteModal(cat)}
                        aria-label={`حذف ${cat.name}`}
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
                    <th>الترتيب</th>
                    <th>القسم</th>
                    <th>الوصف والتصنيف الأب</th>
                    <th>المنتجات المرتبطة</th>
                    <th>الظهور</th>
                    <th style={{ textAlign: 'end' }}>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((cat, idx) => {
                    const catId = cat.dbId || cat.id;
                    const isHidden = cat.visible === false;
                    const categoryProductCount = catalogCountByCat.get(catId) ?? 0;
                    const parentCat = cat.parent ? categoriesById.get(cat.parent) : null;

                    return (
                      <tr key={catId} className={isHidden ? 'admin-row--hidden' : ''}>
                        <td>
                          <div className="admin-cat-order-cell">
                            <button
                              type="button"
                              className="admin-cat-arrow-btn"
                              disabled={!canReorderDirectly || idx === 0}
                              onClick={() => void handleMoveCategory(idx, -1)}
                              aria-label={`تحريك ${cat.name} لأعلى`}
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-cat-arrow-btn"
                              disabled={
                                !canReorderDirectly || idx === filteredCategories.length - 1
                              }
                              onClick={() => void handleMoveCategory(idx, 1)}
                              aria-label={`تحريك ${cat.name} لأسفل`}
                            >
                              <ArrowDown size={14} />
                            </button>
                            <span className="text-xs text-muted font-tabular">
                              ({cat.sortOrder})
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="stack-sm" style={{ gap: '2px' }}>
                            <div className="admin-product-cell__name">
                              {cat.name || cat.label}
                            </div>
                            <div className="admin-product-cell__sub">
                              <span dir="ltr" className="font-latin">
                                {catId}
                              </span>
                              {cat.origin ? ` · المنشأ: ${cat.origin}` : ''}
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="stack-sm" style={{ gap: '4px', maxWidth: '30ch' }}>
                            <span className="text-xs text-secondary">
                              {cat.blurb || '—'}
                            </span>
                            {parentCat && (
                              <span
                                className="badge badge-gold"
                                style={{ alignSelf: 'flex-start' }}
                              >
                                <GitBranch size={12} aria-hidden="true" />
                                <span>تابع لـ: {parentCat.name}</span>
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <Link
                            to={`/admin/products?cat=${encodeURIComponent(catId)}`}
                            className="admin-cat-count-link"
                            title="عرض منتجات هذا القسم"
                          >
                            <Package size={13} aria-hidden="true" />
                            <span>{categoryProductCount} منتج</span>
                          </Link>
                        </td>

                        <td>
                          <button
                            type="button"
                            disabled={busyId === catId}
                            onClick={() => void handleToggleVisibility(cat)}
                            className={`admin-vis-btn ${
                              isHidden
                                ? 'admin-vis-btn--hidden'
                                : 'admin-vis-btn--visible'
                            }`}
                            aria-label={
                              isHidden ? `إظهار ${cat.name}` : `إخفاء ${cat.name}`
                            }
                          >
                            {isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
                            <span>{isHidden ? 'مخفي' : 'ظاهر'}</span>
                          </button>
                        </td>

                        <td>
                          <div className="admin-row-actions">
                            <Link
                              to={`/category/${cat.routeSlug || cat.slug || catId}`}
                              className="btn btn-ghost btn-sm"
                              title="معاينة القسم في المتجر"
                              aria-label={`معاينة ${cat.name} في المتجر`}
                            >
                              <ExternalLink size={15} />
                            </Link>

                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(cat)}
                              aria-label={`تعديل ${cat.name}`}
                            >
                              <Pencil size={14} />
                              <span>تعديل</span>
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openDeleteModal(cat)}
                              aria-label={`حذف ${cat.name}`}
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

      {/* نافذة إضافة / تعديل القسم */}
      {formDraft && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={editingCategory ? 'تعديل قسم' : 'إضافة قسم جديد'}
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
                <Layers size={18} color="var(--color-brown-600)" aria-hidden="true" />
                <h2 style={{ fontSize: 'var(--text-lg)' }}>
                  {editingCategory
                    ? `تعديل قسم: ${editingCategory.name || editingCategory.label}`
                    : 'إضافة قسم جديد'}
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
                <div className="admin-form-field">
                  <label htmlFor="cat-name">اسم القسم *</label>
                  <input
                    id="cat-name"
                    name="name"
                    type="text"
                    autoComplete="off"
                    required
                    className="input-field"
                    value={formDraft.name}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, name: event.target.value }))
                    }
                    placeholder="مثال: القهوة المختصة الفاخرة"
                  />
                </div>

                {editingCategory ? (
                  <div className="admin-form-field">
                    <span className="admin-field-group-label">المعرف المحفوظ في قاعدة البيانات</span>
                    <div className="admin-cat-readonly-id">
                      <code dir="ltr" className="font-latin">
                        {editingId}
                      </code>
                      <span>ثابت لحفظ ارتباط المنتجات</span>
                    </div>
                  </div>
                ) : (
                  <div className="admin-form-field">
                    <label htmlFor="cat-id">معرف القسم بالرابط (إنجليزي — اختياري)</label>
                    <input
                      id="cat-id"
                      name="id"
                      type="text"
                      dir="ltr"
                      autoComplete="off"
                      className="input-field"
                      value={formDraft.id}
                      onChange={(event) =>
                        setFormDraft((prev) => ({ ...prev, id: event.target.value }))
                      }
                      placeholder="يُنشأ تلقائيًا إن تُرك فارغًا"
                    />
                  </div>
                )}

                <div className="admin-form-field">
                  <label htmlFor="cat-parent">القسم الأب (اختياري)</label>
                  <select
                    id="cat-parent"
                    name="parent"
                    className="input-field"
                    value={formDraft.parent}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, parent: event.target.value }))
                    }
                  >
                    <option value="">قسم رئيسي (بدون قسم أب)</option>
                    {parentOptions.map((cat) => (
                      <option key={cat.dbId || cat.id} value={cat.dbId || cat.id}>
                        {cat.name || cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-field">
                  <label htmlFor="cat-origin">المنشأ المرتبط (اختياري)</label>
                  <input
                    id="cat-origin"
                    name="origin"
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    value={formDraft.origin}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, origin: event.target.value }))
                    }
                    placeholder="مثال: برازيلي / إثيوبي"
                  />
                </div>

                <div className="admin-form-field">
                  <label htmlFor="cat-sort">ترتيب العرض (Sort Order)</label>
                  <input
                    id="cat-sort"
                    name="sort_order"
                    type="number"
                    step="any"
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
                  <label htmlFor="cat-visible" className="admin-checkbox-label">
                    <input
                      id="cat-visible"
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
                  <label htmlFor="cat-blurb">وصف القسم القصير (اختياري)</label>
                  <textarea
                    id="cat-blurb"
                    name="blurb"
                    rows={3}
                    autoComplete="off"
                    className="input-field"
                    style={{ minHeight: '84px' }}
                    value={formDraft.blurb}
                    onChange={(event) =>
                      setFormDraft((prev) => ({ ...prev, blurb: event.target.value }))
                    }
                    placeholder="وصف يظهر للعملاء في ترويسة صفحة القسم..."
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
                disabled={isSaving}
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSaving}
              >
                {isSaving
                  ? 'جارٍ الحفظ...'
                  : editingCategory
                    ? 'حفظ تعديلات القسم'
                    : 'إضافة القسم الآن'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة الحذف الآمن للقسم */}
      {deleteTarget && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف القسم"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="admin-modal-panel admin-modal-panel--sm"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-modal-head">
              <h2 style={{ fontSize: 'var(--text-lg)', color: 'var(--color-danger)' }}>
                الحذف الآمن للقسم
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => !isDeleting && setDeleteTarget(null)}
                aria-label="إغلاق نافذة حذف القسم"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-modal-body">
              <p className="text-sm text-secondary">
                القسم المحدد:{' '}
                <strong>«{deleteTarget.name || deleteTarget.label}»</strong> (
                <code className="font-latin">{deleteTarget.dbId || deleteTarget.id}</code>).
              </p>

              {deleteNeedsReplacement ? (
                <>
                  <div className="admin-auth-alert admin-auth-alert--warning">
                    <strong>تنبيه حماية ارتباط المنتجات</strong>
                    <span>
                      يرتبط هذا القسم حاليًا بـ{' '}
                      <strong>{deleteRelations.directProductsCount}</strong> منتجًا
                      {deleteRelations.childCategoriesCount > 0
                        ? ` و${deleteRelations.childCategoriesCount} قسمًا فرعيًا`
                        : ''}
                      . لمنع فقدان ارتباط أي منتج، يجب اختيار قسم بديل لنقل المرتبطات
                      إليه قبل الحذف أو استخدام خيار الإخفاء المؤقت.
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label htmlFor="cat-reassign-target">
                      نقل المنتجات والأقسام المرتبطة إلى *
                    </label>
                    <select
                      id="cat-reassign-target"
                      name="replacementCatId"
                      className="input-field"
                      value={replacementCatId}
                      onChange={(event) => setReplacementCatId(event.target.value)}
                    >
                      <option value="">-- اختر القسم البديل لحفظ المنتجات --</option>
                      {availableReplacements.map((cat) => (
                        <option key={cat.dbId || cat.id} value={cat.dbId || cat.id}>
                          {cat.name || cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div className="admin-auth-alert admin-auth-alert--gold">
                  <span>
                    لا توجد منتجات أو أقسام فرعية مرتبطة بهذا القسم حاليًا، ويمكن حذفه
                    بأمان أو إخفاؤه مؤقتًا.
                  </span>
                </div>
              )}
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
                disabled={isDeleting || (deleteNeedsReplacement && !replacementCatId)}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>
                  {isDeleting
                    ? 'جارٍ التنفيذ...'
                    : deleteNeedsReplacement
                      ? 'نقل المرتبطات وحذف القسم'
                      : 'نعم، احذف القسم'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
