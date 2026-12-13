import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth';
import type { AnalysisResult } from '@/types';
import { auth } from '@/firebase';
import { IS_MOCK_MODE } from '@/services/api';
import {
  clearFirestoreUserCache,
  ensureUserProfileDoc,
  updateUserProfileDoc,
} from '@/services/firestoreData';

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  institution: string;
  role: string;
}

export interface EditorPrefs {
  fontSize: number;
  minimap: boolean;
  defaultDifficulty: 'Easy' | 'Medium' | 'Hard';
}

export type ThemePreference = 'dark' | 'light';

export interface RegisterDetails {
  name: string;
  email: string;
  password: string;
  institution?: string;
  role?: string;
}

export interface AuthActionResult {
  verificationRequired: boolean;
  email?: string;
  message?: string;
}

interface AppState {
  user: UserProfile;
  setUser: (patch: Partial<UserProfile>) => void;
  updateProfile: (patch: { name: string; institution: string; role: string }) => Promise<UserProfile>;
  editor: EditorPrefs;
  setEditor: (patch: Partial<EditorPrefs>) => void;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  lastAnalysis: AnalysisResult | null;
  setLastAnalysis: (result: AnalysisResult) => void;
  mockMode: boolean;
  isAuthenticated: boolean;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  register: (details: RegisterDetails) => Promise<AuthActionResult>;
  checkEmailVerification: () => Promise<void>;
  resendVerification: () => Promise<string>;
  logout: () => Promise<void>;
}

const DEFAULT_USER: UserProfile = {
  name: 'Guest',
  email: '',
  institution: '',
  role: '',
};

const DEFAULT_EDITOR: EditorPrefs = {
  fontSize: 13,
  minimap: false,
  defaultDifficulty: 'Medium',
};

const STORAGE_KEY = 'debugmind.prefs.v1';
const PENDING_PROFILE_PREFIX = 'debugmind.pending_profile.';

interface PersistedPrefs {
  editor?: EditorPrefs;
  theme?: ThemePreference;
}

function loadPersisted(): PersistedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedPrefs) : {};
  } catch {
    return {};
  }
}

function savePendingProfile(email: string, profile: { name: string; institution: string; role: string }) {
  try {
    sessionStorage.setItem(`${PENDING_PROFILE_PREFIX}${email.toLowerCase()}`, JSON.stringify(profile));
  } catch {
    // Ignore storage unavailability
  }
}

function consumePendingProfile(
  email: string | null | undefined,
): { name?: string; institution?: string; role?: string } | undefined {
  if (!email) return undefined;
  const key = `${PENDING_PROFILE_PREFIX}${email.toLowerCase()}`;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return undefined;
    sessionStorage.removeItem(key);
    return JSON.parse(raw) as { name?: string; institution?: string; role?: string };
  } catch {
    return undefined;
  }
}

function formatFirebaseAuthError(err: unknown): Error {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = String((err as { code: unknown }).code);
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return new Error('Invalid email or password.');
    }
    if (code === 'auth/email-already-in-use') {
      return new Error('An account with this email already exists. Click Sign in below.');
    }
    if (code === 'auth/invalid-email') {
      return new Error('Please enter a valid email address.');
    }
    if (code === 'auth/weak-password') {
      return new Error('Password must be at least 6 characters.');
    }
    if (code === 'auth/operation-not-allowed') {
      return new Error(
        'Email/Password sign-in is not enabled in Firebase Console yet. Enable Email/Password under Authentication -> Sign-in method.',
      );
    }
    if (code === 'auth/too-many-requests') {
      return new Error('Too many attempts. Please wait a moment and try again.');
    }
    if (code === 'auth/network-request-failed') {
      return new Error('Network error while contacting authentication server. Please try again.');
    }
  }
  return err instanceof Error ? err : new Error('Authentication failed.');
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const persisted = useMemo(loadPersisted, []);

  const [user, setUserState] = useState<UserProfile>(DEFAULT_USER);
  const [editor, setEditorState] = useState<EditorPrefs>({
    ...DEFAULT_EDITOR,
    ...persisted.editor,
  });
  const [theme, setTheme] = useState<ThemePreference>(
    persisted.theme === 'light' ? 'light' : 'dark',
  );
  const [lastAnalysis, setLastAnalysisState] = useState<AnalysisResult | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser || !firebaseUser.emailVerified) {
        clearFirestoreUserCache();
        setUserState(DEFAULT_USER);
        setIsAuthenticated(false);
        setLastAnalysisState(null);
        setAuthLoading(false);
        return;
      }

      try {
        const pending = consumePendingProfile(firebaseUser.email);
        const profile = await ensureUserProfileDoc(firebaseUser, pending);
        if (!active) return;
        setUserState({
          id: profile.uid,
          name: profile.name,
          email: profile.email,
          institution: profile.institution,
          role: profile.role,
        });
        setIsAuthenticated(true);
      } catch (err) {
        console.error('Failed to sync Firebase user profile:', err);
        if (!active) return;
        setUserState({
          id: firebaseUser.uid,
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'DebugMind Learner',
          email: firebaseUser.email || '',
          institution: '',
          role: 'Student',
        });
        setIsAuthenticated(true);
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ editor, theme }));
    } catch {
      // Preferences remain available in memory if localStorage is unavailable.
    }
  }, [editor, theme]);

  const login = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      await credential.user.reload();

      if (!credential.user.emailVerified) {
        return {
          verificationRequired: true,
          email: credential.user.email || email.trim(),
          message: 'Please verify your email via the link sent to your inbox, then continue.',
        };
      }

      await credential.user.getIdToken(true);
      const pending = consumePendingProfile(credential.user.email);
      const profile = await ensureUserProfileDoc(credential.user, pending);
      setUserState({
        id: profile.uid,
        name: profile.name,
        email: profile.email,
        institution: profile.institution,
        role: profile.role,
      });
      setIsAuthenticated(true);
      return { verificationRequired: false };
    } catch (err) {
      throw formatFirebaseAuthError(err);
    }
  }, []);

  const register = useCallback(async (details: RegisterDetails): Promise<AuthActionResult> => {
    const cleanEmail = details.email.trim();
    const cleanName = details.name.trim();
    const cleanInstitution = (details.institution ?? '').trim();
    const cleanRole = (details.role ?? 'Student').trim() || 'Student';

    try {
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, details.password);
      savePendingProfile(cleanEmail, {
        name: cleanName,
        institution: cleanInstitution,
        role: cleanRole,
      });
      await updateFirebaseProfile(credential.user, { displayName: cleanName });
      await sendEmailVerification(credential.user);
      return {
        verificationRequired: true,
        email: credential.user.email || cleanEmail,
        message: 'A verification link has been sent to your email address. Open it, then click below to continue.',
      };
    } catch (err) {
      throw formatFirebaseAuthError(err);
    }
  }, []);

  const checkEmailVerification = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Please sign in again to check verification status.');
    }
    await current.reload();
    if (!current.emailVerified) {
      throw new Error('Your email is not verified yet. Please click the verification link sent to your inbox (and check Spam), then try again.');
    }
    await current.getIdToken(true);
    const pending = consumePendingProfile(current.email);
    const profile = await ensureUserProfileDoc(current, pending);
    setUserState({
      id: profile.uid,
      name: profile.name,
      email: profile.email,
      institution: profile.institution,
      role: profile.role,
    });
    setIsAuthenticated(true);
  }, []);

  const resendVerification = useCallback(async (): Promise<string> => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Please sign in first to resend the verification email.');
    }
    try {
      await sendEmailVerification(current);
      return 'A new verification link has been sent to your email.';
    } catch (err) {
      throw formatFirebaseAuthError(err);
    }
  }, []);

  const logout = useCallback(async () => {
    clearFirestoreUserCache();
    await signOut(auth);
    setUserState(DEFAULT_USER);
    setIsAuthenticated(false);
    setLastAnalysisState(null);
  }, []);

  const setUser = useCallback((patch: Partial<UserProfile>) => {
    setUserState((previous) => ({ ...previous, ...patch }));
  }, []);

  const updateProfile = useCallback(async (patch: {
    name: string;
    institution: string;
    role: string;
  }): Promise<UserProfile> => {
    const updated = await updateUserProfileDoc(patch);
    const nextUser: UserProfile = {
      id: updated.uid,
      name: updated.name,
      email: updated.email,
      institution: updated.institution,
      role: updated.role,
    };
    setUserState(nextUser);
    return nextUser;
  }, []);

  const setEditor = useCallback((patch: Partial<EditorPrefs>) => {
    setEditorState((previous) => ({ ...previous, ...patch }));
  }, []);

  const setLastAnalysis = useCallback((result: AnalysisResult) => {
    setLastAnalysisState(result);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      user,
      setUser,
      updateProfile,
      editor,
      setEditor,
      theme,
      setTheme,
      lastAnalysis,
      setLastAnalysis,
      mockMode: IS_MOCK_MODE,
      isAuthenticated,
      authLoading,
      login,
      register,
      checkEmailVerification,
      resendVerification,
      logout,
    }),
    [
      user,
      setUser,
      updateProfile,
      editor,
      setEditor,
      theme,
      lastAnalysis,
      setLastAnalysis,
      isAuthenticated,
      authLoading,
      login,
      register,
      checkEmailVerification,
      resendVerification,
      logout,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
