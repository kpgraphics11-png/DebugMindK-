import type { ReactNode } from 'react';

interface DashboardCardProps {
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** Base card used across dashboard, analyzer, analytics and settings. */
export function DashboardCard({
  title,
  subtitle,
  icon,
  action,
  className = '',
  bodyClassName = '',
  children,
}: DashboardCardProps) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-navy-700/60 px-4 py-3 sm:px-5">
          <div className="flex items-start gap-2.5">
            {icon && <span className="mt-0.5 text-cyan-400">{icon}</span>}
            <div>
              {title && <h2 className="text-sm font-semibold text-slate-100">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={`p-4 sm:p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
