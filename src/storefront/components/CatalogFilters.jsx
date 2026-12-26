import { Link } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import { CATALOG_CATEGORIES } from '@services/catalog/catalogService';
import './CatalogFilters.css';

function orderCategoriesHierarchy(rawCategories) {
  const source = Array.isArray(rawCategories) && rawCategories.length > 0
    ? rawCategories
    : CATALOG_CATEGORIES;

  const parents = source.filter((cat) => !cat.parent);
  const childrenByParent = new Map();
  for (const cat of source) {
    if (!cat.parent) continue;
    const list = childrenByParent.get(cat.parent) || [];
    list.push(cat);
    childrenByParent.set(cat.parent, list);
  }

  const ordered = [];
  for (const parent of parents) {
    ordered.push({ ...parent, isChild: false });
    const children = childrenByParent.get(parent.dbId || parent.id) || [];
    for (const child of children) {
      ordered.push({ ...child, isChild: true });
    }
    childrenByParent.delete(parent.dbId || parent.id);
  }

  for (const leftover of childrenByParent.values()) {
    for (const child of leftover) {
      ordered.push({ ...child, isChild: true });
    }
  }

  return ordered;
}

/**
 * لوحة فلترة المنتجات والتصنيفات والسعر والتوفر
 */
export function CatalogFilters({
  categories = [],
  totalCount = null,
  activeCategory = 'all',
  activeSubCategory = 'all',
  subCategories = [],
  minPrice = '',
  maxPrice = '',
  inStockOnly = false,
  offersOnly = false,
  onSubCategoryChange,
  onPriceChange,
  onInStockChange,
  onOffersChange,
  onResetFilters,
}) {
  const orderedCategories = orderCategoriesHierarchy(categories);

  return (
    <aside className="catalog-filters" aria-label="تصفية المنتجات">
      <div className="catalog-filters__header">
        <span className="catalog-filters__title">
          <SlidersHorizontal size={17} aria-hidden="true" />
          <span>تصفية النتائج</span>
        </span>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onResetFilters}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>إعادة ضبط</span>
        </button>
      </div>

      {/* التصنيفات */}
      <div className="catalog-filter-group">
        <span className="catalog-filter-group__label">الأقسام والتصنيفات</span>
        <ul className="catalog-cat-list">
          <li>
            <Link
              to="/products"
              className={`catalog-cat-link ${
                activeCategory === 'all' ? 'catalog-cat-link--active' : ''
              }`}
            >
              <span>جميع المنتجات</span>
              {typeof totalCount === 'number' && (
                <span className="catalog-cat-count">{totalCount}</span>
              )}
            </Link>
          </li>
          {orderedCategories.map((category) => {
            const targetSlug = category.routeSlug || category.slug || category.id;
            const isActive =
              activeCategory === targetSlug ||
              activeCategory === category.id ||
              (category.dbId && activeCategory === category.dbId);

            return (
              <li key={category.id || targetSlug}>
                <Link
                  to={`/category/${targetSlug}`}
                  className={`catalog-cat-link ${
                    category.isChild ? 'catalog-cat-link--child' : ''
                  } ${isActive ? 'catalog-cat-link--active' : ''}`}
                >
                  <span>{category.label || category.name}</span>
                  {typeof category.productCount === 'number' && (
                    <span className="catalog-cat-count">{category.productCount}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* التصنيفات الفرعية عند اختيار قسم محدد */}
      {subCategories.length > 0 && (
        <div className="catalog-filter-group">
          <label htmlFor="catalog-filter-subcategory" className="catalog-filter-group__label">
            التصنيف الفرعي
          </label>
          <select
            id="catalog-filter-subcategory"
            name="subCategory"
            className="input-field"
            value={activeSubCategory}
            onChange={(event) => onSubCategoryChange?.(event.target.value)}
            aria-label="تصفية حسب التصنيف الفرعي"
          >
            <option value="all">الكل في هذا القسم</option>
            {subCategories.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* الفلترة حسب السعر */}
      <div className="catalog-filter-group">
        <span className="catalog-filter-group__label">نطاق السعر (ج.م)</span>
        <label htmlFor="catalog-filter-min-price" className="sr-only">
          أقل سعر (ج.م)
        </label>
        <label htmlFor="catalog-filter-max-price" className="sr-only">
          أعلى سعر (ج.م)
        </label>
        <div className="catalog-price-row">
          <input
            id="catalog-filter-min-price"
            name="minPrice"
            type="number"
            min="0"
            inputMode="decimal"
            autoComplete="off"
            className="input-field"
            placeholder="من"
            value={minPrice}
            onChange={(event) =>
              onPriceChange?.({ minPrice: event.target.value, maxPrice })
            }
            aria-label="أقل سعر"
          />
          <input
            id="catalog-filter-max-price"
            name="maxPrice"
            type="number"
            min="0"
            inputMode="decimal"
            autoComplete="off"
            className="input-field"
            placeholder="إلى"
            value={maxPrice}
            onChange={(event) =>
              onPriceChange?.({ minPrice, maxPrice: event.target.value })
            }
            aria-label="أعلى سعر"
          />
        </div>
      </div>

      {/* التوفر والعروض */}
      <div className="catalog-filter-group">
        <span className="catalog-filter-group__label">خيارات إضافية</span>
        <label htmlFor="catalog-filter-in-stock" className="catalog-check">
          <input
            id="catalog-filter-in-stock"
            name="inStockOnly"
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => onInStockChange?.(event.target.checked)}
          />
          <span>المتوفر في المخزون فقط</span>
        </label>

        <label htmlFor="catalog-filter-offers-only" className="catalog-check">
          <input
            id="catalog-filter-offers-only"
            name="offersOnly"
            type="checkbox"
            checked={offersOnly}
            onChange={(event) => onOffersChange?.(event.target.checked)}
          />
          <span>العروض والخصومات فقط</span>
        </label>
      </div>
    </aside>
  );
}
