import { supabaseConfigStatus } from '../../database/supabaseClient.js';
import {
  deleteCategoryRow,
  fetchCatalog,
  insertCategoryRow,
  reassignProductsCategory,
  reassignSubcategoriesParent,
  updateCategoryRow,
} from '../../database/catalogRepository.js';
import { mapCatalogFromDb } from '../catalog/catalogMapper.js';
import { clearCatalogCache } from '../catalog/catalogService.js';
import { formatAdminWriteError } from './adminProductsService.js';

export function getNextCategorySortOrder(categories = []) {
  const maxOrder = categories.reduce((maxVal, cat) => {
    const val = Number(cat?.sortOrder ?? cat?.rawMetadata?.sort_order ?? 0);
    return Number.isFinite(val) ? Math.max(maxVal, val) : maxVal;
  }, 0);
  return Math.floor(maxOrder) + 1;
}

export function createBlankCategoryDraft(categories = []) {
  return {
    id: '',
    name: '',
    blurb: '',
    origin: '',
    parent: '',
    sort_order: String(getNextCategorySortOrder(categories)),
    visible: true,
  };
}

export function mapCategoryToAdminDraft(category) {
  if (!category) return createBlankCategoryDraft();
  const raw = category.rawMetadata || {};

  return {
    id: String(raw.id ?? category.dbId ?? category.id ?? ''),
    name: String(raw.name ?? category.name ?? category.label ?? ''),
    blurb: String(raw.blurb ?? category.blurb ?? category.description ?? ''),
    origin: String(raw.origin ?? category.origin ?? ''),
    parent: String(raw.parent ?? category.parent ?? ''),
    sort_order: String(raw.sort_order ?? category.sortOrder ?? 0),
    visible: (raw.visible ?? category.visible) !== false,
  };
}

export function validateAndBuildCategoryDbPayload(
  draft,
  existingCategories = [],
  isNew = false,
  lockedCategoryId = null
) {
  if (!draft || typeof draft !== 'object') {
    throw new Error('بيانات القسم غير صالحة.');
  }

  const name = String(draft.name || '').trim();
  if (!name) {
    throw new Error('يرجى إدخال اسم القسم.');
  }

  const rawId = isNew ? String(draft.id || '').trim() : String(lockedCategoryId || draft.id || '').trim();
  let resolvedId = rawId;

  if (isNew) {
    if (resolvedId) {
      const sanitized = resolvedId
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      if (!sanitized) {
        throw new Error('المعرف المخصص للقسم يجب أن يحتوي على أحرف أو أرقام إنجليزية (a-z, 0-9, -).');
      }
      resolvedId = sanitized;
    } else {
      resolvedId = `cat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    }

    const duplicate = existingCategories.some(
      (cat) => cat && (cat.dbId === resolvedId || cat.id === resolvedId)
    );
    if (duplicate) {
      throw new Error(`المعرف "${resolvedId}" مستخدم بالفعل لقسم آخر.`);
    }
  } else if (!resolvedId) {
    throw new Error('تعذر تحديد معرف القسم المطلوب تعديله.');
  }

  const parentText = String(draft.parent || '').trim();
  if (parentText && parentText === resolvedId) {
    throw new Error('لا يمكن اختيار القسم نفسه كقسم أب.');
  }

  const blurbText = String(draft.blurb || '').trim();
  const originText = String(draft.origin || '').trim();
  const parsedSort = Number(draft.sort_order);
  if (draft.sort_order !== '' && !Number.isFinite(parsedSort)) {
    throw new Error('قيمة ترتيب العرض يجب أن تكون رقمًا صحيحًا أو عشريًا.');
  }

  const payload = {
    name,
    blurb: blurbText,
    origin: originText || null,
    parent: parentText || null,
    sort_order: draft.sort_order === '' ? getNextCategorySortOrder(existingCategories) : parsedSort,
    visible: draft.visible !== false,
  };

  if (isNew) {
    payload.id = resolvedId;
  }

  return payload;
}

/**
 * حساب عدد المنتجات المباشرة المرتبطة بالقسم وكذلك الأقسام الفرعية التابعة له.
 */
export function getCategoryRelations(category, allCategories = [], allProducts = []) {
  if (!category) {
    return { directProductsCount: 0, childCategoriesCount: 0, linkedProducts: [], childCategories: [] };
  }

  const targetId = String(category.dbId || category.id);
  const linkedProducts = allProducts.filter(
    (p) => p && (p.dbCategoryId === targetId || p.categoryId === targetId)
  );
  const childCategories = allCategories.filter(
    (c) => c && String(c.parent || '') === targetId
  );

  return {
    directProductsCount: linkedProducts.length,
    childCategoriesCount: childCategories.length,
    linkedProducts,
    childCategories,
  };
}

/**
 * طبقة خدمات إدارة التصنيفات المرتبطة بقاعدة بيانات Supabase تحت حماية RLS.
 */
export const adminCategoriesService = {
  async fetchAllCatalog({ client } = {}) {
    const raw = await fetchCatalog({ includeHidden: true, client });
    return mapCatalogFromDb(raw, {
      supabaseUrl: supabaseConfigStatus?.url || '',
    });
  },

  async createCategory(draft, existingCategories = [], { client } = {}) {
    try {
      const payload = validateAndBuildCategoryDbPayload(draft, existingCategories, true);
      const inserted = await insertCategoryRow(payload, { client });
      clearCatalogCache();
      return inserted;
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async updateCategory(existingCategory, draft, existingCategories = [], { client } = {}) {
    try {
      const targetId = existingCategory?.dbId || existingCategory?.id || draft?.id;
      const patch = validateAndBuildCategoryDbPayload(
        draft,
        existingCategories,
        false,
        targetId
      );
      // نُبقي معرف القسم id ثابتًا أثناء التعديل حتى تظل كافة المنتجات المرتبطة به متصلة دون أي فقدان
      const updated = await updateCategoryRow(targetId, patch, { client });
      clearCatalogCache();
      return updated;
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async toggleVisibility(category, { client } = {}) {
    try {
      const targetId = category?.dbId || category?.id;
      if (!targetId) {
        throw new Error('تعذر تحديد القسم المطلوب تحديث ظهوره.');
      }
      const nextVisible = category.visible === false;
      const updated = await updateCategoryRow(targetId, { visible: nextVisible }, { client });
      clearCatalogCache();
      return updated;
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async reorderCategories(orderedCategories = [], index, direction, { client } = {}) {
    const targetIdx = index + direction;
    if (
      !Array.isArray(orderedCategories) ||
      index < 0 ||
      targetIdx < 0 ||
      index >= orderedCategories.length ||
      targetIdx >= orderedCategories.length
    ) {
      return orderedCategories;
    }

    const reordered = orderedCategories.slice();
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    try {
      const updates = reordered
        .map((cat, pos) => {
          const desiredOrder = pos + 1;
          const catId = cat.dbId || cat.id;
          const currentOrder = Number(cat.sortOrder ?? cat.rawMetadata?.sort_order);
          if (currentOrder !== desiredOrder) {
            return updateCategoryRow(catId, { sort_order: desiredOrder }, { client });
          }
          return null;
        })
        .filter(Boolean);

      if (updates.length > 0) {
        await Promise.all(updates);
        clearCatalogCache();
      }

      return reordered.map((cat, pos) => ({
        ...cat,
        sortOrder: pos + 1,
        rawMetadata: {
          ...(cat.rawMetadata || {}),
          sort_order: pos + 1,
        },
      }));
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },

  async deleteCategorySafely(
    category,
    { targetCategoryId = '', allCategories = [], allProducts = [], client } = {}
  ) {
    const targetId = String(category?.dbId || category?.id || '').trim();
    if (!targetId) {
      throw new Error('تعذر تحديد القسم المطلوب حذفه.');
    }

    const { directProductsCount, childCategoriesCount } = getCategoryRelations(
      category,
      allCategories,
      allProducts
    );

    const needsReassignment = directProductsCount > 0 || childCategoriesCount > 0;
    const replacementId = String(targetCategoryId || '').trim();

    if (needsReassignment) {
      if (!replacementId || replacementId === targetId) {
        throw new Error(
          `لا يمكن حذف قسم "${category.name || category.label}" لارتباطه بـ ${directProductsCount} منتجًا${
            childCategoriesCount > 0 ? ` و${childCategoriesCount} قسمًا فرعيًا` : ''
          }. اختر قسمًا بديلاً لنقل المرتبطات أو اخفِ القسم بدل الحذف.`
        );
      }

      const replacementExists = allCategories.some(
        (cat) => cat && String(cat.dbId || cat.id) === replacementId
      );
      if (!replacementExists) {
        throw new Error('القسم البديل المختار لنقل المنتجات غير موجود.');
      }
    }

    try {
      if (directProductsCount > 0) {
        await reassignProductsCategory(targetId, replacementId, { client });
      }
      if (childCategoriesCount > 0) {
        await reassignSubcategoriesParent(targetId, replacementId || null, { client });
      }

      const deleted = await deleteCategoryRow(targetId, { client });
      clearCatalogCache();
      return {
        deleted,
        reassignedProductsCount: directProductsCount,
        reassignedChildrenCount: childCategoriesCount,
      };
    } catch (err) {
      throw new Error(formatAdminWriteError(err));
    }
  },
};
