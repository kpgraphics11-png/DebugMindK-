import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';

/** Persistent app shell: fixed sidebar + sticky navbar + scrollable content. */
export function AppLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  // Close the mobile drawer and reset scroll on navigation.
  useEffect(() => {
    setNavOpen(false);
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <Navbar onMenuClick={() => setNavOpen(true)} />
        <main ref={mainRef} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <footer className="border-t border-navy-700/60 px-4 py-3 text-center text-[11px] text-slate-600 sm:px-6">
          DebugMind by IIT Dharwad team FNSoAI
        </footer>
      </div>
    </div>
  );
}

