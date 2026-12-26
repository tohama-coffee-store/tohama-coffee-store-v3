import { getSupabaseClient, SupabaseConfigError } from './supabaseClient.js';

export class AuthRepositoryError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'AuthRepositoryError';
    this.code = details.code || 'AUTH_REPOSITORY_ERROR';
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
      throw new AuthRepositoryError(err.message, {
        code: err.code,
        cause: err,
      });
    }
    throw new AuthRepositoryError('تعذر تهيئة عميل Supabase للمصادقة.', { cause: err });
  }
}

/**
 * قراءة الجلسة الحالية المخزنة لدى عميل Supabase Auth.
 */
export async function getCurrentSession({ client } = {}) {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new AuthRepositoryError(error.message || 'تعذر قراءة جلسة المستخدم الحالية.', {
      code: error.code || 'GET_SESSION_FAILED',
      status: error.status ?? null,
      cause: error,
    });
  }
  return data?.session || null;
}

/**
 * التحقق الحي من المستخدم عبر خادم Supabase Auth للتأكد من صلاحية التوكن وعدم انتهاء الجلسة.
 */
export async function getAuthenticatedUser({ client } = {}) {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    throw new AuthRepositoryError(error.message || 'تعذر التحقق من صلاحية الجلسة الحالية.', {
      code: error.code || 'GET_USER_FAILED',
      status: error.status ?? null,
      cause: error,
    });
  }
  return data?.user || null;
}

/**
 * تسجيل الدخول بالبريد الإلكتروني وكلمة المرور عبر Supabase Auth.
 */
export async function signInWithEmailPassword({ email, password, client } = {}) {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || '').trim(),
    password: String(password || ''),
  });

  if (error) {
    throw new AuthRepositoryError(error.message || 'فشل تسجيل الدخول عبر Supabase Auth.', {
      code: error.code || 'SIGN_IN_FAILED',
      status: error.status ?? null,
      cause: error,
    });
  }

  return {
    session: data?.session || null,
    user: data?.user || data?.session?.user || null,
  };
}

/**
 * تسجيل الخروج وإنهاء جلسة المستخدم الحالية.
 */
export async function signOutUser({ client } = {}) {
  const supabase = resolveClient(client);
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new AuthRepositoryError(error.message || 'تعذر إنهاء جلسة تسجيل الدخول.', {
      code: error.code || 'SIGN_OUT_FAILED',
      status: error.status ?? null,
      cause: error,
    });
  }
}

/**
 * التحقق من وجود المستخدم في جدول store_admins باستخدام user_id تحت حماية RLS.
 */
export async function fetchStoreAdminByUserId(userId, { client } = {}) {
  if (!userId) return null;
  const supabase = resolveClient(client);

  const { data, error } = await supabase
    .from('store_admins')
    .select('user_id, email, created_at')
    .eq('user_id', String(userId))
    .maybeSingle();

  if (error) {
    throw new AuthRepositoryError(
      error.message || 'فشل التحقق من سجل الأدمن في جدول store_admins.',
      {
        code: error.code || 'FETCH_ADMIN_FAILED',
        status: error.status ?? null,
        cause: error,
      }
    );
  }

  return data || null;
}

/**
 * الاشتراك في تغييرات حالة المصادقة من Supabase Auth.
 */
export function subscribeToAuthState(callback, { client } = {}) {
  const supabase = resolveClient(client);
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback?.(event, session || null);
  });
  return () => {
    data?.subscription?.unsubscribe?.();
  };
}
