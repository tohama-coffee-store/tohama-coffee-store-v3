import { getSupabaseClient, SupabaseConfigError } from './supabaseClient.js';

export class CatalogRepositoryError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'CatalogRepositoryError';
    this.code = details.code || 'CATALOG_REPOSITORY_ERROR';
    this.cause = details.cause;
  }
}

function resolveClient(customClient) {
  if (customClient) return customClient;
  try {
    return getSupabaseClient();
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      throw new CatalogRepositoryError(err.message, {
        code: err.code,
        cause: err,
      });
    }
    throw new CatalogRepositoryError('تعذر تهيئة اتصال قاعدة البيانات.', { cause: err });
  }
}

/**
 * جلب كافة الأقسام من Supabase مرتبة حسب sort_order.
 * يحترم حالة الظهور visible ما لم يُطلب غير ذلك.
 */
export async function fetchCategories({ includeHidden = false, client } = {}) {
  const supabase = resolveClient(client);

  let query = supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (!includeHidden) {
    query = query.neq('visible', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر جلب أقسام المتجر من قاعدة البيانات: ${error.message}`,
      { code: error.code || 'FETCH_CATEGORIES_FAILED', cause: error }
    );
  }

  return Array.isArray(data) ? data : [];
}

/**
 * جلب كافة المنتجات من Supabase مرتبة حسب sort_order.
 * يحترم حالة الظهور visible ما لم يُطلب غير ذلك.
 */
export async function fetchProducts({ includeHidden = false, client } = {}) {
  const supabase = resolveClient(client);

  let query = supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (!includeHidden) {
    query = query.neq('visible', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر جلب المنتجات من قاعدة البيانات: ${error.message}`,
      { code: error.code || 'FETCH_PRODUCTS_FAILED', cause: error }
    );
  }

  return Array.isArray(data) ? data : [];
}

/**
 * جلب منتج واحد من Supabase بالمعرف النصي.
 */
export async function fetchProductById(productId, { includeHidden = false, client } = {}) {
  if (!productId) return null;
  const supabase = resolveClient(client);

  let query = supabase
    .from('products')
    .select('*')
    .eq('id', String(productId))
    .limit(1);

  if (!includeHidden) {
    query = query.neq('visible', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر جلب تفاصيل المنتج من قاعدة البيانات: ${error.message}`,
      { code: error.code || 'FETCH_PRODUCT_FAILED', cause: error }
    );
  }

  return Array.isArray(data) && data.length > 0 ? data[0] : null;
}

/**
 * جلب الكتالوج الكامل (الأقسام والمنتجات) بالتوازي من Supabase.
 */
export async function fetchCatalog({ includeHidden = false, client } = {}) {
  const [categories, products] = await Promise.all([
    fetchCategories({ includeHidden, client }),
    fetchProducts({ includeHidden, client }),
  ]);

  return { categories, products };
}

/**
 * إضافة منتج جديد في جدول products تحت حماية RLS.
 */
export async function insertProductRow(rowPayload, { client } = {}) {
  if (!rowPayload || typeof rowPayload !== 'object' || !rowPayload.id) {
    throw new CatalogRepositoryError('بيانات المنتج المطلوب إضافته غير مكتملة.', {
      code: 'INVALID_PRODUCT_PAYLOAD',
    });
  }

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('products')
    .insert(rowPayload)
    .select('*')
    .single();

  if (error || !data) {
    throw new CatalogRepositoryError(
      `تعذر إضافة المنتج في قاعدة البيانات: ${error?.message || 'رفضت الصلاحيات العملية'}`,
      {
        code: error?.code || 'INSERT_PRODUCT_FAILED',
        status: error?.status ?? null,
        cause: error,
      }
    );
  }

  return data;
}

/**
 * تعديل منتج قائم في جدول products تحت حماية RLS.
 */
export async function updateProductRow(productId, patch, { client } = {}) {
  if (!productId) {
    throw new CatalogRepositoryError('معرف المنتج مطلوب لتنفيذ التعديل.', {
      code: 'MISSING_PRODUCT_ID',
    });
  }

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('products')
    .update(patch)
    .eq('id', String(productId))
    .select('*')
    .maybeSingle();

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر تحديث بيانات المنتج: ${error.message}`,
      {
        code: error.code || 'UPDATE_PRODUCT_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  if (!data) {
    throw new CatalogRepositoryError(
      'لم يتم العثور على المنتج أو لا توجد صلاحية لتعديله في قاعدة البيانات.',
      { code: 'UPDATE_PRODUCT_NO_ROWS' }
    );
  }

  return data;
}

/**
 * حذف منتج من جدول products تحت حماية RLS.
 */
export async function deleteProductRow(productId, { client } = {}) {
  if (!productId) {
    throw new CatalogRepositoryError('معرف المنتج مطلوب للحذف.', {
      code: 'MISSING_PRODUCT_ID',
    });
  }

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('products')
    .delete()
    .eq('id', String(productId))
    .select('id');

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر حذف المنتج من قاعدة البيانات: ${error.message}`,
      {
        code: error.code || 'DELETE_PRODUCT_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw new CatalogRepositoryError(
      'لم يتم حذف أي منتج — تحقق من وجود المنتج ومن صلاحية الأدمن في RLS.',
      { code: 'DELETE_PRODUCT_NO_ROWS' }
    );
  }

  return data[0];
}

/**
 * إضافة قسم جديد في جدول categories تحت حماية RLS.
 */
export async function insertCategoryRow(rowPayload, { client } = {}) {
  if (!rowPayload || typeof rowPayload !== 'object' || !rowPayload.id) {
    throw new CatalogRepositoryError('بيانات القسم المطلوب إضافته غير مكتملة.', {
      code: 'INVALID_CATEGORY_PAYLOAD',
    });
  }

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('categories')
    .insert(rowPayload)
    .select('*')
    .single();

  if (error || !data) {
    throw new CatalogRepositoryError(
      `تعذر إضافة القسم في قاعدة البيانات: ${error?.message || 'رفضت الصلاحيات العملية'}`,
      {
        code: error?.code || 'INSERT_CATEGORY_FAILED',
        status: error?.status ?? null,
        cause: error,
      }
    );
  }

  return data;
}

/**
 * تعديل قسم قائم في جدول categories تحت حماية RLS دون تغيير المعرف المرتبط بالمنتجات.
 */
export async function updateCategoryRow(categoryId, patch, { client } = {}) {
  if (!categoryId) {
    throw new CatalogRepositoryError('معرف القسم مطلوب لتنفيذ التعديل.', {
      code: 'MISSING_CATEGORY_ID',
    });
  }

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('categories')
    .update(patch)
    .eq('id', String(categoryId))
    .select('*')
    .maybeSingle();

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر تحديث بيانات القسم: ${error.message}`,
      {
        code: error.code || 'UPDATE_CATEGORY_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  if (!data) {
    throw new CatalogRepositoryError(
      'لم يتم العثور على القسم أو لا توجد صلاحية لتعديله في قاعدة البيانات.',
      { code: 'UPDATE_CATEGORY_NO_ROWS' }
    );
  }

  return data;
}

/**
 * نقل جميع المنتجات التابعة لقسم محدد إلى قسم بديل قبل الحذف الآمن للحفاظ على ارتباط المنتجات.
 */
export async function reassignProductsCategory(
  fromCategoryId,
  toCategoryId,
  { newGroupName, client } = {}
) {
  if (!fromCategoryId || !toCategoryId || String(fromCategoryId) === String(toCategoryId)) {
    throw new CatalogRepositoryError('معرفات الأقسام غير صالحة لإعادة ربط المنتجات.', {
      code: 'INVALID_REASSIGN_CATEGORY',
    });
  }

  const supabase = resolveClient(client);
  const patch = { cat: String(toCategoryId) };
  if (typeof newGroupName === 'string' && newGroupName.trim()) {
    patch.group_name = newGroupName.trim();
  }

  const { data, error } = await supabase
    .from('products')
    .update(patch)
    .eq('cat', String(fromCategoryId))
    .select('id');

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر نقل المنتجات إلى القسم البديل: ${error.message}`,
      {
        code: error.code || 'REASSIGN_PRODUCTS_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  return Array.isArray(data) ? data : [];
}

/**
 * إعادة ربط الأقسام الفرعية بقسم أب بديل أو جعلها أقسامًا رئيسية قبل حذف القسم الأب.
 */
export async function reassignSubcategoriesParent(
  fromParentId,
  toParentId = null,
  { client } = {}
) {
  if (!fromParentId) return [];

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('categories')
    .update({ parent: toParentId ? String(toParentId) : null })
    .eq('parent', String(fromParentId))
    .select('id');

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر تحديث ارتباط الأقسام الفرعية: ${error.message}`,
      {
        code: error.code || 'REASSIGN_SUBCATEGORIES_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  return Array.isArray(data) ? data : [];
}

/**
 * حذف قسم من جدول categories تحت حماية RLS.
 */
export async function deleteCategoryRow(categoryId, { client } = {}) {
  if (!categoryId) {
    throw new CatalogRepositoryError('معرف القسم مطلوب للحذف.', {
      code: 'MISSING_CATEGORY_ID',
    });
  }

  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from('categories')
    .delete()
    .eq('id', String(categoryId))
    .select('id');

  if (error) {
    throw new CatalogRepositoryError(
      `تعذر حذف القسم من قاعدة البيانات: ${error.message}`,
      {
        code: error.code || 'DELETE_CATEGORY_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw new CatalogRepositoryError(
      'لم يتم حذف أي قسم — تحقق من وجود القسم ومن صلاحية الأدمن في RLS.',
      { code: 'DELETE_CATEGORY_NO_ROWS' }
    );
  }

  return data[0];
}
