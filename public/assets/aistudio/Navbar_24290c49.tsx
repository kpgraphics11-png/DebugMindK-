import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useApp } from '@/context/AppContext';

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Dashboard', subtitle: 'Your C++ learning overview at a glance' },
  '/analyzer': {
    title: 'Code Analyzer',
    subtitle: 'Compile, lint and sanitize your C++ submissions',
  },
  '/diagnosis': {
    title: 'AI Diagnosis',
    subtitle: 'Misconception classification with supporting evidence',
  },
  '/codingo': {
    title: 'Codingo AI',
    subtitle: 'Your voice-enabled personal C++ learning assistant',
  },
  '/practice': {
    title: 'Practice Arena',
    subtitle: 'AI-generated exercises targeted at your weak spots',
  },
  '/analytics': {
    title: 'Learning Analytics',
    subtitle: 'Progress, category accuracy and trends',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Profile, display preferences and backend connection',
  },
};

interface NavbarProps {
  onMenuClick: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useApp();

  const meta = PAGE_META[pathname] ?? PAGE_META['/'];
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-navy-700/70 bg-navy-950/80 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-navy-600 bg-navy-850 p-2 text-slate-300 transition-colors hover:border-navy-500 hover:text-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-slate-100 sm:text-lg">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {meta.subtitle}
          </p>
        </div>

        <div className="hidden items-center gap-2.5 rounded-lg border border-navy-700 bg-navy-850 py-1.5 pl-1.5 pr-3 sm:flex">
          <span className="grid h-7 w-7 place-items-center rounded-full border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-[10px] font-bold text-cyan-300">
            {initials}
          </span>
          <div className="leading-tight">
            <p className="text-xs font-semibold text-slate-200">{user.name}</p>
            <p className="text-[10px] text-slate-500">{user.institution}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-850 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-red-500/40 hover:text-red-300"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}





