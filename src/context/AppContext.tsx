import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AnalysisResult } from '@/types';
import { apiRequest, IS_MOCK_MODE, setAccessToken } from '@/services/api';
import {
  saveOfflineProfile,
  setOfflineUserEmail,
  syncOfflineSnapshotToServer,
} from '@/services/offlineDb';
import { emitProgressUpdated } from '@/services/progressEvents';

export interface UserProfile {
  id?: string | number;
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
  purpose?: 'register' | 'login';
  message?: string;
  deliveryMode?: 'smtp' | 'resend' | 'preview';
  previewOtp?: string;
}

interface AuthSuccessPayload {
  access_token: string;
  token_type: 'bearer';
  user: UserProfile;
}

interface VerificationRequiredPayload {
  verification_required: true;
  email: string;
  purpose: 'register' | 'login';
  message: string;
  delivery_mode: 'smtp' | 'resend' | 'preview';
  preview_otp?: string;
}

type ServerAuthResponse = AuthSuccessPayload | VerificationRequiredPayload;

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
  verifyEmail: (email: string, code: string) => Promise<void>;
  resendVerification: (email: string) => Promise<AuthActionResult>;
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

  const applyAuthenticatedUser = useCallback(async (profile: UserProfile, token?: string) => {
    if (token) {
      setAccessToken(token);
    }
    setOfflineUserEmail(profile.email);
    setUserState(profile);
    setIsAuthenticated(true);
    await saveOfflineProfile({
      name: profile.name,
      email: profile.email,
      institution: profile.institution,
      role: profile.role,
    });
    void syncOfflineSnapshotToServer(profile.email).then(() => {
      emitProgressUpdated();
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const res = await apiRequest<{ authenticated?: boolean; user: UserProfile | null }>(
          '/api/auth/session',
          { method: 'GET' },
        );
        if (!active) return;
        if (res.user) {
          await applyAuthenticatedUser(res.user);
        } else {
          setAccessToken(null);
          setOfflineUserEmail(null);
          setUserState(DEFAULT_USER);
          setIsAuthenticated(false);
        }
      } catch {
        if (!active) return;
        setAccessToken(null);
        setOfflineUserEmail(null);
        setUserState(DEFAULT_USER);
        setIsAuthenticated(false);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, [applyAuthenticatedUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ editor, theme }));
    } catch {
      // Preferences remain available in memory if localStorage is unavailable.
    }
  }, [editor, theme]);

  const handleServerAuthResponse = useCallback(
    async (res: ServerAuthResponse): Promise<AuthActionResult> => {
      if ('access_token' in res) {
        await applyAuthenticatedUser(res.user, res.access_token);
        return { verificationRequired: false };
      }
      return {
        verificationRequired: true,
        email: res.email,
        purpose: res.purpose,
        message: res.message,
        deliveryMode: res.delivery_mode,
        previewOtp: res.preview_otp,
      };
    },
    [applyAuthenticatedUser],
  );

  const login = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const res = await apiRequest<ServerAuthResponse>('/api/auth/login', {
        method: 'POST',
        authenticated: false,
        body: { email: email.trim(), password },
      });
      return handleServerAuthResponse(res);
    },
    [handleServerAuthResponse],
  );

  const register = useCallback(
    async (details: RegisterDetails): Promise<AuthActionResult> => {
      const res = await apiRequest<ServerAuthResponse>('/api/auth/register', {
        method: 'POST',
        authenticated: false,
        body: {
          name: details.name.trim(),
          email: details.email.trim(),
          password: details.password,
          institution: (details.institution ?? '').trim(),
          role: (details.role ?? 'Student').trim() || 'Student',
        },
      });
      return handleServerAuthResponse(res);
    },
    [handleServerAuthResponse],
  );

  const verifyEmail = useCallback(
    async (email: string, code: string) => {
      const res = await apiRequest<AuthSuccessPayload>('/api/auth/verify-email', {
        method: 'POST',
        authenticated: false,
        body: { email: email.trim(), code: code.trim() },
      });
      await applyAuthenticatedUser(res.user, res.access_token);
    },
    [applyAuthenticatedUser],
  );

  const resendVerification = useCallback(async (email: string): Promise<AuthActionResult> => {
    const res = await apiRequest<VerificationRequiredPayload>('/api/auth/resend-verification', {
      method: 'POST',
      authenticated: false,
      body: { email: email.trim() },
    });
    return {
      verificationRequired: true,
      email: res.email,
      purpose: res.purpose,
      message: res.message,
      deliveryMode: res.delivery_mode,
      previewOtp: res.preview_otp,
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', authenticated: false });
    } catch {
      // Clear local session regardless of network reachability
    }
    setAccessToken(null);
    setOfflineUserEmail(null);
    setUserState(DEFAULT_USER);
    setIsAuthenticated(false);
    setLastAnalysisState(null);
  }, []);

  const setUser = useCallback((patch: Partial<UserProfile>) => {
    setUserState((previous) => ({ ...previous, ...patch }));
  }, []);

  const updateProfile = useCallback(
    async (patch: { name: string; institution: string; role: string }): Promise<UserProfile> => {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PATCH',
        body: patch,
      });
      setUserState(res.user);
      await saveOfflineProfile({
        name: res.user.name,
        email: res.user.email,
        institution: res.user.institution,
        role: res.user.role,
      });
      return res.user;
    },
    [],
  );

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
      verifyEmail,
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
      verifyEmail,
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
