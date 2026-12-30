import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  CreditCard,
  FileText,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { AccountTab, AppRoute, AuthUser } from '../types/resume';
import { BrandMark } from './BrandAndTheme';

interface TopNavProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: AuthUser | null;
  onOpenGoogleAuth: () => void;
  onOpenAccountTab: (tab: AccountTab) => void;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const PRIMARY_LINKS: Array<{ route: AppRoute; label: string }> = [
  { route: 'templates', label: 'Product Templates' },
  { route: 'pricing', label: 'Pricing' },
  { route: 'use-ai', label: 'Use AI' },
  { route: 'reddit', label: 'Check with Reddit' },
];

function GoogleGIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.29a12 12 0 0 0 0 10.8l3.99-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.99 3.11C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function TopNav({
  activeRoute,
  onNavigate,
  user,
  onOpenGoogleAuth,
  onOpenAccountTab,
  onSignOut,
  theme,
  onToggleTheme,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const go = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    setMenuOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 h-16 shrink-0 border-b border-white/[0.08] bg-[#030614]/82 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <BrandMark onClick={() => go('home')} variant={theme} />

        {/* EXACT 4 Primary Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {PRIMARY_LINKS.map((link) => {
            const isActive = activeRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => go(link.route)}
                className={`relative rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-500/15 text-blue-200 font-semibold ring-1 ring-inset ring-blue-400/30'
                    : 'text-slate-300/85 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Side: Theme Toggle + Sign in with Google OR User Avatar Dropdown */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-slate-200 transition-colors hover:border-white/30 hover:bg-white/[0.12] hover:text-white cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          {!user ? (
            <button
              type="button"
              onClick={onOpenGoogleAuth}
              className="hidden items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[13px] font-semibold text-white transition-all hover:border-white/30 hover:bg-white/[0.12] sm:inline-flex cursor-pointer"
            >
              <GoogleGIcon />
              <span>Sign in with Google</span>
            </button>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.07] py-1 pl-1 pr-2.5 text-white transition-colors hover:border-white/30 hover:bg-white/[0.12] cursor-pointer"
                aria-expanded={menuOpen}
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-white/20"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-bold text-white">
                    {user.avatarInitials}
                  </span>
                )}
                <span className="hidden max-w-[120px] truncate text-[13px] font-semibold text-white sm:inline">
                  {user.name.split(' ')[0]}
                </span>
                <span className="hidden rounded-md bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-200 lg:inline">
                  Free
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-white/12 bg-[#0B1126] text-slate-100 shadow-2xl shadow-black/60">
                  <div className="border-b border-white/10 bg-white/[0.03] px-4 py-3">
                    <p className="truncate text-[13.5px] font-semibold text-white">
                      {user.name}
                    </p>
                    <p className="truncate text-[12px] text-slate-400">{user.email}</p>
                  </div>
                  <div className="p-1.5 text-[13px]">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAccountTab('profile');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-200 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Account Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAccountTab('resumes');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-200 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                    >
                      <FileText className="h-4 w-4 text-slate-400" />
                      Saved Resumes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAccountTab('billing');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-medium text-slate-200 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <CreditCard className="h-4 w-4 text-slate-400" />
                        Plan Access
                      </span>
                      <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-200">
                        Free
                      </span>
                    </button>
                  </div>
                  <div className="border-t border-white/10 p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-rose-400 hover:bg-rose-500/12 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-white md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-b border-white/10 bg-[#070B1E] px-4 py-3 text-white shadow-xl md:hidden">
          <div className="flex flex-col gap-1">
            {PRIMARY_LINKS.map((link) => {
              const isActive = activeRoute === link.route;
              return (
                <button
                  key={link.route}
                  type="button"
                  onClick={() => go(link.route)}
                  className={`rounded-lg px-3.5 py-2.5 text-left text-[14px] font-medium ${
                    isActive
                      ? 'bg-blue-500/20 text-blue-200 font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            {!user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenGoogleAuth();
                }}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.08] px-4 py-2.5 text-[13.5px] font-semibold text-white"
              >
                <GoogleGIcon />
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
