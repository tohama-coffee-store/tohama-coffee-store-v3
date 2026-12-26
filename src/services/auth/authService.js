import { hasSupabaseConfig, getSupabaseConfigError } from '../../database/supabaseClient.js';
import {
  fetchStoreAdminByUserId,
  getAuthenticatedUser,
  getCurrentSession,
  signInWithEmailPassword,
  signOutUser,
  subscribeToAuthState,
} from '../../database/authRepository.js';

export function mapAuthUser(rawUser) {
  if (!rawUser || !rawUser.id) return null;
  const email = String(rawUser.email || '').trim();
  const displayName =
    rawUser.user_metadata?.display_name ||
    rawUser.user_metadata?.full_name ||
    (email ? email.split('@')[0] : '') ||
    'مدير المتجر';

  return {
    id: String(rawUser.id),
    email,
    displayName: String(displayName),
  };
}

export function isSessionExpiredError(error) {
  if (!error) return false;
  const status = Number(error.status ?? error.cause?.status ?? 0);
  const code = String(error.code ?? error.cause?.code ?? '').toLowerCase();
  const message = String(error.message ?? error.cause?.message ?? '').toLowerCase();

  if (status === 401 || status === 403) {
    if (
      message.includes('jwt') ||
      message.includes('session') ||
      message.includes('token') ||
      message.includes('auth') ||
      code.includes('session') ||
      code.includes('jwt') ||
      code === 'pgrst301'
    ) {
      return true;
    }
  }

  return (
    code === 'session_not_found' ||
    code === 'session_expired' ||
    code === 'bad_jwt' ||
    code === 'pgrst301' ||
    message.includes('jwt expired') ||
    message.includes('invalid jwt') ||
    message.includes('invalid refresh token') ||
    message.includes('refresh token not found') ||
    message.includes('session from session_id claim') ||
    message.includes('auth session missing')
  );
}

export function translateAuthError(error) {
  if (!error) return 'حدث خطأ غير متوقع أثناء المصادقة.';
  const status = Number(error.status ?? error.cause?.status ?? 0);
  const code = String(error.code ?? error.cause?.code ?? '').toLowerCase();
  const message = String(error.message ?? error.cause?.message ?? '').toLowerCase();

  if (
    message.includes('invalid login credentials') ||
    code === 'invalid_credentials'
  ) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }

  if (message.includes('email not confirmed') || code === 'email_not_confirmed') {
    return 'لم يتم تفعيل البريد الإلكتروني لهذا الحساب بعد.';
  }

  if (message.includes('user not found') || code === 'user_not_found') {
    return 'لا يوجد حساب مسجل بهذه البيانات.';
  }

  if (status === 429 || message.includes('too many requests') || message.includes('rate limit')) {
    return 'تم تنفيذ محاولات دخول متكررة، يرجى الانتظار قليلًا ثم المحاولة مجددًا.';
  }

  if (isSessionExpiredError(error)) {
    return 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى.';
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch')
  ) {
    return 'تعذر الاتصال بخادم المصادقة، يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.';
  }

  return 'تعذر إتمام عملية المصادقة حاليًا، يرجى المحاولة مرة أخرى.';
}

async function safeBestEffortSignOut(client) {
  try {
    await signOutUser({ client });
  } catch {
    // تجاهل أي خطأ ثانوي أثناء تنظيف الجلسة المنتهية
  }
}

/**
 * طبقة خدمات المصادقة وصلاحيات الأدمن عبر Supabase Auth وجدول store_admins.
 */
export const authService = {
  isConfigured() {
    return hasSupabaseConfig();
  },

  getConfigError() {
    return getSupabaseConfigError();
  },

  async verifyAdminForSession(session, { validateJwt = true, client } = {}) {
    if (!this.isConfigured() && !client) {
      return {
        status: 'config_error',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage:
          this.getConfigError() || 'إعدادات اتصال Supabase غير مكتملة.',
      };
    }

    if (!session?.user) {
      return {
        status: 'unauthenticated',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage: '',
      };
    }

    let verifiedRawUser = session.user;

    if (validateJwt) {
      try {
        const liveUser = await getAuthenticatedUser({ client });
        if (!liveUser) {
          await safeBestEffortSignOut(client);
          return {
            status: 'expired',
            user: null,
            isAdmin: false,
            adminRecord: null,
            errorMessage: 'انتهت صلاحية جلسة الدخول، يرجى تسجيل الدخول مرة أخرى.',
          };
        }
        verifiedRawUser = liveUser;
      } catch (err) {
        if (isSessionExpiredError(err)) {
          await safeBestEffortSignOut(client);
          return {
            status: 'expired',
            user: null,
            isAdmin: false,
            adminRecord: null,
            errorMessage: 'انتهت صلاحية الجلسة الحالية، يرجى تسجيل الدخول مرة أخرى.',
          };
        }
        return {
          status: 'verification_error',
          user: mapAuthUser(session.user),
          isAdmin: false,
          adminRecord: null,
          errorMessage: translateAuthError(err),
        };
      }
    }

    const mappedUser = mapAuthUser(verifiedRawUser);

    try {
      const adminRecord = await fetchStoreAdminByUserId(verifiedRawUser.id, { client });
      if (!adminRecord || String(adminRecord.user_id) !== String(verifiedRawUser.id)) {
        return {
          status: 'forbidden',
          user: mappedUser,
          isAdmin: false,
          adminRecord: null,
          errorMessage:
            'تم تسجيل الدخول، لكن هذا الحساب غير مدرج ضمن صلاحيات الإدارة في جدول store_admins.',
        };
      }

      return {
        status: 'authorized',
        user: mappedUser,
        isAdmin: true,
        adminRecord,
        errorMessage: '',
      };
    } catch (err) {
      if (isSessionExpiredError(err)) {
        await safeBestEffortSignOut(client);
        return {
          status: 'expired',
          user: null,
          isAdmin: false,
          adminRecord: null,
          errorMessage: 'انتهت صلاحية الجلسة أثناء التحقق من الصلاحيات، يرجى تسجيل الدخول مجددًا.',
        };
      }

      return {
        status: 'verification_error',
        user: mappedUser,
        isAdmin: false,
        adminRecord: null,
        errorMessage:
          'تعذر التحقق من صلاحية الأدمن من قاعدة البيانات حاليًا. يرجى إعادة المحاولة.',
      };
    }
  },

  async restoreSession({ client } = {}) {
    if (!this.isConfigured() && !client) {
      return {
        status: 'config_error',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage:
          this.getConfigError() || 'إعدادات اتصال Supabase غير مكتملة.',
      };
    }

    try {
      const session = await getCurrentSession({ client });
      if (!session?.user) {
        return {
          status: 'unauthenticated',
          user: null,
          isAdmin: false,
          adminRecord: null,
          errorMessage: '',
        };
      }

      return await this.verifyAdminForSession(session, {
        validateJwt: true,
        client,
      });
    } catch (err) {
      if (isSessionExpiredError(err)) {
        await safeBestEffortSignOut(client);
        return {
          status: 'expired',
          user: null,
          isAdmin: false,
          adminRecord: null,
          errorMessage: 'انتهت صلاحية الجلسة المحفوظة، يرجى تسجيل الدخول من جديد.',
        };
      }

      return {
        status: 'verification_error',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage: translateAuthError(err),
      };
    }
  },

  async signInWithPassword(email, password, { client } = {}) {
    if (!this.isConfigured() && !client) {
      return {
        status: 'config_error',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage:
          this.getConfigError() || 'إعدادات اتصال Supabase غير مكتملة.',
      };
    }

    const normalizedEmail = String(email || '').trim();
    const rawPassword = String(password || '');

    if (!normalizedEmail || !rawPassword) {
      return {
        status: 'login_error',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
      };
    }

    try {
      const { session, user } = await signInWithEmailPassword({
        email: normalizedEmail,
        password: rawPassword,
        client,
      });

      const effectiveSession = session || (user ? { user } : null);
      return await this.verifyAdminForSession(effectiveSession, {
        validateJwt: false,
        client,
      });
    } catch (err) {
      return {
        status: 'login_error',
        user: null,
        isAdmin: false,
        adminRecord: null,
        errorMessage: translateAuthError(err),
      };
    }
  },

  async signOut({ client } = {}) {
    if (!this.isConfigured() && !client) {
      return;
    }
    await signOutUser({ client });
  },

  subscribeToAuthChanges(callback, { client } = {}) {
    if (!this.isConfigured() && !client) {
      return () => {};
    }
    return subscribeToAuthState(callback, { client });
  },
};
