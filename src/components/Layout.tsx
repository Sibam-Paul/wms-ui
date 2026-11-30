import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Cpu,
  Grid3X3,
  LogOut,
  Menu,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { ThemeToggle } from './ThemeToggle';
import type { UserRole } from '../types/api';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Grid3X3;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/warehouse',
    label: 'Warehouse Map',
    icon: Grid3X3,
    roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'],
  },
  {
    to: '/shuttle',
    label: 'Shuttle Status',
    icon: Cpu,
    roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'],
  },
  {
    to: '/auditor',
    label: 'Auditor Dashboard',
    icon: BarChart3,
    roles: ['ADMIN', 'AUDITOR'],
  },
  {
    to: '/users',
    label: 'User Management',
    icon: Users,
    roles: ['ADMIN'],
  },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 bg-white dark:bg-zinc-900 border-b border-zinc-300 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 xl:gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              title="GridFlow WMS"
              className="w-8 h-8 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center shrink-0"
            >
              <Warehouse className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-bold text-sm sm:text-base text-zinc-950 dark:text-zinc-50 tracking-tight whitespace-nowrap inline lg:hidden xl:inline">
              GridFlow WMS
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 shrink-0" aria-label="Main navigation">
            {visibleNav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 xl:gap-2 px-2.5 py-1.5 xl:px-3 xl:py-2 rounded-md text-xs xl:text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
            <ThemeToggle />

            <div className="text-right pl-2 border-l border-zinc-300 dark:border-zinc-700 shrink-0">
              <div className="text-xs xl:text-sm font-semibold text-zinc-950 dark:text-zinc-50 leading-tight font-mono whitespace-nowrap">
                {user.username}
              </div>
              <span className="inline-block font-mono text-[10px] xl:text-[11px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 mt-0.5 whitespace-nowrap">
                {user.role}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 xl:px-3 xl:py-2 text-xs xl:text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" aria-hidden="true" />
              Logout
            </button>
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-md border border-zinc-500 dark:border-zinc-500 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{mobileOpen ? 'Close' : 'Menu'}</span>
          </button>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="lg:hidden border-t border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-3 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="min-w-0">
                <span className="block text-sm font-semibold font-mono text-zinc-950 dark:text-zinc-50 truncate">
                  {user.username}
                </span>
                <span className="inline-block font-mono text-[11px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 mt-1">
                  {user.role}
                </span>
              </div>
              <ThemeToggle />
            </div>

            <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
              {visibleNav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 min-h-[44px] px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                        : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/70 border border-red-600 dark:border-red-500 rounded-md hover:bg-red-100 dark:hover:bg-red-900/70 transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Logout
            </button>
          </div>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        <Outlet />
      </main>
    </div>
  );
}
