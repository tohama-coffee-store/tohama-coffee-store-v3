import {
  CURRENCY_DEFAULT,
  getOptionLabel,
  getStockMeta,
  resolveProductSelection,
} from '../catalog/productModel.js';
import { resolveOfficialProductCrop } from '../catalog/productArtwork.js';

export const CART_STORAGE_KEY = 'tohama_coffee_cart_v1';
export const CART_STORAGE_VERSION = 1;

/**
 * إنشاء مفتاح فريد لعنصر السلة يميز بين خيارات المنتج المختلفة
 * (مثل: نفس القهوة بوزن 250 جم مقابل 500 جم).
 */
export function buildCartItemKey(productId, variantId = null) {
  const pid = String(productId ?? '').trim();
  const vid = variantId !== null && variantId !== undefined && String(variantId).trim() !== ''
    ? String(variantId).trim()
    : 'default';
  return `${pid}::${vid}`;
}

function toValidQuantity(value, fallback = 1) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.floor(num);
}

function toValidMaxStock(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.floor(num);
}

function sanitizeImageCrop(rawCrop) {
  if (!rawCrop || typeof rawCrop !== 'object') return null;
  const src = typeof rawCrop.src === 'string' ? rawCrop.src.trim() : '';
  const x = Number(rawCrop.x);
  const y = Number(rawCrop.y);
  if (!src || !Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  const sanitized = { src, x, y };
  for (const key of ['w', 'h', 'y0', 'y1', 'feather']) {
    if (rawCrop[key] !== undefined && rawCrop[key] !== null) {
      const val = Number(rawCrop[key]);
      if (Number.isFinite(val)) {
        sanitized[key] = val;
      }
    }
  }
  if (typeof rawCrop.fit === 'string' && rawCrop.fit.trim()) {
    sanitized.fit = rawCrop.fit.trim();
  }
  return sanitized;
}

/**
 * التحقق من صحة عنصر محفوظ في localStorage وتنظيف أي حقول تالفة أو قديمة.
 */
export function sanitizeCartItem(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const productId = String(raw.productId ?? raw.id ?? '').trim();
  const name = String(raw.name ?? '').trim();
  const rawPrice = raw.unitPrice ?? raw.price;
  const unitPrice =
    rawPrice === '' || rawPrice === null || rawPrice === undefined
      ? NaN
      : Number(rawPrice);
  const rawQty =
    raw.quantity === '' || raw.quantity === null || raw.quantity === undefined
      ? NaN
      : Number(raw.quantity);

  if (!productId || !name || !Number.isFinite(unitPrice) || unitPrice < 0) {
    return null;
  }
  if (!Number.isFinite(rawQty) || rawQty < 1) {
    return null;
  }

  const maxStock = toValidMaxStock(raw.maxStock ?? raw.stock);
  if (maxStock !== null && maxStock <= 0) {
    return null;
  }

  let quantity = Math.floor(rawQty);
  if (maxStock !== null && quantity > maxStock) {
    quantity = maxStock;
  }

  const variantId =
    raw.variantId !== null && raw.variantId !== undefined && String(raw.variantId).trim() !== ''
      ? String(raw.variantId).trim()
      : null;

  const compareAt =
    raw.compareAtPrice !== null &&
    raw.compareAtPrice !== undefined &&
    Number.isFinite(Number(raw.compareAtPrice)) &&
    Number(raw.compareAtPrice) > unitPrice
      ? Number(raw.compareAtPrice)
      : null;

  const rawAdditions = raw.additions ?? raw.extras ?? raw.addons;
  const imageUrl = raw.imageUrl ? String(raw.imageUrl) : null;
  const imageCrop = sanitizeImageCrop(
    raw.imageCrop || (!imageUrl ? resolveOfficialProductCrop(productId) : null)
  );
  const imageFit =
    raw.imageFit === 'contain' || raw.imageFit === 'cover'
      ? raw.imageFit
      : imageCrop?.fit || (imageCrop ? 'contain' : 'cover');

  return {
    cartKey: buildCartItemKey(productId, variantId),
    productId,
    slug: String(raw.slug || productId),
    name,
    categoryName: String(raw.categoryName ?? ''),
    categorySlug: String(raw.categorySlug ?? ''),
    imageUrl,
    imageCrop,
    imageFit,
    variantId,
    variantLabel: raw.variantLabel ? String(raw.variantLabel) : null,
    optionLabel: raw.optionLabel ? String(raw.optionLabel) : null,
    sku: raw.sku ? String(raw.sku) : '',
    currency: raw.currency ? String(raw.currency) : CURRENCY_DEFAULT,
    unitPrice,
    compareAtPrice: compareAt,
    quantity,
    maxStock,
    ...(rawAdditions ? { additions: rawAdditions } : {}),
  };
}

/**
 * قراءة السلة بأمان من localStorage مع معالجة البيانات القديمة أو غير الصالحة.
 */
export function loadCartFromStorage(storage = globalThis?.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return [];
  }

  try {
    const rawText = storage.getItem(CART_STORAGE_KEY);
    if (!rawText) return [];

    const parsed = JSON.parse(rawText);
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.items)
        ? parsed.items
        : [];

    const byKey = new Map();
    for (const candidate of rawList) {
      const clean = sanitizeCartItem(candidate);
      if (!clean) continue;

      if (byKey.has(clean.cartKey)) {
        const existing = byKey.get(clean.cartKey);
        const mergedQty = existing.quantity + clean.quantity;
        const effectiveMax =
          existing.maxStock !== null && clean.maxStock !== null
            ? Math.min(existing.maxStock, clean.maxStock)
            : (clean.maxStock ?? existing.maxStock);
        const cappedQty =
          effectiveMax !== null ? Math.min(mergedQty, effectiveMax) : mergedQty;
        byKey.set(clean.cartKey, {
          ...clean,
          maxStock: effectiveMax,
          quantity: cappedQty,
        });
      } else {
        byKey.set(clean.cartKey, clean);
      }
    }

    return Array.from(byKey.values());
  } catch {
    return [];
  }
}

/**
 * حفظ السلة في localStorage بصيغة موحدة وآمنة.
 */
export function saveCartToStorage(items, storage = globalThis?.localStorage) {
  if (!storage || typeof storage.setItem !== 'function') {
    return false;
  }

  try {
    const payload = {
      version: CART_STORAGE_VERSION,
      updatedAt: new Date().toISOString(),
      items: Array.isArray(items) ? items : [],
    };
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/**
 * إضافة منتج مع خياره المحدد وكميته إلى قائمة السلة مع التحقق من المخزون.
 */
export function addItemToCart(currentItems = [], product, variant = null, requestedQuantity = 1) {
  const safeItems = Array.isArray(currentItems) ? currentItems : [];
  if (!product || !product.id) {
    return {
      ok: false,
      status: 'error',
      items: safeItems,
      addedQuantity: 0,
      cappedByStock: false,
      message: 'تعذر تحديد بيانات المنتج لإضافته إلى السلة.',
    };
  }

  const selection = resolveProductSelection(product, variant?.id ?? null);
  const selectedVariant = selection?.selectedVariant || variant || null;
  const price =
    selection?.selectedVariant || !selectedVariant
      ? selection?.price
      : selectedVariant.price;
  const compareAtPrice =
    selection?.selectedVariant || !selectedVariant
      ? selection?.compareAtPrice
      : selectedVariant.compareAtPrice;
  const stockMeta =
    selection?.selectedVariant || !selectedVariant
      ? selection?.stockMeta
      : getStockMeta(selectedVariant.stock, selectedVariant.inStock);

  if (
    price === '' ||
    price === null ||
    price === undefined ||
    !Number.isFinite(Number(price)) ||
    Number(price) < 0
  ) {
    return {
      ok: false,
      status: 'error',
      items: safeItems,
      addedQuantity: 0,
      cappedByStock: false,
      message: 'لا يمكن إضافة هذا المنتج حاليًا لعدم توفر السعر.',
    };
  }

  if (!stockMeta?.available) {
    return {
      ok: false,
      status: 'error',
      items: safeItems,
      addedQuantity: 0,
      cappedByStock: true,
      message: `المنتج "${product.name}" غير متوفر في المخزون حاليًا.`,
    };
  }

  const rawStock = selectedVariant ? selectedVariant.stock : product.stock;
  const maxStock = toValidMaxStock(rawStock);
  const qtyToAdd = toValidQuantity(requestedQuantity, 1);

  const variantId = selectedVariant?.id ?? null;
  const cartKey = buildCartItemKey(product.id, variantId);
  const optionLabel = getOptionLabel(product);
  const variantLabel = selectedVariant?.label ?? null;
  const optionSuffix = variantLabel ? ` (${variantLabel})` : '';
  const imageUrl =
    selectedVariant?.imageUrl || product.images?.[0]?.url || product.imageUrl || null;
  const imageCrop = sanitizeImageCrop(
    selectedVariant?.imageCrop ||
      product.imageCrop ||
      (!imageUrl ? resolveOfficialProductCrop(product.id) : null)
  );
  const imageFit =
    selectedVariant?.imageFit || product.imageFit || (imageCrop ? 'contain' : 'cover');

  const existingIndex = safeItems.findIndex((item) => item.cartKey === cartKey);

  if (existingIndex !== -1) {
    const existing = safeItems[existingIndex];
    const effectiveMax = maxStock !== null ? maxStock : existing.maxStock;
    const desiredTotal = existing.quantity + qtyToAdd;

    if (effectiveMax !== null && existing.quantity >= effectiveMax) {
      return {
        ok: false,
        status: 'warning',
        items: safeItems,
        cartKey,
        addedQuantity: 0,
        cappedByStock: true,
        message: `لا يمكن إضافة كمية أكبر؛ الحد المتاح في المخزون من "${product.name}"${optionSuffix} هو ${effectiveMax}.`,
      };
    }

    const finalQty =
      effectiveMax !== null ? Math.min(desiredTotal, effectiveMax) : desiredTotal;
    const actualAdded = finalQty - existing.quantity;
    const wasCapped = effectiveMax !== null && desiredTotal > effectiveMax;

    const nextItems = safeItems.map((item, idx) =>
      idx === existingIndex
        ? {
            ...item,
            unitPrice: Number(price),
            compareAtPrice:
              compareAtPrice && Number(compareAtPrice) > Number(price)
                ? Number(compareAtPrice)
                : null,
            maxStock: effectiveMax,
            imageUrl: imageUrl || item.imageUrl || null,
            imageCrop: imageCrop || item.imageCrop || null,
            imageFit: imageFit || item.imageFit || 'cover',
            quantity: finalQty,
          }
        : item
    );

    return {
      ok: true,
      status: wasCapped ? 'warning' : 'success',
      items: nextItems,
      cartKey,
      addedQuantity: actualAdded,
      cappedByStock: wasCapped,
      message: wasCapped
        ? `تمت إضافة ${actualAdded} فقط من "${product.name}"${optionSuffix} للوصول إلى الحد الأقصى المتاح بالمخزون (${effectiveMax}).`
        : `تمت إضافة "${product.name}"${optionSuffix} إلى سلة المشتريات (الكمية الحالية: ${finalQty}).`,
    };
  }

  if (maxStock !== null && maxStock <= 0) {
    return {
      ok: false,
      status: 'error',
      items: safeItems,
      addedQuantity: 0,
      cappedByStock: true,
      message: `المنتج "${product.name}"${optionSuffix} غير متوفر في المخزون حاليًا.`,
    };
  }

  const finalQty = maxStock !== null ? Math.min(qtyToAdd, maxStock) : qtyToAdd;
  const wasCapped = maxStock !== null && qtyToAdd > maxStock;

  const itemAdditions = selectedVariant?.additions ?? product?.additions ?? null;

  const newItem = {
    cartKey,
    productId: String(product.id),
    slug: String(product.slug || product.id),
    name: String(product.name),
    categoryName: String(product.categoryName || ''),
    categorySlug: String(product.categorySlug || ''),
    imageUrl,
    imageCrop,
    imageFit,
    variantId,
    variantLabel,
    optionLabel,
    sku: selection.sku || '',
    currency: product.currency || CURRENCY_DEFAULT,
    unitPrice: Number(price),
    compareAtPrice:
      compareAtPrice && Number(compareAtPrice) > Number(price)
        ? Number(compareAtPrice)
        : null,
    quantity: finalQty,
    maxStock,
    ...(itemAdditions ? { additions: itemAdditions } : {}),
  };

  return {
    ok: true,
    status: wasCapped ? 'warning' : 'success',
    items: [...safeItems, newItem],
    cartKey,
    addedQuantity: finalQty,
    cappedByStock: wasCapped,
    message: wasCapped
      ? `تمت إضافة الحد الأقصى المتاح (${finalQty}) من "${product.name}"${optionSuffix} إلى السلة.`
      : `تمت إضافة "${product.name}"${optionSuffix} إلى سلة المشتريات.`,
  };
}

/**
 * تعديل كمية عنصر في السلة مع الالتزام بحد المخزون المتاح.
 */
export function updateCartItemQuantity(currentItems = [], cartKey, nextQuantity) {
  const safeItems = Array.isArray(currentItems) ? currentItems : [];
  const target = safeItems.find((item) => item.cartKey === cartKey);
  if (!target) {
    return {
      ok: false,
      status: 'error',
      items: safeItems,
      cappedByStock: false,
      message: '',
    };
  }

  const parsedQty = Number(nextQuantity);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
    return {
      ok: true,
      status: 'success',
      items: safeItems.filter((item) => item.cartKey !== cartKey),
      cappedByStock: false,
      message: `تم حذف "${target.name}" من سلة المشتريات.`,
    };
  }

  const floored = Math.floor(parsedQty);
  if (target.maxStock !== null && floored > target.maxStock) {
    const cappedItems = safeItems.map((item) =>
      item.cartKey === cartKey ? { ...item, quantity: target.maxStock } : item
    );
    return {
      ok: true,
      status: 'warning',
      items: cappedItems,
      cappedByStock: true,
      message: `الحد الأقصى المتاح في المخزون من "${target.name}" هو ${target.maxStock}.`,
    };
  }

  return {
    ok: true,
    status: 'success',
    items: safeItems.map((item) =>
      item.cartKey === cartKey ? { ...item, quantity: floored } : item
    ),
    cappedByStock: false,
    message: '',
  };
}

/**
 * حذف عنصر من السلة عبر مفتاحه الفريد.
 */
export function removeCartItem(currentItems = [], cartKey) {
  const safeItems = Array.isArray(currentItems) ? currentItems : [];
  const target = safeItems.find((item) => item.cartKey === cartKey);
  return {
    items: safeItems.filter((item) => item.cartKey !== cartKey),
    removedItem: target || null,
  };
}

/**
 * حساب إجماليات السلة: عدد القطع وإجمالي القيمة والتوفير.
 */
export function getCartTotals(items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const totals = safeItems.reduce(
    (acc, item) => {
      const qty = Number(item.quantity) || 0;
      const unit = Number(item.unitPrice) || 0;
      const compare = Number(item.compareAtPrice) || 0;

      acc.totalItems += qty;
      acc.uniqueItemsCount += 1;
      acc.subtotal += unit * qty;
      if (compare > unit) {
        acc.totalSavings += (compare - unit) * qty;
      }
      return acc;
    },
    {
      totalItems: 0,
      uniqueItemsCount: 0,
      subtotal: 0,
      totalSavings: 0,
    }
  );

  return {
    ...totals,
    subtotal: Math.round(totals.subtotal * 100) / 100,
    totalSavings: Math.round(totals.totalSavings * 100) / 100,
  };
}
