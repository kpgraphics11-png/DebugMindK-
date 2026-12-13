import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from '@/context/AppContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Auth } from '@/pages/Auth';
import { Dashboard } from '@/pages/Dashboard';
import { CodeAnalyzer } from '@/pages/CodeAnalyzer';
import { AIDiagnosis } from '@/pages/AIDiagnosis';
import { PracticeArena } from '@/pages/PracticeArena';
import { LearningAnalytics } from '@/pages/LearningAnalytics';
import { Settings } from '@/pages/Settings';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Codingo } from '@/pages/Codingo';

function ProtectedRoutes() {
  const { isAuthenticated, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy-950">
        <p className="text-sm text-slate-400">Verifying your account...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/" replace /> : <Auth />
        }
      />

      <Route
        path="/"
        element={
          isAuthenticated ? <AppLayout /> : <Navigate to="/login" replace />
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="analyzer" element={<CodeAnalyzer />} />
        <Route path="diagnosis" element={<AIDiagnosis />} />
        <Route path="practice" element={<PracticeArena />} />
        <Route path="analytics" element={<LearningAnalytics />} />
        <Route path="settings" element={<Settings />} />
        <Route path="codingo" element={<Codingo />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? '/' : '/login'} replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ProtectedRoutes />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
