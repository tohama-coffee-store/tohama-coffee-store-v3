import { supabaseConfigStatus } from '../../database/supabaseClient.js';
import {
  deleteProductRow,
  fetchCatalog,
  insertProductRow,
  updateProductRow,
} from '../../database/catalogRepository.js';
import {
  removeProductImageByUrl,
  uploadProductImage,
} from '../../database/storageRepository.js';
import { mapCatalogFromDb, mapProductFromDb } from '../catalog/catalogMapper.js';
import { clearCatalogCache } from '../catalog/catalogService.js';

export const ADMIN_PRODUCT_UNITS = [
  {
    id: 'piece',
    label: 'بالقطعة / العبوة',
    hint: 'سعر ثابت للوحدة (مناسب للأدوات النحاسية والمختصة والصوصات والمستلزمات)',
  },
  {
    id: 'kg',
    label: 'بالوزن (كيلو / جرام)',
    hint: 'سعر الكيلو سادة مع خيار سعر المحوج، وتُحسب الأوزان تلقائيًا بالمتجر',
  },
  {
    id: 'cup',
    label: 'مشروب (حجم D / S)',
    hint: 'سعر الحجم الدبل D مع خيار الحجم السنجل S للمشروبات',
  },
];

export const ADMIN_PRODUCT_BADGES = [
  { id: '', label: 'بدون شارة' },
  { id: 'best', label: 'الأكثر مبيعًا' },
  { id: 'featured', label: 'مميز' },
  { id: 'new', label: 'جديد' },
];

export const ADMIN_IMAGE_FITS = [
  { id: 'cover', label: 'ملء الإطار (Cover)' },
  { id: 'contain', label: 'احتواء كامل (Contain)' },
];

function toOptionalPositiveNumber(rawValue) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return null;
  }
  const num = Number(rawValue);
  return Number.isFinite(num) ? num : NaN;
}

function buildCategoryIndex(categories = []) {
  const index = {};
  for (const cat of categories) {
    if (!cat) continue;
    const key = cat.dbId || cat.id;
    if (key) {
      index[key] = cat.rawMetadata || cat;
    }
  }
  return index;
}

export function createBlankProductDraft(categories = []) {
  const defaultCat = categories[0]?.dbId || categories[0]?.id || 'beans';
  const defaultGroup = categories[0]?.name || categories[0]?.label || '';

  return {
    id: null,
    name: '',
    cat: defaultCat,
    group_name: defaultGroup,
    origin: '',
    bag: '',
    unit: defaultCat === 'drinks' ? 'cup' : ['beans', 'pure', 'french', 'instant'].includes(defaultCat) ? 'kg' : 'piece',
    per_kg: '',
    spiced_per_kg: '',
    price_d: '',
    price_s: '',
    price: '',
    image: '',
    fit: '',
    badge: '',
    description: '',
    visible: true,
    sort_order: '0',
    imageCrop: null,
  };
}

export function mapProductToAdminDraft(product) {
  if (!product) return createBlankProductDraft();
  const raw = product.rawMetadata || {};

  const inferredUnit = raw.unit
    ? String(raw.unit).trim().toLowerCase()
    : product.perKg
      ? 'kg'
      : product.priceD
        ? 'cup'
        : 'piece';

  return {
    id: product.id,
    name: String(raw.name ?? product.name ?? ''),
    cat: String(raw.cat ?? product.dbCategoryId ?? product.categoryId ?? 'beans'),
    group_name: String(raw.group_name ?? product.groupName ?? ''),
    origin: String(raw.origin ?? product.origin ?? ''),
    bag: String(raw.bag ?? product.bag ?? ''),
    unit: ['kg', 'cup', 'piece'].includes(inferredUnit) ? inferredUnit : 'piece',
    per_kg: raw.per_kg ?? product.perKg ?? '',
    spiced_per_kg: raw.spiced_per_kg ?? product.spicedPerKg ?? '',
    price_d: raw.price_d ?? product.priceD ?? '',
    price_s: raw.price_s ?? product.priceS ?? '',
    price: raw.price ?? product.unitPrice ?? '',
    image: String(raw.image ?? product.imageUrl ?? ''),
    fit: String(raw.fit ?? product.fit ?? ''),
    badge: String(raw.badge ?? product.badge ?? ''),
    description: String(raw.description ?? ''),
    visible: (raw.visible ?? product.visible) !== false,
    sort_order: String(raw.sort_order ?? product.sortOrder ?? 0),
    imageCrop: product.imageCrop || null,
  };
}

export function validateAndBuildProductDbPayload(draft, categories = [], isNew = false) {
  if (!draft || typeof draft !== 'object') {
    throw new Error('بيانات المنتج غير صالحة.');
  }

  const name = String(draft.name || '').trim();
  if (!name) {
    throw new Error('يرجى إدخال اسم المنتج.');
  }

  const cat = String(draft.cat || '').trim();
  if (!cat) {
    throw new Error('يرجى اختيار القسم المناسب للمنتج.');
  }

  const unit = ['kg', 'cup', 'piece'].includes(draft.unit) ? draft.unit : 'piece';

  const perKg = toOptionalPositiveNumber(draft.per_kg);
  const spicedPerKg = toOptionalPositiveNumber(draft.spiced_per_kg);
  const priceD = toOptionalPositiveNumber(draft.price_d);
  const priceS = toOptionalPositiveNumber(draft.price_s);
  const price = toOptionalPositiveNumber(draft.price);

  if (unit === 'kg') {
    if (perKg === null || Number.isNaN(perKg) || perKg <= 0) {
      throw new Error('أدخل سعر الكيلو (سادة) برقم أكبر من صفر.');
    }
    if (spicedPerKg !== null && (Number.isNaN(spicedPerKg) || spicedPerKg <= 0)) {
      throw new Error('سعر الكيلو (محوج) يجب أن يكون رقمًا أكبر من صفر أو يُترك فارغًا.');
    }
  } else if (unit === 'cup') {
    if (priceD === null || Number.isNaN(priceD) || priceD <= 0) {
      throw new Error('أدخل سعر الحجم D برقم أكبر من صفر.');
    }
    if (priceS !== null && (Number.isNaN(priceS) || priceS <= 0)) {
      throw new Error('سعر الحجم S يجب أن يكون رقمًا أكبر من صفر أو يُترك فارغًا.');
    }
  } else {
    if (price === null || Number.isNaN(price) || price <= 0) {
      throw new Error('أدخل سعر القطعة برقم أكبر من صفر.');
    }
  }

  const matchedCategory = categories.find(
    (item) => item && (item.dbId === cat || item.id === cat)
  );
  const groupName =
    String(draft.group_name || '').trim() ||
    matchedCategory?.name ||
    matchedCategory?.label ||
    '';

  const originText = String(draft.origin || '').trim();
  const bagText = String(draft.bag || '').trim();
  const imageText = String(draft.image || '').trim();
  const fitText = draft.fit === 'contain' || draft.fit === 'cover' ? draft.fit : null;
  const badgeText = ['best', 'featured', 'new'].includes(draft.badge) ? draft.badge : null;
  const descText = String(draft.description || '').trim();
  const parsedSort = Number(draft.sort_order);
  const sortOrder = Number.isFinite(parsedSort) ? Math.round(parsedSort) : 0;

  const payload = {
    name,
    cat,
    group_name: groupName,
    origin: originText || null,
    unit,
    per_kg: unit === 'kg' ? perKg : null,
    spiced_per_kg: unit === 'kg' ? spicedPerKg : null,
    price_d: unit === 'cup' ? priceD : null,
    price_s: unit === 'cup' ? priceS : null,
    price: unit === 'piece' ? price : null,
    bag: bagText || null,
    image: imageText,
    fit: fitText,
    badge: badgeText,
    description: descText || null,
    visible: draft.visible !== false,
    sort_order: sortOrder,
  };

  if (isNew) {
    payload.id =
      draft.id && String(draft.id).trim()
        ? String(draft.id).trim()
        : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  return payload;
}

export function formatAdminWriteError(err) {
  const code = String(err?.code || err?.cause?.code || '');
  const message = String(err?.message || '');

  if (code === '42501' || /row-level security|permission denied/i.test(message)) {
    return 'تم رفض العملية بواسطة سياسات الحماية (RLS) في Supabase — تأكد من تسجيل الدخول بحساب الأدمن المعتمد.';
  }
  if (code === '23505' || /duplicate key/i.test(message)) {
    return 'يوجد منتج مسجل بنفس المعرف في قاعدة البيانات.';
  }
  return message || 'تعذر تنفيذ العملية المطلوبة في قاعدة البيانات.';
}

/**
 * طبقة خدمات إدارة المنتجات المرتبطة بـ Supabase تحت سياسات RLS.
 */
export const adminProductsService = {
  async fetchAllCatalog({ client } = {}) {
    const raw = await fetchCatalog({ includeHidden: true, client });
    return mapCatalogFromDb(raw, {
      supabaseUrl: supabaseConfigStatus?.url || '',
    });
  },

  async createProduct(draft, categories = [], { client } = {}) {
    try {
      const payload = validateAndBuildProductDbPayload(draft, categories, true);
      const insertedRow = await insertProductRow(payload, { client });
      clearCatalogCache();
      return mapProductFromDb(
        insertedRow,
        buildCategoryIndex(categories),
        supabaseConfigStatus?.url || ''
      );
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async updateProduct(existingProduct, draft, categories = [], { client } = {}) {
    try {
      const targetId = existingProduct?.id || draft?.id;
      const patch = validateAndBuildProductDbPayload(draft, categories, false);
      const updatedRow = await updateProductRow(targetId, patch, { client });
      clearCatalogCache();
      return mapProductFromDb(
        updatedRow,
        buildCategoryIndex(categories),
        supabaseConfigStatus?.url || ''
      );
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async toggleVisibility(product, categories = [], { client } = {}) {
    try {
      if (!product?.id) {
        throw new Error('تعذر تحديد المنتج المطلوب تحديث ظهوره.');
      }
      const nextVisible = product.visible === false;
      const updatedRow = await updateProductRow(
        product.id,
        { visible: nextVisible },
        { client }
      );
      clearCatalogCache();
      return mapProductFromDb(
        updatedRow,
        buildCategoryIndex(categories),
        supabaseConfigStatus?.url || ''
      );
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async deleteProductSafely(product, { cleanupStorage = true, client } = {}) {
    try {
      if (!product?.id) {
        throw new Error('تعذر تحديد المنتج المطلوب حذفه.');
      }
      const deleted = await deleteProductRow(product.id, { client });
      clearCatalogCache();

      const customImageUrl = product.rawMetadata?.image || product.imageUrl || '';
      if (cleanupStorage && customImageUrl) {
        await removeProductImageByUrl(customImageUrl, { client }).catch(() => false);
      }

      return deleted;
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async uploadImage(file, { client } = {}) {
    try {
      return await uploadProductImage(file, { folder: 'products', client });
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },
};
