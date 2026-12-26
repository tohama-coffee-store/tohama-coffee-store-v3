import { createClient } from '@supabase/supabase-js';

const PLACEHOLDER_PATTERNS = [/YOUR-PROJECT-ID/i, /your-anon-key/i, /^xxxx+$/i];

export class SupabaseConfigError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'SupabaseConfigError';
    this.code = 'SUPABASE_CONFIG_ERROR';
    this.missing = details.missing || [];
    this.errors = details.errors || [];
  }
}

function decodeJwtRoleSafe(token) {
  try {
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const jsonText =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(jsonText);
    return typeof payload?.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

function isPlaceholderValue(value) {
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(value));
}

function resolveDefaultEnv() {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env;
  }
  return {};
}

/**
 * التحقق من صحة متغيرات البيئة العامة لـ Supabase دون كشف قيم المفاتيح.
 * @param {Record<string, unknown>} [envSource]
 */
export function validateSupabaseEnv(envSource = resolveDefaultEnv()) {
  const env = envSource && typeof envSource === 'object' ? envSource : {};
  const rawUrl = String(env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const rawKey = String(
    env.VITE_SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
  ).trim();

  const missing = [];
  const errors = [];

  if (!rawUrl || isPlaceholderValue(rawUrl)) {
    missing.push('VITE_SUPABASE_URL');
    errors.push(
      'المتغير VITE_SUPABASE_URL غير مضبوط. أضف رابط مشروع Supabase القائم في ملف .env.'
    );
  } else {
    try {
      const parsed = new URL(rawUrl);
      const isLocalHttp =
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

      if (parsed.protocol !== 'https:' && !isLocalHttp) {
        errors.push('الرابط VITE_SUPABASE_URL يجب أن يستخدم بروتوكول HTTPS.');
      } else if (/whacka\.app$/i.test(parsed.hostname)) {
        errors.push(
          'الرابط VITE_SUPABASE_URL يشير إلى نطاق قديم غير مدعوم؛ استخدم رابط مشروع Supabase.'
        );
      }
    } catch {
      errors.push('صيغة الرابط VITE_SUPABASE_URL غير صالحة.');
    }
  }

  if (!rawKey || isPlaceholderValue(rawKey)) {
    missing.push('VITE_SUPABASE_ANON_KEY');
    errors.push(
      'المتغير VITE_SUPABASE_ANON_KEY غير مضبوط. أضف المفتاح العام (anon / publishable) في ملف .env.'
    );
  } else if (/^sb_secret_/i.test(rawKey) || decodeJwtRoleSafe(rawKey) === 'service_role') {
    errors.push(
      'خطأ أمني: تم وضع مفتاح سري (service_role / sb_secret) في متغيرات الواجهة الأمامية. استخدم المفتاح العام فقط.'
    );
  }

  const isValid = errors.length === 0;
  const errorMessage = isValid
    ? ''
    : `تعذر تهيئة اتصال Supabase: ${errors.join(' ')}`;

  return {
    isValid,
    url: isValid ? rawUrl : '',
    hasUrl: Boolean(rawUrl && !isPlaceholderValue(rawUrl)),
    hasKey: Boolean(rawKey && !isPlaceholderValue(rawKey)),
    missing,
    errors,
    errorMessage,
  };
}

/**
 * إنشاء عميل Supabase مع التحقق الإلزامي من متغيرات البيئة.
 * @param {Record<string, unknown>} [envSource]
 * @param {import('@supabase/supabase-js').SupabaseClientOptions<'public'>} [options]
 */
export function createSupabaseClientFromEnv(envSource = resolveDefaultEnv(), options = {}) {
  const validation = validateSupabaseEnv(envSource);
  if (!validation.isValid) {
    throw new SupabaseConfigError(validation.errorMessage, {
      missing: validation.missing,
      errors: validation.errors,
    });
  }

  const env = envSource && typeof envSource === 'object' ? envSource : {};
  const publicKey = String(
    env.VITE_SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
  ).trim();

  const mergedOptions = {
    ...options,
    db: {
      schema: 'public',
      ...(options.db || {}),
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'tohama-supabase-auth',
      ...(options.auth || {}),
    },
  };

  const client = createClient(validation.url, publicKey, mergedOptions);

  return {
    client,
    validation,
  };
}

export const supabaseConfigStatus = validateSupabaseEnv();

if (!supabaseConfigStatus.isValid && typeof window !== 'undefined') {
  console.error('[Supabase Config]', supabaseConfigStatus.errorMessage);
}

export const supabase = supabaseConfigStatus.isValid
  ? createSupabaseClientFromEnv(resolveDefaultEnv()).client
  : null;

export function hasSupabaseConfig() {
  return Boolean(supabase && supabaseConfigStatus.isValid);
}

export function getSupabaseConfigError() {
  return supabaseConfigStatus.isValid ? null : supabaseConfigStatus.errorMessage;
}

export function assertSupabaseConfig() {
  if (!supabaseConfigStatus.isValid || !supabase) {
    throw new SupabaseConfigError(
      supabaseConfigStatus.errorMessage ||
        'لم يتم إعداد متغيرات اتصال Supabase في ملف .env.',
      {
        missing: supabaseConfigStatus.missing,
        errors: supabaseConfigStatus.errors,
      }
    );
  }
  return supabaseConfigStatus;
}

export function getSupabaseClient() {
  assertSupabaseConfig();
  return supabase;
}

/**
 * فحص قرائي فقط للاتصال بقاعدة البيانات عبر قراءة الأقسام والمنتجات الظاهرة.
 */
export async function checkPublicCatalogConnection(client = getSupabaseClient()) {
  const [categoriesResult, productsResult] = await Promise.all([
    client
      .from('categories')
      .select('id, name, visible', { count: 'exact' })
      .order('sort_order', { ascending: true })
      .limit(20),
    client
      .from('products')
      .select('id, name, cat, unit, visible', { count: 'exact' })
      .order('sort_order', { ascending: true })
      .limit(10),
  ]);

  if (categoriesResult.error) {
    throw new Error(`فشل قراءة جدول الأقسام (categories): ${categoriesResult.error.message}`);
  }
  if (productsResult.error) {
    throw new Error(`فشل قراءة جدول المنتجات (products): ${productsResult.error.message}`);
  }

  return {
    ok: true,
    categoriesCount: categoriesResult.count ?? categoriesResult.data?.length ?? 0,
    productsCount: productsResult.count ?? productsResult.data?.length ?? 0,
    sampleCategories: (categoriesResult.data || []).map((c) => ({
      id: c.id,
      name: c.name,
      visible: c.visible,
    })),
    sampleProducts: (productsResult.data || []).map((p) => ({
      id: p.id,
      name: p.name,
      cat: p.cat,
      unit: p.unit,
      visible: p.visible,
    })),
  };
}
