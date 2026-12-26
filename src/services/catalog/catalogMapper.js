import { CATALOG_CATEGORIES } from './catalogMetadata.js';
import {
  CURRENCY_DEFAULT,
  formatCurrency,
  normalizeProduct,
} from './productModel.js';
import { normalizeArabicText } from './productFilters.js';
import { resolveProductMedia } from './productArtwork.js';

/**
 * خريطة مطابقة معرفات الأقسام بين قاعدة البيانات القديمة ومسارات الواجهة الجديدة.
 */
export const DB_TO_STOREFRONT_SLUG = {
  beans: 'blends',
  french: 'french-coffee',
  pure: 'single-origin',
  instant: 'instant',
  drinks: 'beverages',
  copper: 'copper-tools',
  specialty: 'specialty-gear',
};

export const STOREFRONT_TO_DB_ID = {
  blends: 'beans',
  beans: 'beans',
  'french-coffee': 'french',
  french: 'french',
  'single-origin': 'pure',
  pure: 'pure',
  brazil: 'brazil',
  brazilian: 'brazil',
  ethiopia: 'ethiopia',
  ethiopian: 'ethiopia',
  colombia: 'colombia',
  colombian: 'colombia',
  india: 'india',
  indian: 'india',
  instant: 'instant',
  beverages: 'drinks',
  drinks: 'drinks',
  'copper-tools': 'copper',
  copper: 'copper',
  'specialty-gear': 'specialty',
  specialty: 'specialty',
  barista: 'barista',
  sauce: 'sauce',
  supplies: 'supplies',
};

const PURE_ORIGIN_SLUGS = {
  برازيلي: 'brazil',
  البرازيلي: 'brazil',
  إثيوبي: 'ethiopia',
  اثيوبي: 'ethiopia',
  الإثيوبي: 'ethiopia',
  كولمبي: 'colombia',
  كولومبي: 'colombia',
  الكولومبي: 'colombia',
  الكولمبي: 'colombia',
  هندي: 'india',
  الهندي: 'india',
};

const BLEND_STANDARD_WEIGHTS = [125, 250, 500, 1000, 2000];
const PURE_STANDARD_WEIGHTS = [50, 100, 250, 500, 1000, 2000];

const BADGE_LABELS = {
  best: 'الأكثر مبيعًا',
  featured: 'مميز',
  new: 'جديد',
};

function formatWeightLabel(grams) {
  if (grams >= 1000) {
    const kg = grams / 1000;
    return Number.isInteger(kg) ? `${kg} كيلو` : `${kg.toFixed(2).replace(/\.?0+$/, '')} كيلو`;
  }
  return `${grams} جم`;
}

function toFiniteNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function findStaticCategoryMeta(dbId, routeSlug) {
  return (
    CATALOG_CATEGORIES.find(
      (cat) => cat.id === routeSlug || cat.slug === routeSlug || cat.id === dbId || cat.slug === dbId
    ) || null
  );
}

/**
 * تحديد ما إذا كان المنتج ينتمي لمجموعة القهوة الفرنسية.
 */
export function isFrenchProductRow(raw) {
  if (!raw) return false;
  if (raw.cat === 'french') return true;
  const groupNorm = normalizeArabicText(raw.group_name || '');
  return groupNorm.includes('فرنساوي') || groupNorm.includes('فرنسي');
}

/**
 * استخراج معرفات التصنيفات الفرعية المطابقة للمنتج (للربط الدقيق مع البحث والفلاتر).
 */
export function resolveProductCategoryKeys(raw) {
  const dbCat = String(raw?.cat ?? '').trim();
  const origin = String(raw?.origin ?? '').trim();
  const groupNorm = normalizeArabicText(raw?.group_name || '');
  const keys = new Set();

  if (dbCat) {
    keys.add(dbCat);
    if (DB_TO_STOREFRONT_SLUG[dbCat]) {
      keys.add(DB_TO_STOREFRONT_SLUG[dbCat]);
    }
  }

  if (isFrenchProductRow(raw)) {
    keys.add('french');
    keys.add('french-coffee');
  }

  if (dbCat === 'pure') {
    keys.add('single-origin');
    const normalizedOrigin = normalizeArabicText(origin);
    for (const [label, slug] of Object.entries(PURE_ORIGIN_SLUGS)) {
      if (normalizeArabicText(label) === normalizedOrigin) {
        keys.add(slug);
      }
    }
  }

  if (['brazil', 'ethiopia', 'colombia', 'india'].includes(dbCat)) {
    keys.add('pure');
    keys.add('single-origin');
  }

  if (dbCat === 'barista' || dbCat === 'specialty') {
    keys.add('barista');
    keys.add('specialty');
    keys.add('specialty-gear');
  }

  if (dbCat === 'copper' && (groupNorm.includes('باريستا') || groupNorm.includes('مختص'))) {
    keys.add('specialty');
    keys.add('specialty-gear');
    keys.add('barista');
  }

  return Array.from(keys);
}

/**
 * حساب نسبة أو قائمة خيارات المنتج حسب نوع الوحدة في قاعدة البيانات (`kg`, `cup`, `piece`).
 */
function buildVariantsForUnit(raw) {
  const unit = String(raw?.unit || 'piece').trim().toLowerCase();
  const visible = raw?.visible !== false;
  const skuPrefix = String(raw?.id || '').toUpperCase();

  if (unit === 'kg') {
    const perKg = toFiniteNumberOrNull(raw.per_kg);
    const spicedPerKg = toFiniteNumberOrNull(raw.spiced_per_kg);
    if (perKg === null || perKg <= 0) {
      return {
        optionType: 'weight',
        optionLabel: 'الوزن',
        basePrice: null,
        variants: [],
      };
    }

    const isPure = raw.cat === 'pure' || ['brazil', 'ethiopia', 'colombia', 'india'].includes(raw.cat);
    const weights = isPure ? PURE_STANDARD_WEIGHTS : BLEND_STANDARD_WEIGHTS;
    const hasSpicedOption = spicedPerKg !== null && spicedPerKg > 0;
    const variants = [];

    for (const grams of weights) {
      const weightText = formatWeightLabel(grams);
      const plainPrice = Math.round(perKg * grams) / 1000;
      variants.push({
        id: `kg-${grams}-plain`,
        label: hasSpicedOption ? `${weightText} · سادة` : weightText,
        unitType: 'weight',
        grams,
        spiced: false,
        price: plainPrice,
        compareAtPrice: null,
        stock: null,
        inStock: visible,
        sku: `${skuPrefix}-${grams}G-PL`,
      });

      if (hasSpicedOption) {
        const spicedPrice = Math.round(spicedPerKg * grams) / 1000;
        variants.push({
          id: `kg-${grams}-spiced`,
          label: `${weightText} · محوج`,
          unitType: 'weight',
          grams,
          spiced: true,
          price: spicedPrice,
          compareAtPrice: null,
          stock: null,
          inStock: visible,
          sku: `${skuPrefix}-${grams}G-SP`,
        });
      }
    }

    return {
      optionType: 'weight',
      optionLabel: hasSpicedOption ? 'الوزن والتحويجة' : 'الوزن',
      basePrice: variants[0]?.price ?? perKg,
      variants,
    };
  }

  if (unit === 'cup') {
    const priceS = toFiniteNumberOrNull(raw.price_s);
    const priceD = toFiniteNumberOrNull(raw.price_d);
    const variants = [];

    if (priceS !== null && priceS > 0) {
      variants.push({
        id: 'size-s',
        label: 'حجم سنجل (S)',
        unitType: 'size',
        size: 'S',
        price: priceS,
        compareAtPrice: null,
        stock: null,
        inStock: visible,
        sku: `${skuPrefix}-S`,
      });
    }

    if (priceD !== null && priceD > 0) {
      variants.push({
        id: 'size-d',
        label: 'حجم دبل (D)',
        unitType: 'size',
        size: 'D',
        price: priceD,
        compareAtPrice: null,
        stock: null,
        inStock: visible,
        sku: `${skuPrefix}-D`,
      });
    }

    return {
      optionType: 'size',
      optionLabel: 'الحجم',
      basePrice: variants[0]?.price ?? priceD ?? priceS ?? null,
      variants,
    };
  }

  // default: 'piece'
  const piecePrice = toFiniteNumberOrNull(raw.price);
  return {
    optionType: raw.bag ? 'variant' : 'none',
    optionLabel: raw.bag ? 'نوع العبوة' : null,
    basePrice: piecePrice,
    variants: [],
  };
}

function buildAutoSummary(raw, { perKg, spicedPerKg, priceD, priceS, basePrice, categoryName }) {
  const unit = String(raw?.unit || 'piece').trim().toLowerCase();

  if (raw.description && String(raw.description).trim()) {
    return String(raw.description).trim();
  }

  if (unit === 'kg' && perKg) {
    const minWeightText =
      raw.cat === 'pure' ? '50 جم' : '125 جم';
    const spicedText = spicedPerKg
      ? ` — متوفرة سادة (${formatCurrency(perKg)}) أو محوج (${formatCurrency(spicedPerKg)})`
      : '';
    const bagText = raw.bag ? ` — كيس ${raw.bag}` : '';
    return `سعر الكيلو ${formatCurrency(perKg)}، وتُجهز طازجة حسب الوزن بدءًا من ${minWeightText}${spicedText}${bagText}.`;
  }

  if (unit === 'cup') {
    if (priceD && priceS) {
      return `يُحضر طازجًا بحجم سنجل S (${formatCurrency(priceS)}) أو دبل D (${formatCurrency(priceD)}).`;
    }
    if (priceD) {
      return `مشروب طازج من قسم ${categoryName || 'المشروبات'} — ${formatCurrency(priceD)}.`;
    }
  }

  if (basePrice !== null) {
    return `من قسم ${raw.group_name || categoryName || 'بن تهامة'} — سعر القطعة ${formatCurrency(basePrice)}.`;
  }

  return '';
}

function buildSpecifications(raw, categoryName) {
  const specs = [];
  const unit = String(raw?.unit || 'piece').trim().toLowerCase();

  if (categoryName) {
    specs.push({ label: 'القسم', value: categoryName });
  }
  if (raw.group_name && raw.group_name !== categoryName) {
    specs.push({ label: 'المجموعة', value: String(raw.group_name) });
  }
  if (raw.origin) {
    specs.push({ label: 'المنشأ', value: String(raw.origin) });
  }

  if (unit === 'kg') {
    specs.push({ label: 'وحدة التسعير', value: 'بالوزن (من الجرام حتى الكيلو)' });
    if (raw.per_kg !== null && raw.per_kg !== undefined) {
      specs.push({ label: 'سعر الكيلو (سادة)', value: formatCurrency(raw.per_kg) });
    }
    if (raw.spiced_per_kg !== null && raw.spiced_per_kg !== undefined) {
      specs.push({ label: 'سعر الكيلو (محوج)', value: formatCurrency(raw.spiced_per_kg) });
    }
  } else if (unit === 'cup') {
    specs.push({ label: 'وحدة التقديم', value: 'كوب' });
    if (raw.price_s !== null && raw.price_s !== undefined) {
      specs.push({ label: 'سعر الحجم سنجل (S)', value: formatCurrency(raw.price_s) });
    }
    if (raw.price_d !== null && raw.price_d !== undefined) {
      specs.push({ label: 'سعر الحجم دبل (D)', value: formatCurrency(raw.price_d) });
    }
  } else {
    specs.push({ label: 'وحدة البيع', value: 'بالقطعة' });
    if (raw.price !== null && raw.price !== undefined) {
      specs.push({ label: 'سعر القطعة', value: formatCurrency(raw.price) });
    }
  }

  if (raw.bag) {
    specs.push({ label: 'العبوة', value: String(raw.bag) });
  }

  return specs;
}

function buildSearchKeywords(raw, categoryName) {
  const parts = [
    raw.id,
    raw.name,
    raw.cat,
    raw.group_name,
    raw.origin,
    raw.bag,
    raw.description,
    categoryName,
    raw.badge ? BADGE_LABELS[raw.badge] : '',
  ];

  const text = parts.filter(Boolean).join(' ');
  const aliases = [];

  if (/اكسيتشن|اكسيبشن/.test(text)) aliases.push('اكسبشن');
  if (/افريست/.test(text)) aliases.push('افرست أفرست');
  if (/كولمبي/.test(text)) aliases.push('كولومبي');
  if (/إثيوبي|اثيوبي/.test(text)) aliases.push('حبشي إثيوبي اثيوبي');
  if (/إسبريسو|اسبريسو/.test(text)) aliases.push('اسبرسو إسبريسو اسبريسو');
  if (/نسبريسو/.test(text)) aliases.push('نسبرسو نسبريسو');
  if (/فرنساوي/.test(text)) aliases.push('قهوة فرنسية فرنسي');

  return [text, ...aliases].filter(Boolean).join(' ');
}

/**
 * تحويل صف قسم من Supabase إلى كائن قسم متوافق مع جميع صفحات الواجهة الجديدة دون فقد أي بيانات.
 */
export function mapCategoryFromDb(rawCategory, allProducts = []) {
  if (!rawCategory || typeof rawCategory !== 'object') return null;

  const dbId = String(rawCategory.id ?? '').trim();
  const routeSlug = DB_TO_STOREFRONT_SLUG[dbId] || dbId;
  const staticMeta = findStaticCategoryMeta(dbId, routeSlug);

  const matchingProducts = allProducts.filter((product) => {
    if (!product) return false;
    const keys = product.categoryMatchKeys || [product.categorySlug, product.categoryId];
    return keys.includes(dbId) || keys.includes(routeSlug);
  });

  const subCatMap = new Map();
  if (dbId === 'french' && Array.isArray(staticMeta?.subCategories) && staticMeta.subCategories.length > 0) {
    for (const sc of staticMeta.subCategories) {
      subCatMap.set(sc.id, sc);
    }
  } else {
    for (const product of matchingProducts) {
      const sub = String(product.subCategory || '').trim();
      if (sub && !subCatMap.has(sub)) {
        subCatMap.set(sub, { id: sub, label: sub });
      }
    }
    if (subCatMap.size === 0 && staticMeta?.subCategories) {
      for (const sc of staticMeta.subCategories) {
        subCatMap.set(sc.id, sc);
      }
    }
  }

  return {
    id: dbId,
    dbId,
    slug: routeSlug,
    routeSlug,
    legacyId: dbId,
    name: String(rawCategory.name || staticMeta?.label || dbId),
    label: String(rawCategory.name || staticMeta?.label || dbId),
    blurb: String(rawCategory.blurb || staticMeta?.description || ''),
    description: String(rawCategory.blurb || staticMeta?.description || ''),
    origin: rawCategory.origin ?? null,
    parent: rawCategory.parent ?? null,
    sortOrder: toFiniteNumberOrNull(rawCategory.sort_order) ?? 999,
    visible: rawCategory.visible !== false,
    defaultOptionType: staticMeta?.defaultOptionType || 'variant',
    subCategories: Array.from(subCatMap.values()),
    productCount: matchingProducts.length,
    createdAt: rawCategory.created_at ?? null,
    updatedAt: rawCategory.updated_at ?? null,
    rawMetadata: { ...rawCategory },
  };
}

/**
 * تحويل صف منتج من Supabase (بأعمدته القديمة: unit, per_kg, spiced_per_kg, price_d, price_s, price...)
 * إلى نموذج المنتج الموحد للواجهة الجديدة دون فقد أي بيانات.
 */
export function mapProductFromDb(rawProduct, categoryIndex = {}, supabaseUrl) {
  if (!rawProduct || typeof rawProduct !== 'object') return null;

  const id = String(rawProduct.id ?? '').trim();
  if (!id) return null;

  const dbCat = String(rawProduct.cat ?? '').trim();
  const isFrench = isFrenchProductRow(rawProduct);
  const effectiveRouteSlug = isFrench
    ? 'french-coffee'
    : DB_TO_STOREFRONT_SLUG[dbCat] || dbCat;

  const catObj =
    (isFrench && categoryIndex.french) ||
    categoryIndex[dbCat] ||
    findStaticCategoryMeta(dbCat, effectiveRouteSlug);

  const categoryName = String(
    catObj?.name || catObj?.label || rawProduct.group_name || dbCat
  );

  const perKg = toFiniteNumberOrNull(rawProduct.per_kg);
  const spicedPerKg = toFiniteNumberOrNull(rawProduct.spiced_per_kg);
  const priceD = toFiniteNumberOrNull(rawProduct.price_d);
  const priceS = toFiniteNumberOrNull(rawProduct.price_s);
  const piecePrice = toFiniteNumberOrNull(rawProduct.price);

  const variantBundle = buildVariantsForUnit(rawProduct);
  const media = resolveProductMedia({
    id,
    image: rawProduct.image,
    name: rawProduct.name,
    fit: rawProduct.fit,
    supabaseUrl,
  });

  const subCategory = String(rawProduct.origin || rawProduct.group_name || '').trim();
  const badge = rawProduct.badge ? String(rawProduct.badge).trim() : null;
  const visible = rawProduct.visible !== false;
  const autoSummary = buildAutoSummary(rawProduct, {
    perKg,
    spicedPerKg,
    priceD,
    priceS,
    basePrice: variantBundle.basePrice,
    categoryName,
  });

  const baseNormalized = normalizeProduct({
    id,
    slug: id,
    name: String(rawProduct.name ?? id),
    shortDescription: autoSummary,
    description:
      rawProduct.description && String(rawProduct.description).trim()
        ? String(rawProduct.description).trim()
        : autoSummary,
    categoryId: dbCat,
    categorySlug: effectiveRouteSlug,
    categoryName,
    subCategory,
    optionType: variantBundle.optionType,
    optionLabel: variantBundle.optionLabel,
    currency: CURRENCY_DEFAULT,
    basePrice: variantBundle.basePrice,
    compareAtPrice: null,
    stock: null,
    inStock: visible,
    sku: id.toUpperCase(),
    rating: 0,
    reviewCount: 0,
    salesCount: badge === 'best' ? 100 : badge === 'featured' ? 50 : 0,
    isOffer: false,
    isFeatured: badge === 'featured' || badge === 'best',
    createdAt: rawProduct.created_at ?? null,
    images: media.images,
    variants: variantBundle.variants,
    specifications: buildSpecifications(rawProduct, categoryName),
    relatedIds: [],
  });

  return {
    ...baseNormalized,
    dbCategoryId: dbCat,
    categoryMatchKeys: resolveProductCategoryKeys(rawProduct),
    groupName: rawProduct.group_name ?? null,
    origin: rawProduct.origin ?? null,
    unitType: String(rawProduct.unit || 'piece').trim().toLowerCase(),
    perKg,
    spicedPerKg,
    priceD,
    priceS,
    unitPrice: piecePrice,
    bag: rawProduct.bag ?? null,
    fit: rawProduct.fit ?? null,
    badge,
    badgeLabel: badge ? BADGE_LABELS[badge] || badge : null,
    isBestseller: badge === 'best',
    isNew: badge === 'new',
    visible,
    sortOrder: toFiniteNumberOrNull(rawProduct.sort_order) ?? 0,
    imageUrl: media.images[0]?.url || '',
    imageCrop: media.imageCrop,
    imageFit: media.imageFit,
    searchKeywords: buildSearchKeywords(rawProduct, categoryName),
    updatedAt: rawProduct.updated_at ?? null,
    rawMetadata: { ...rawProduct },
  };
}

/**
 * بناء خريطة الأقسام السريعة وتحويل قائمتي الأقسام والمنتجات معًا.
 */
export function mapCatalogFromDb({ categories = [], products = [] } = {}, options = {}) {
  const categoryIndex = {};
  for (const rawCat of categories) {
    if (rawCat && rawCat.id) {
      categoryIndex[rawCat.id] = rawCat;
    }
  }

  const mappedProducts = products
    .map((row) => mapProductFromDb(row, categoryIndex, options.supabaseUrl))
    .filter(Boolean);

  const mappedCategories = categories
    .map((row) => mapCategoryFromDb(row, mappedProducts))
    .filter(Boolean);

  return {
    categories: mappedCategories,
    products: mappedProducts,
  };
}
