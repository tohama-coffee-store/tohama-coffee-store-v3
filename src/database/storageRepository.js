import { getSupabaseClient, SupabaseConfigError } from './supabaseClient.js';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_PRODUCT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export class StorageRepositoryError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'StorageRepositoryError';
    this.code = details.code || 'STORAGE_REPOSITORY_ERROR';
    this.status = details.status ?? null;
    this.cause = details.cause;
  }
}

function resolveClient(customClient) {
  if (customClient) return customClient;
  try {
    return getSupabaseClient();
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      throw new StorageRepositoryError(err.message, {
        code: err.code,
        cause: err,
      });
    }
    throw new StorageRepositoryError('تعذر تهيئة عميل Supabase للتخزين.', { cause: err });
  }
}

function resolveExtension(file) {
  const byMime = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  if (file?.type && byMime[file.type]) {
    return byMime[file.type];
  }
  const raw = String(file?.name || '').split('.').pop()?.toLowerCase();
  return raw && /^[a-z0-9]{2,5}$/.test(raw) ? raw : 'jpg';
}

export function validateProductImageFile(file) {
  if (!file) {
    throw new StorageRepositoryError('لم يتم اختيار أي ملف صورة للرفع.', {
      code: 'IMAGE_MISSING',
    });
  }

  const fileType = String(file.type || '').toLowerCase();
  if (!ALLOWED_PRODUCT_IMAGE_TYPES.has(fileType)) {
    throw new StorageRepositoryError(
      'صيغة الملف غير مدعومة. يُسمح فقط بصور JPG أو PNG أو WEBP أو GIF.',
      { code: 'IMAGE_TYPE_INVALID' }
    );
  }

  const size = Number(file.size);
  if (Number.isFinite(size) && size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new StorageRepositoryError('حجم الصورة يجب ألا يتجاوز 5 ميجابايت.', {
      code: 'IMAGE_TOO_LARGE',
    });
  }
}

export function extractStoragePathFromPublicUrl(publicUrl, bucket = PRODUCT_IMAGES_BUCKET) {
  if (!publicUrl || typeof publicUrl !== 'string') return '';
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return '';
  const tail = publicUrl.slice(idx + marker.length).split('?')[0];
  try {
    return decodeURIComponent(tail).replace(/^\/+/, '');
  } catch {
    return tail.replace(/^\/+/, '');
  }
}

/**
 * رفع صورة منتج إلى حاوية product-images في Supabase Storage مع احترام سياسات RLS.
 */
export async function uploadProductImage(file, { folder = 'products', client } = {}) {
  validateProductImageFile(file);
  const supabase = resolveClient(client);

  const cleanFolder =
    String(folder || 'products').replace(/[^a-z0-9/_-]/gi, '') || 'products';
  const ext = resolveExtension(file);
  const uniqueName = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${cleanFolder}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new StorageRepositoryError(
      `تعذر رفع الصورة إلى مساحة التخزين: ${uploadError.message}`,
      {
        code: uploadError.code || uploadError.statusCode || 'IMAGE_UPLOAD_FAILED',
        status: uploadError.status ?? uploadError.statusCode ?? null,
        cause: uploadError,
      }
    );
  }

  const { data } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  const publicUrl = data?.publicUrl || '';
  if (!publicUrl) {
    throw new StorageRepositoryError('تم رفع الصورة ولكن تعذر استخراج رابط العرض العام.', {
      code: 'IMAGE_PUBLIC_URL_MISSING',
    });
  }

  return {
    url: publicUrl,
    path: filePath,
  };
}

/**
 * حذف صورة منتج مخصصة من حاوية product-images عبر رابطها العام إن كانت تابعة لنفس الحاوية.
 */
export async function removeProductImageByUrl(publicUrl, { client } = {}) {
  const filePath = extractStoragePathFromPublicUrl(publicUrl);
  if (!filePath) return false;

  const supabase = resolveClient(client);
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove([filePath]);

  return !error;
}
