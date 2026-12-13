import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  BrainCircuit,
  Bug,
  Code2,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/analyzer', label: 'Code Analyzer', icon: Code2, end: false },
  { to: '/diagnosis', label: 'AI Diagnosis', icon: BrainCircuit, end: false },
  { to: '/practice', label: 'Practice Arena', icon: Target, end: false },
  { to: '/analytics', label: 'Learning Analytics', icon: BarChart3, end: false },
  { to: '/codingo', label: 'Codingo', icon: Bot, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/analyzer': 'Code Analyzer',
  '/diagnosis': 'AI Diagnosis',
  '/practice': 'Practice Arena',
  '/analytics': 'Learning Analytics',
  '/codingo': 'Codingo AI Assistant',
  '/settings': 'Settings',
};

export function AppLayout() {
  const { user, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = PAGE_TITLES[location.pathname] ?? 'DebugMind';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-navy-700/70 px-5 py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-500/10">
          <Bug className="h-5 w-5 text-cyan-400" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold tracking-tight text-slate-50">DebugMind</p>
          <p className="truncate text-[11px] text-slate-500">C++ Diagnostic Tutor</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-300 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.28)]'
                  : 'text-slate-400 hover:bg-navy-800/70 hover:text-slate-100'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-navy-700/70 p-4">
        <div className="mb-3 min-w-0">
          <p className="truncate text-sm font-semibold text-slate-200">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary w-full justify-center py-1.5 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-navy-950 text-slate-200">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-navy-700/70 bg-navy-900/80 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-navy-700 bg-navy-900">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-slate-100"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-navy-700/70 bg-navy-900/80 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-navy-700 bg-navy-850 text-slate-300 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-base font-semibold text-slate-100 sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-200">{user.name}</p>
              <p className="text-[11px] text-slate-500">
                {user.role || 'Student'}
                {user.institution ? ` · ${user.institution}` : ''}
              </p>
            </div>
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-cyan-500/30 bg-cyan-500/15 text-xs font-bold text-cyan-300">
              {(user.name || 'U').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
