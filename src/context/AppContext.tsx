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
import {
  apiRequest,
  clearAuthToken,
  getAuthToken,
  IS_MOCK_MODE,
  setAuthToken,
} from '@/services/api';

export interface UserProfile {
  id?: number;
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

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

interface VerificationResponse {
  verification_required: true;
  email: string;
  purpose?: 'register' | 'login';
  message?: string;
  delivery_mode?: 'smtp' | 'resend' | 'preview';
  preview_otp?: string;
}

interface RegisterDetails {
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
  logout: () => void;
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
  const [isAuthenticated, setIsAuthenticated] = useState(IS_MOCK_MODE);
  const [authLoading, setAuthLoading] = useState(!IS_MOCK_MODE);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    if (IS_MOCK_MODE) {
      setUserState({
        name: 'Mock User',
        email: 'mock@debugmind.local',
        institution: 'Demo environment',
        role: 'Student',
      });
      setAuthLoading(false);
      return;
    }

    const token = getAuthToken();

    if (!token) {
      setIsAuthenticated(false);
      setAuthLoading(false);
      return;
    }

    let active = true;

    apiRequest<UserProfile>('/api/auth/me')
      .then((account) => {
        if (!active) return;
        setUserState(account);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (!active) return;
        clearAuthToken();
        setUserState(DEFAULT_USER);
        setIsAuthenticated(false);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ editor, theme }));
    } catch {
      // Preferences remain available in memory if localStorage is unavailable.
    }
  }, [editor, theme]);

  const completeAuthentication = useCallback((response: AuthResponse) => {
    setAuthToken(response.access_token);
    setUserState(response.user);
    setIsAuthenticated(true);
  }, []);

  const login = useCallback(async (
    email: string,
    password: string,
  ): Promise<AuthActionResult> => {
    const response = await apiRequest<AuthResponse | VerificationResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email, password },
        authenticated: false,
      },
    );

    if ('verification_required' in response && response.verification_required) {
      clearAuthToken();
      setIsAuthenticated(false);
      return {
        verificationRequired: true,
        email: response.email,
        purpose: response.purpose ?? 'login',
        message: response.message,
        deliveryMode: response.delivery_mode,
        previewOtp: response.preview_otp,
      };
    }

    completeAuthentication(response as AuthResponse);
    return { verificationRequired: false };
  }, [completeAuthentication]);

  const register = useCallback(async (
    details: RegisterDetails,
  ): Promise<AuthActionResult> => {
    const response = await apiRequest<AuthResponse | VerificationResponse>(
      '/api/auth/register',
      {
        method: 'POST',
        body: details,
        authenticated: false,
      },
    );

    if ('verification_required' in response && response.verification_required) {
      clearAuthToken();
      setIsAuthenticated(false);
      return {
        verificationRequired: true,
        email: response.email,
        purpose: response.purpose ?? 'register',
        message: response.message,
        deliveryMode: response.delivery_mode,
        previewOtp: response.preview_otp,
      };
    }

    completeAuthentication(response as AuthResponse);
    return { verificationRequired: false };
  }, [completeAuthentication]);

  const verifyEmail = useCallback(async (email: string, code: string) => {
    const response = await apiRequest<AuthResponse>('/api/auth/verify-email', {
      method: 'POST',
      body: { email, code },
      authenticated: false,
    });

    completeAuthentication(response);
  }, [completeAuthentication]);

  const resendVerification = useCallback(async (email: string): Promise<AuthActionResult> => {
    const response = await apiRequest<VerificationResponse>('/api/auth/resend-verification', {
      method: 'POST',
      body: { email },
      authenticated: false,
    });
    return {
      verificationRequired: true,
      email: response.email,
      purpose: response.purpose,
      message: response.message,
      deliveryMode: response.delivery_mode,
      previewOtp: response.preview_otp,
    };
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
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
    if (IS_MOCK_MODE) {
      let nextProfile: UserProfile = { ...user, ...patch };
      setUserState(nextProfile);
      return nextProfile;
    }

    const updated = await apiRequest<UserProfile>('/api/auth/me', {
      method: 'PATCH',
      body: patch,
    });
    setUserState(updated);
    return updated;
  }, [user]);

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
