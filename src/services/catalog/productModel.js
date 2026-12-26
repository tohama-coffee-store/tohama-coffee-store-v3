/**
 * نموذج البيانات المرن لمنتجات متجر بن تهامة – TOHAMA COFFEE
 * مُصمّم ليتكامل مباشرة مع Supabase لاحقًا دون افتراض أن جميع المنتجات لها أوزان؛
 * حيث يدعم الأوزان (للبن)، والأحجام (للمشروبات)، والسعات والمقاسات (للأدوات النحاسية والمختصة)،
 * بالإضافة إلى المنتجات البسيطة ذات السعر الواحد.
 */

export const OPTION_TYPE_LABELS = {
  weight: 'الوزن',
  size: 'الحجم',
  capacity: 'السعة',
  grind: 'درجة الطحن',
  variant: 'الخيار',
  none: null,
};

export const CURRENCY_DEFAULT = 'ج.م';

/**
 * تنسيق السعر باللغة العربية والأرقام الواضحة.
 */
export function formatCurrency(amount, currency = CURRENCY_DEFAULT) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '';
  }

  const numeric = Number(amount);
  const formatted = new Intl.NumberFormat('ar-EG', {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numeric);

  return `${formatted} ${currency}`;
}

/**
 * استخراج التسمية العربية المناسبة لنوع خيار المنتج.
 */
export function getOptionLabel(product) {
  if (!product) return null;
  if (product.optionLabel) return product.optionLabel;
  if (product.optionType && product.optionType in OPTION_TYPE_LABELS) {
    return OPTION_TYPE_LABELS[product.optionType];
  }
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return OPTION_TYPE_LABELS[product.variants[0].unitType] || OPTION_TYPE_LABELS.variant;
  }
  return null;
}

/**
 * حساب نسبة الخصم بين السعر الحالي والسعر قبل الخصم.
 */
export function calculateDiscountPercent(price, compareAtPrice) {
  const p = Number(price);
  const c = Number(compareAtPrice);
  if (!Number.isFinite(p) || !Number.isFinite(c) || c <= 0 || c <= p) {
    return 0;
  }
  return Math.round(((c - p) / c) * 100);
}

/**
 * تحديد حالة المخزون بالعربية ولون الشارة الدلالي.
 */
export function getStockMeta(stock, inStockFlag) {
  const hasNumericStock = stock !== null && stock !== undefined && !Number.isNaN(Number(stock));
  const qty = hasNumericStock ? Number(stock) : null;

  if (inStockFlag === false || (qty !== null && qty <= 0)) {
    return {
      status: 'out_of_stock',
      label: 'غير متوفر حاليًا',
      tone: 'danger',
      available: false,
      maxQuantity: 0,
    };
  }

  if (qty !== null && qty > 0 && qty <= 5) {
    return {
      status: 'low_stock',
      label: `متبقي ${qty} فقط`,
      tone: 'warning',
      available: true,
      maxQuantity: qty,
    };
  }

  return {
    status: 'in_stock',
    label: 'متوفر في المخزون',
    tone: 'success',
    available: true,
    maxQuantity: qty ?? 99,
  };
}

/**
 * تطبيع صف منتج خام (مثل القادم من Supabase) إلى بنية موحدة آمنة للواجهة.
 */
export function normalizeProduct(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const variants = Array.isArray(raw.variants)
    ? raw.variants
        .filter((v) => v && v.label !== undefined && v.price !== undefined)
        .map((v, index) => ({
          id: String(v.id ?? `variant-${index}`),
          label: String(v.label),
          unitType: v.unitType || raw.optionType || 'variant',
          price: Number(v.price),
          compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
          stock: v.stock !== undefined && v.stock !== null ? Number(v.stock) : null,
          inStock: v.inStock !== false,
          sku: v.sku ? String(v.sku) : '',
          imageUrl: v.imageUrl || null,
        }))
    : [];

  const images = Array.isArray(raw.images)
    ? raw.images
        .filter((img) => img && (typeof img === 'string' || img.url))
        .map((img, index) =>
          typeof img === 'string'
            ? { id: `img-${index}`, url: img, alt: raw.name || '' }
            : { id: String(img.id ?? `img-${index}`), url: img.url, alt: img.alt || raw.name || '' }
        )
    : [];

  return {
    id: String(raw.id ?? raw.slug ?? ''),
    slug: String(raw.slug ?? raw.id ?? ''),
    name: String(raw.name ?? ''),
    shortDescription: String(raw.shortDescription ?? raw.short_description ?? ''),
    description: String(raw.description ?? ''),
    categoryId: String(raw.categoryId ?? raw.category_id ?? ''),
    categorySlug: String(raw.categorySlug ?? raw.category_slug ?? raw.categoryId ?? ''),
    categoryName: String(raw.categoryName ?? raw.category_name ?? ''),
    subCategory: String(raw.subCategory ?? raw.sub_category ?? ''),
    optionType: raw.optionType ?? raw.option_type ?? (variants.length > 0 ? 'variant' : 'none'),
    optionLabel: raw.optionLabel ?? raw.option_label ?? null,
    currency: raw.currency || CURRENCY_DEFAULT,
    basePrice: raw.basePrice !== undefined && raw.basePrice !== null ? Number(raw.basePrice) : null,
    compareAtPrice:
      raw.compareAtPrice !== undefined && raw.compareAtPrice !== null
        ? Number(raw.compareAtPrice)
        : null,
    stock: raw.stock !== undefined && raw.stock !== null ? Number(raw.stock) : null,
    inStock: raw.inStock !== false && raw.in_stock !== false && raw.visible !== false,
    sku: raw.sku ? String(raw.sku) : '',
    rating: raw.rating ? Number(raw.rating) : 0,
    reviewCount: raw.reviewCount ?? raw.review_count ?? 0,
    salesCount: raw.salesCount ?? raw.sales_count ?? 0,
    isOffer: Boolean(raw.isOffer ?? raw.is_offer),
    isFeatured: Boolean(raw.isFeatured ?? raw.is_featured),
    createdAt: raw.createdAt ?? raw.created_at ?? null,
    images,
    imageUrl: raw.imageUrl || images[0]?.url || '',
    imageCrop: raw.imageCrop ?? null,
    variants,
    specifications: Array.isArray(raw.specifications) ? raw.specifications : [],
    relatedIds: Array.isArray(raw.relatedIds ?? raw.related_ids)
      ? raw.relatedIds ?? raw.related_ids
      : [],
    dbCategoryId: raw.dbCategoryId ?? raw.cat ?? raw.categoryId ?? '',
    categoryMatchKeys: Array.isArray(raw.categoryMatchKeys)
      ? raw.categoryMatchKeys
      : undefined,
    searchKeywords: raw.searchKeywords ? String(raw.searchKeywords) : undefined,
    badge: raw.badge ?? null,
    badgeLabel: raw.badgeLabel ?? null,
    isBestseller: Boolean(raw.isBestseller ?? raw.badge === 'best'),
    isNew: Boolean(raw.isNew ?? raw.badge === 'new'),
    unitType: raw.unitType ?? raw.unit ?? undefined,
    groupName: raw.groupName ?? raw.group_name ?? null,
    origin: raw.origin ?? null,
    visible: raw.visible !== false,
    sortOrder:
      raw.sortOrder !== undefined && raw.sortOrder !== null
        ? Number(raw.sortOrder)
        : raw.sort_order !== undefined && raw.sort_order !== null
          ? Number(raw.sort_order)
          : 0,
    rawMetadata: raw.rawMetadata ?? undefined,
  };
}

/**
 * استخراج السعر والحالة الفعّالة لخيار محدد (وزن / حجم / سعة) أو للمنتج نفسه.
 */
export function resolveProductSelection(product, variantId) {
  if (!product) return null;

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const hasRequestedId =
    variantId !== null && variantId !== undefined && String(variantId).trim() !== '';

  const selectedVariant = hasRequestedId
    ? variants.find((v) => String(v.id) === String(variantId)) || variants[0] || null
    : variants.find((v) => getStockMeta(v.stock, v.inStock).available) ||
      variants[0] ||
      null;

  const price = selectedVariant ? selectedVariant.price : product.basePrice;
  const compareAtPrice = selectedVariant
    ? selectedVariant.compareAtPrice
    : product.compareAtPrice;
  const stock = selectedVariant ? selectedVariant.stock : product.stock;
  const inStockFlag =
    product.inStock === false
      ? false
      : selectedVariant
        ? selectedVariant.inStock
        : product.inStock;
  const sku = selectedVariant?.sku || product.sku || '';
  const stockMeta = getStockMeta(stock, inStockFlag);
  const discountPercent = calculateDiscountPercent(price, compareAtPrice);

  return {
    selectedVariant,
    price,
    compareAtPrice,
    discountPercent,
    hasDiscount: discountPercent > 0,
    sku,
    stockMeta,
  };
}

/**
 * حساب أقل وأعلى سعر للمنتج لأغراض البطاقات والفلترة والترتيب.
 */
export function getProductPriceBounds(product) {
  if (!product) {
    return { minPrice: null, maxPrice: null, hasRange: false };
  }

  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length > 0) {
    const prices = variants
      .map((v) => Number(v.price))
      .filter((n) => Number.isFinite(n));
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      return {
        minPrice,
        maxPrice,
        hasRange: maxPrice > minPrice,
      };
    }
  }

  const base = Number(product.basePrice);
  if (Number.isFinite(base)) {
    return { minPrice: base, maxPrice: base, hasRange: false };
  }

  return { minPrice: null, maxPrice: null, hasRange: false };
}
