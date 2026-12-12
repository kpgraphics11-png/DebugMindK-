import { NavLink } from 'react-router-dom';
import {
  BrainCircuit,
  Mic,
  Bug,
  Dumbbell,
  FileCode2,
  LayoutDashboard,
  LineChart,
  Settings,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '@/context/AppContext';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  hint: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, hint: 'Overview of your progress' },
  { to: '/analyzer', label: 'Code Analyzer', icon: FileCode2, hint: 'GCC Â· Clang-Tidy Â· sanitizers' },
  { to: '/diagnosis', label: 'AI Diagnosis', icon: BrainCircuit, hint: 'Misconception classification' },
  { to: '/codingo', label: 'Codingo AI', icon: Mic, hint: 'Voice AI learning assistant' },
  { to: '/practice', label: 'Practice Arena', icon: Dumbbell, hint: 'AI-generated exercises' },
  { to: '/analytics', label: 'Learning Analytics', icon: LineChart, hint: 'Accuracy and trends' },
  { to: '/settings', label: 'Settings', icon: Settings, hint: 'Profile and preferences' },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  const base =
    'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors';
  return isActive
    ? `${base} bg-cyan-500/10 text-cyan-300 shadow-[inset_2px_0_0_0_#22d3ee]`
    : `${base} text-slate-400 hover:bg-navy-800/70 hover:text-slate-100`;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useApp();
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-navy-950/70 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-navy-700/70 bg-navy-900 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-navy-700/70 px-4 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-cyan-500/30 bg-cyan-500/10">
            <Bug className="h-5 w-5 text-cyan-400" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold tracking-tight text-slate-50">
              DebugMind
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
              AI Diagnostic Tutor
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-md p-1.5 text-slate-500 hover:bg-navy-800 hover:text-slate-300 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={onClose} className={navLinkClass} title={item.hint} end={item.to === '/'}>
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Profile */}
        <div className="flex items-center gap-3 border-t border-navy-700/70 px-4 py-3.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-xs font-bold text-cyan-300">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-200">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user.institution}</p>
          </div>
        </div>
      </aside>
    </>
  );
}




