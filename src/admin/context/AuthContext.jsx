import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { authService } from '@services/auth/authService';

const AuthContext = createContext(null);

const INITIAL_AUTH_STATE = {
  status: 'loading',
  user: null,
  adminRecord: null,
  errorMessage: '',
};

/**
 * مزوّد حالة المصادقة وجلسة الإدارة المرتبط بـ Supabase Auth وجدول store_admins.
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL_AUTH_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const manualSignOutRef = useRef(false);
  const activeSignInPromiseRef = useRef(false);
  const isRestoringRef = useRef(false);
  const hadSessionRef = useRef(false);

  const applyResolvedResult = useCallback((result, seqId) => {
    if (!isMountedRef.current || seqId !== requestSeqRef.current) return;

    hadSessionRef.current = Boolean(result?.user);

    setState({
      status: result?.status || 'unauthenticated',
      user: result?.user || null,
      adminRecord: result?.adminRecord || null,
      errorMessage: result?.errorMessage || '',
    });
  }, []);

  const restoreSession = useCallback(async () => {
    const seqId = ++requestSeqRef.current;

    if (!authService.isConfigured()) {
      applyResolvedResult(
        {
          status: 'config_error',
          user: null,
          adminRecord: null,
          errorMessage:
            authService.getConfigError() || 'إعدادات اتصال Supabase غير مكتملة.',
        },
        seqId
      );
      return;
    }

    if (isMountedRef.current) {
      setState((prev) => ({
        ...prev,
        status: 'loading',
        errorMessage: '',
      }));
    }

    isRestoringRef.current = true;
    try {
      const result = await authService.restoreSession();
      applyResolvedResult(result, seqId);
    } finally {
      if (seqId === requestSeqRef.current || !isMountedRef.current) {
        isRestoringRef.current = false;
      }
    }
  }, [applyResolvedResult]);

  useEffect(() => {
    isMountedRef.current = true;
    void restoreSession();

    const unsubscribe = authService.subscribeToAuthChanges((event, session) => {
      if (!isMountedRef.current) return;

      if (event === 'INITIAL_SESSION') {
        return;
      }

      if (event === 'SIGNED_OUT') {
        if (isRestoringRef.current) {
          return;
        }
        const seqId = ++requestSeqRef.current;
        const wasManual = manualSignOutRef.current;
        const wasPreviouslySignedIn = hadSessionRef.current;
        manualSignOutRef.current = false;
        hadSessionRef.current = false;

        setState({
          status: !wasManual && wasPreviouslySignedIn ? 'expired' : 'unauthenticated',
          user: null,
          adminRecord: null,
          errorMessage:
            !wasManual && wasPreviouslySignedIn
              ? 'انتهت صلاحية الجلسة أو تم تسجيل الخروج، يرجى إعادة تسجيل الدخول.'
              : '',
        });
        void seqId;
        return;
      }

      if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') &&
        !activeSignInPromiseRef.current
      ) {
        const seqId = ++requestSeqRef.current;
        setTimeout(() => {
          if (!isMountedRef.current || seqId !== requestSeqRef.current) return;
          void authService
            .verifyAdminForSession(session, {
              validateJwt: event === 'TOKEN_REFRESHED',
            })
            .then((result) => {
              applyResolvedResult(result, seqId);
            });
        }, 0);
      }
    });

    return () => {
      isMountedRef.current = false;
      requestSeqRef.current += 1;
      unsubscribe?.();
    };
  }, [applyResolvedResult, restoreSession]);

  const signIn = useCallback(
    async (email, password) => {
      if (isSubmitting) {
        return {
          status: 'busy',
          ok: false,
          user: null,
          isAdmin: false,
          adminRecord: null,
          errorMessage: '',
        };
      }

      const seqId = ++requestSeqRef.current;
      activeSignInPromiseRef.current = true;
      setIsSubmitting(true);

      setState((prev) => ({
        ...prev,
        errorMessage: '',
      }));

      try {
        const result = await authService.signInWithPassword(email, password);
        applyResolvedResult(result, seqId);
        return {
          ...result,
          ok: result.status === 'authorized',
        };
      } finally {
        activeSignInPromiseRef.current = false;
        if (isMountedRef.current) {
          setIsSubmitting(false);
        }
      }
    },
    [applyResolvedResult, isSubmitting]
  );

  const signOut = useCallback(async () => {
    const seqId = ++requestSeqRef.current;
    manualSignOutRef.current = true;
    hadSessionRef.current = false;

    try {
      await authService.signOut();
    } catch {
      // يتم تصفية الحالة المحلية حتى لو انتهت الجلسة مسبقًا على الخادم
    } finally {
      if (isMountedRef.current && seqId === requestSeqRef.current) {
        manualSignOutRef.current = false;
        setState({
          status: 'unauthenticated',
          user: null,
          adminRecord: null,
          errorMessage: '',
        });
      }
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setState((prev) =>
      prev.errorMessage ? { ...prev, errorMessage: '' } : prev
    );
  }, []);

  const value = useMemo(() => {
    const isLoading = state.status === 'loading';
    const isAuthenticated = Boolean(state.user);
    const isAdmin = state.status === 'authorized' && Boolean(state.user && state.adminRecord);
    const isForbidden = state.status === 'forbidden' && Boolean(state.user);
    const isSessionExpired = state.status === 'expired';
    const hasVerificationError = state.status === 'verification_error';
    const isConfigError = state.status === 'config_error';

    return {
      status: state.status,
      user: state.user,
      adminRecord: state.adminRecord,
      authError: state.errorMessage,
      isLoading,
      isSubmitting,
      isAuthenticated,
      isAdmin,
      isForbidden,
      isSessionExpired,
      hasVerificationError,
      isConfigError,
      signIn,
      signOut,
      refreshSession: restoreSession,
      clearAuthError,
    };
  }, [state, isSubmitting, signIn, signOut, restoreSession, clearAuthError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}
