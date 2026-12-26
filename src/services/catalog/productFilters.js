import { getProductPriceBounds, getStockMeta } from './productModel.js';

export const SORT_OPTIONS = [
  { id: 'featured', label: 'المقترحة' },
  { id: 'bestselling', label: 'الأكثر مبيعًا' },
  { id: 'newest', label: 'الأحدث' },
  { id: 'price_asc', label: 'السعر: من الأقل إلى الأعلى' },
  { id: 'price_desc', label: 'السعر: من الأعلى إلى الأقل' },
];

/**
 * تطبيع النص العربي للبحث المرن (إزالة التشكيل وتوحيد الألف والتاء المربوطة).
 */
export function normalizeArabicText(value) {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

const CATEGORY_SLUG_ALIASES = {
  brazilian: 'brazil',
  ethiopian: 'ethiopia',
  colombian: 'colombia',
  indian: 'india',
};

const SUBCATEGORY_TEXT_ALIASES = {
  light: ['فاتح'],
  medium: ['وسط'],
  dark: ['غامق'],
  special: ['مخصوص'],
  exception: ['اكسبشن', 'اكسيتشن'],
  global: ['جلوبال'],
  espresso: ['اسبرسو', 'اسبريسو'],
  brazil: ['برازيلي', 'البرازيلي'],
  brazilian: ['برازيلي', 'البرازيلي'],
  ethiopia: ['اثيوبي', 'الاثيوبي', 'حبشي'],
  ethiopian: ['اثيوبي', 'الاثيوبي', 'حبشي'],
  colombia: ['كولومبي', 'كولمبي', 'الكولومبي', 'الكولمبي'],
  colombian: ['كولومبي', 'كولمبي', 'الكولومبي', 'الكولمبي'],
  india: ['هندي', 'الهندي'],
  indian: ['هندي', 'الهندي'],
  'french-classic': ['كلاسيك', 'classic'],
  'classic-french': ['كلاسيك', 'classic'],
  'french-flavored': ['بندق', 'كراميل', 'موكا', 'تورينو', 'تفاح', 'كوفي مكس'],
  'hazelnut-french': ['بندق', 'كراميل', 'موكا', 'تورينو', 'تفاح', 'كوفي مكس'],
};

function getEffectiveAvailability(product) {
  if (product.inStock === false) return false;
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants.some((v) => getStockMeta(v.stock, v.inStock).available);
  }
  return getStockMeta(product.stock, product.inStock).available;
}

function hasProductDiscount(product) {
  if (product.isOffer) return true;
  if (
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    product.basePrice !== null &&
    product.basePrice !== undefined &&
    Number(product.compareAtPrice) > Number(product.basePrice)
  ) {
    return true;
  }
  if (Array.isArray(product.variants)) {
    return product.variants.some(
      (v) =>
        v &&
        v.compareAtPrice !== null &&
        v.compareAtPrice !== undefined &&
        Number(v.compareAtPrice) > Number(v.price)
    );
  }
  return false;
}

/**
 * تصفية وترتيب قائمة المنتجات حسب البحث والتصنيف والسعر والتوفر والترتيب.
 */
export function filterAndSortProducts(products = [], criteria = {}) {
  const {
    query = '',
    category = 'all',
    subCategory = 'all',
    minPrice = '',
    maxPrice = '',
    inStockOnly = false,
    offersOnly = false,
    sortBy = 'featured',
  } = criteria;

  const normalizedQuery = normalizeArabicText(query);
  const parsedMin = minPrice !== '' && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : null;
  const parsedMax = maxPrice !== '' && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : null;

  const filtered = products.filter((product) => {
    if (!product) return false;

    if (category && category !== 'all') {
      const resolvedCategory = CATEGORY_SLUG_ALIASES[category] || category;
      const matchKeys = Array.isArray(product.categoryMatchKeys)
        ? product.categoryMatchKeys
        : [];
      const matchesCategory =
        product.categorySlug === resolvedCategory ||
        product.categoryId === resolvedCategory ||
        product.dbCategoryId === resolvedCategory ||
        matchKeys.includes(resolvedCategory);
      if (!matchesCategory) return false;
    }

    if (subCategory && subCategory !== 'all') {
      const normalizedTarget = normalizeArabicText(subCategory);
      const aliasTokens = SUBCATEGORY_TEXT_ALIASES[subCategory] || null;
      const matchesDirect =
        product.subCategory === subCategory ||
        normalizeArabicText(product.subCategory) === normalizedTarget ||
        normalizeArabicText(product.groupName) === normalizedTarget ||
        normalizeArabicText(product.origin) === normalizedTarget ||
        (Array.isArray(product.categoryMatchKeys) && product.categoryMatchKeys.includes(subCategory));

      const productSearchBlob = normalizeArabicText(
        `${product.name} ${product.subCategory} ${product.groupName} ${product.origin} ${product.searchKeywords || ''}`
      );
      const matchesAlias =
        Array.isArray(aliasTokens) &&
        aliasTokens.some((token) => productSearchBlob.includes(normalizeArabicText(token)));

      if (!matchesDirect && !matchesAlias) return false;
    }

    if (inStockOnly && !getEffectiveAvailability(product)) {
      return false;
    }

    if (offersOnly && !hasProductDiscount(product)) {
      return false;
    }

    const { minPrice: pMin, maxPrice: pMax } = getProductPriceBounds(product);
    if (parsedMin !== null && (pMax === null || pMax < parsedMin)) {
      return false;
    }
    if (parsedMax !== null && (pMin === null || pMin > parsedMax)) {
      return false;
    }

    if (normalizedQuery) {
      const haystack = normalizeArabicText(
        [
          product.name,
          product.shortDescription,
          product.description,
          product.categoryName,
          product.subCategory,
          product.groupName,
          product.origin,
          product.searchKeywords,
          ...(product.specifications || []).map((s) => `${s.label} ${s.value}`),
        ].join(' ')
      );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  sorted.sort((a, b) => {
    const boundsA = getProductPriceBounds(a);
    const boundsB = getProductPriceBounds(b);
    const priceA = boundsA.minPrice ?? Number.MAX_SAFE_INTEGER;
    const priceB = boundsB.minPrice ?? Number.MAX_SAFE_INTEGER;

    switch (sortBy) {
      case 'price_asc':
        return priceA - priceB;
      case 'price_desc':
        return (boundsB.maxPrice ?? -1) - (boundsA.maxPrice ?? -1);
      case 'bestselling': {
        const bestDiff =
          Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller));
        if (bestDiff !== 0) return bestDiff;
        const salesDiff = (b.salesCount || 0) - (a.salesCount || 0);
        if (salesDiff !== 0) return salesDiff;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      }
      case 'newest': {
        const newDiff = Number(Boolean(b.isNew)) - Number(Boolean(a.isNew));
        if (newDiff !== 0) return newDiff;
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      }
      case 'featured':
      default: {
        const featDiff =
          Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
        if (featDiff !== 0) return featDiff;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      }
    }
  });

  return sorted;
}

/**
 * استخراج منتجات مشابهة من نفس التصنيف أو حسب المعرفات المرتبطة.
 */
export function findSimilarProducts(product, allProducts = [], limit = 4) {
  if (!product || !Array.isArray(allProducts) || allProducts.length === 0) {
    return [];
  }

  const others = allProducts.filter((item) => item && item.id !== product.id);
  const explicitSet = new Set(product.relatedIds || []);

  const ranked = others.sort((a, b) => {
    const aExplicit = explicitSet.has(a.id) ? 2 : 0;
    const bExplicit = explicitSet.has(b.id) ? 2 : 0;
    const aSameCat =
      a.categorySlug === product.categorySlug || a.dbCategoryId === product.dbCategoryId
        ? 1
        : 0;
    const bSameCat =
      b.categorySlug === product.categorySlug || b.dbCategoryId === product.dbCategoryId
        ? 1
        : 0;
    return bExplicit + bSameCat - (aExplicit + aSameCat);
  });

  return ranked
    .filter(
      (item) =>
        explicitSet.has(item.id) ||
        item.categorySlug === product.categorySlug ||
        item.dbCategoryId === product.dbCategoryId
    )
    .slice(0, limit);
}
