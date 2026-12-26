import { STORE_DEPARTMENTS } from '../../shared/config/brand.js';
import { hasSupabaseConfig, supabaseConfigStatus } from '../../database/supabaseClient.js';
import { fetchCatalog, fetchProductById } from '../../database/catalogRepository.js';
import { CATALOG_CATEGORIES } from './catalogMetadata.js';
import {
  mapCatalogFromDb,
  mapProductFromDb,
  STOREFRONT_TO_DB_ID,
} from './catalogMapper.js';

export { CATALOG_CATEGORIES };

const CACHE_TTL_MS = 60 * 1000;

let catalogCache = {
  categories: null,
  products: null,
  fetchedAt: 0,
};

let inflightCatalogPromise = null;

function isCacheFresh() {
  return (
    Array.isArray(catalogCache.categories) &&
    Array.isArray(catalogCache.products) &&
    Date.now() - catalogCache.fetchedAt < CACHE_TTL_MS
  );
}

/**
 * تفريغ ذاكرة الكتالوج المؤقتة لإعادة الجلب الفوري من Supabase.
 */
export function clearCatalogCache() {
  catalogCache = {
    categories: null,
    products: null,
    fetchedAt: 0,
  };
  inflightCatalogPromise = null;
}

/**
 * البحث عن بيانات قسم من خلال المعرف أو المسار (يدعم المعرفات الـ 14 القديمة ومسارات الواجهة الجديدة).
 */
export function getCategoryBySlug(slug, categories = []) {
  if (!slug) return null;
  const target = String(slug).trim();
  const mappedDbId = STOREFRONT_TO_DB_ID[target] || target;

  const liveList = Array.isArray(categories) ? categories : [];
  const fromLive =
    liveList.find(
      (cat) =>
        cat &&
        (cat.slug === target ||
          cat.id === target ||
          cat.dbId === target ||
          cat.routeSlug === target ||
          cat.dbId === mappedDbId)
    ) || null;
  if (fromLive) return fromLive;

  const fromStatic =
    CATALOG_CATEGORIES.find(
      (cat) =>
        cat.slug === target ||
        cat.id === target ||
        cat.dbId === target ||
        cat.dbId === mappedDbId
    ) || null;
  if (fromStatic) return fromStatic;

  const fallback = STORE_DEPARTMENTS.find((dept) => dept.id === target);
  return fallback
    ? {
        id: fallback.id,
        dbId: mappedDbId,
        slug: fallback.id,
        routeSlug: fallback.id,
        label: fallback.label,
        name: fallback.label,
        description: '',
        defaultOptionType: 'variant',
        subCategories: [],
      }
    : null;
}

async function loadLiveCatalog({ forceRefresh = false, includeHidden = false, client } = {}) {
  const canUseCache = !forceRefresh && !includeHidden && !client;
  if (canUseCache && isCacheFresh()) {
    return {
      categories: catalogCache.categories,
      products: catalogCache.products,
    };
  }

  if (canUseCache && inflightCatalogPromise) {
    return inflightCatalogPromise;
  }

  const runner = (async () => {
    const raw = await fetchCatalog({ includeHidden, client });
    const mapped = mapCatalogFromDb(raw, {
      supabaseUrl: supabaseConfigStatus?.url || '',
    });

    if (!includeHidden && !client) {
      catalogCache = {
        categories: mapped.categories,
        products: mapped.products,
        fetchedAt: Date.now(),
      };
    }

    return mapped;
  })();

  if (canUseCache) {
    inflightCatalogPromise = runner.finally(() => {
      inflightCatalogPromise = null;
    });
    return inflightCatalogPromise;
  }

  return runner;
}

/**
 * طبقة خدمات الكتالوج المرتبطة بـ Supabase لقراءة الأقسام والمنتجات الحقيقية.
 */
export const catalogService = {
  get isConnected() {
    return hasSupabaseConfig();
  },

  async getCatalog(options = {}) {
    return loadLiveCatalog(options);
  },

  async getCategories(options = {}) {
    const { categories } = await loadLiveCatalog(options);
    return categories;
  },

  async getProducts(options = {}) {
    const { products } = await loadLiveCatalog(options);
    return products;
  },

  async getProductBySlug(slug, options = {}) {
    if (!slug) return null;
    const target = String(slug).trim();

    if (!options.forceRefresh && !options.client && isCacheFresh()) {
      const fromCache = catalogCache.products.find(
        (item) => item.slug === target || item.id === target
      );
      if (fromCache) return fromCache;
    }

    try {
      const { products } = await loadLiveCatalog(options);
      const found = products.find((item) => item.slug === target || item.id === target);
      if (found) return found;
    } catch (err) {
      if (options.directFallback !== true) {
        throw err;
      }
    }

    const row = await fetchProductById(target, {
      includeHidden: Boolean(options.includeHidden),
      client: options.client,
    });
    return row
      ? mapProductFromDb(row, {}, supabaseConfigStatus?.url || '')
      : null;
  },
};
