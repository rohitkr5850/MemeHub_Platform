import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Settings2,
  Sun,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';

import { useAuth } from '@/features/auth/hooks/useAuth';
import BrandMark from '@/shared/components/ui/BrandMark';

const navigation = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/create', label: 'Create', icon: PlusCircle },
];

const accountLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'Edit profile', icon: Settings2 },
];

function Brand() {
  return (
    <Link
      to="/"
      aria-label="MemeHub home"
      className="inline-flex min-w-0 items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
    >
      <BrandMark className="h-10 w-10 rounded-[15px] sm:h-11 sm:w-11" />
      <span className="min-w-0 leading-none">
        <span className="block font-display text-[1.35rem] font-extrabold tracking-tight text-base-content sm:text-2xl">
          Meme<span className="text-primary-500">Hub</span>
        </span>
        <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-base-content/45 sm:block">
          Your meme community
        </span>
      </span>
    </Link>
  );
}

function ThemeToggle({ isDarkMode, onToggle, compact = false }) {
  const label = isDarkMode ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = isDarkMode ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDarkMode}
      aria-label={label}
      title={`Dark mode ${isDarkMode ? 'on' : 'off'} · ${label}`}
      className={`group relative inline-flex shrink-0 items-center rounded-full border border-base-300 bg-base-200 p-1 shadow-sm transition duration-200 hover:border-primary-500/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 ${
        compact ? 'h-10 w-[68px]' : 'h-11 w-[76px]'
      }`}
    >
      <span className="pointer-events-none absolute inset-0 flex items-center justify-between px-[11px] text-base-content/45" aria-hidden="true">
        <Sun size={compact ? 15 : 16} strokeWidth={2.2} />
        <Moon size={compact ? 15 : 16} strokeWidth={2.2} />
      </span>
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 34 }}
        className={`relative z-10 grid place-items-center rounded-full shadow-md ${
          compact ? 'h-8 w-8' : 'h-9 w-9'
        } ${isDarkMode ? 'ml-auto bg-primary-500 text-white' : 'mr-auto bg-base-100 text-amber-500'}`}
        aria-hidden="true"
      >
        <Icon size={compact ? 16 : 17} strokeWidth={2.2} />
      </motion.span>
    </button>
  );
}

function NavigationLinks({ mobile = false, onNavigate, isAuthenticated }) {
  const visibleNavigation = navigation.filter(
    ({ to }) => to !== '/leaderboard' || isAuthenticated
  );

  return (
    <nav aria-label={mobile ? 'Mobile navigation' : 'Main navigation'}>
      <div className={mobile ? 'grid gap-1.5' : 'flex items-center gap-1 rounded-2xl border border-base-300/70 bg-base-200/70 p-1.5'}>
        {visibleNavigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `${mobile
                ? 'flex min-h-12 w-full items-center gap-3 rounded-xl px-3.5 text-[15px] font-semibold'
                : 'inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold'
              } transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                isActive
                  ? 'bg-base-100 text-primary-600 shadow-sm ring-1 ring-base-300/60'
                  : 'text-base-content/70 hover:bg-base-100/75 hover:text-base-content'
              }`
            }
          >
            <Icon size={mobile ? 19 : 17} strokeWidth={2.1} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function Avatar({ user, size = 'normal' }) {
  const initials = user?.username?.trim()?.charAt(0)?.toUpperCase() || 'M';
  const dimensions = size === 'large' ? 'h-12 w-12 text-base' : 'h-9 w-9 text-sm';

  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-500 text-white font-bold ring-2 ring-primary-500/20 ${dimensions}`}>
      {user?.profilePicture ? (
        <img
          src={user.profilePicture}
          alt=""
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        initials
      )}
    </span>
  );
}

function ProfileMenu({ user, onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls="account-menu"
        className={`inline-flex h-11 items-center gap-2 rounded-2xl border px-1.5 pr-2.5 transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 ${
          isOpen
            ? 'border-primary-500/40 bg-base-200'
            : 'border-base-300/80 bg-base-100 hover:border-primary-500/30 hover:bg-base-200'
        }`}
      >
        <Avatar user={user} />
        <span className="max-w-28 truncate text-sm font-semibold text-base-content">
          {user?.username}
        </span>
        <ChevronDown
          size={15}
          className={`text-base-content/50 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="account-menu"
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 top-[calc(100%+0.7rem)] z-50 w-64 origin-top-right overflow-hidden rounded-2xl border border-base-300 bg-base-100 p-1.5 text-base-content shadow-xl shadow-black/10"
          >
            <div role="presentation" className="mb-1 flex items-center gap-3 rounded-xl bg-base-200/80 px-3 py-3">
              <Avatar user={user} size="large" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{user?.username}</p>
                <p className="truncate text-xs text-base-content/60">{user?.email}</p>
              </div>
            </div>

            {accountLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    isActive
                      ? 'bg-primary-500/10 text-primary-600'
                      : 'text-base-content/75 hover:bg-base-200 hover:text-base-content'
                  }`
                }
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </NavLink>
            ))}

            <div role="presentation" className="my-1.5 border-t border-base-300" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
              className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-error-500 transition-colors hover:bg-error-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-500"
            >
              <LogOut size={17} aria-hidden="true" />
              Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Navbar() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem('mh-theme') !== 'light';
    } catch {
      return true;
    }
  });
  const mobilePanelRef = useRef(null);
  const mobileTriggerRef = useRef(null);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const theme = isDarkMode ? 'memeHubDark' : 'memehub';
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('mh-theme', isDarkMode ? 'dark' : 'light');
    document.documentElement.style.colorScheme = isDarkMode ? 'dark' : 'light';
  }, [isDarkMode]);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobileOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        !mobilePanelRef.current?.contains(event.target) &&
        !mobileTriggerRef.current?.contains(event.target)
      ) {
        setIsMobileOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return undefined;

    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyOverscroll = document.body.style.overscrollBehavior;
    const previousDocumentOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    document.documentElement.style.overflow = 'hidden';

    const preventBackgroundTouchScroll = (event) => {
      if (!mobilePanelRef.current?.contains(event.target)) event.preventDefault();
    };
    document.addEventListener('touchmove', preventBackgroundTouchScroll, { passive: false });

    return () => {
      document.removeEventListener('touchmove', preventBackgroundTouchScroll);
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.overscrollBehavior = previousBodyOverscroll;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, [isMobileOpen]);

  const toggleTheme = () => setIsDarkMode((dark) => !dark);
  const handleLogout = () => {
    logout();
    setIsMobileOpen(false);
    navigate('/');
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b border-base-300/70 bg-base-100/90 text-base-content backdrop-blur-xl transition-shadow duration-200 ${
        isScrolled || isMobileOpen ? 'shadow-md shadow-black/5' : 'shadow-sm shadow-black/[0.02]'
      }`}
    >
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex h-[4.25rem] items-center justify-between gap-3 sm:h-[4.75rem]">
          <Brand />

          <div className="hidden flex-1 justify-center lg:flex">
            <NavigationLinks isAuthenticated={isAuthenticated} />
          </div>

          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <ThemeToggle isDarkMode={isDarkMode} onToggle={toggleTheme} />
            {isAuthenticated && user ? (
              <ProfileMenu user={user} onLogout={handleLogout} />
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center rounded-2xl px-4 text-sm font-semibold text-base-content/75 transition hover:bg-base-200 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-primary-500 px-4 text-sm font-bold text-white shadow-md shadow-primary-500/20 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
                >
                  Sign up
                  <UserRound size={16} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <ThemeToggle isDarkMode={isDarkMode} onToggle={toggleTheme} compact />
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => setIsMobileOpen((open) => !open)}
              aria-label={isMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-controls="mobile-navigation"
              aria-expanded={isMobileOpen}
              className={`grid h-10 w-10 place-items-center rounded-2xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 ${
                isMobileOpen
                  ? 'border-primary-500/40 bg-primary-500/10 text-primary-600'
                  : 'border-base-300/80 bg-base-100 text-base-content hover:bg-base-200'
              }`}
            >
              {isMobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            id="mobile-navigation"
            ref={mobilePanelRef}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-4.25rem)] overflow-y-auto overscroll-contain border-b border-base-300 bg-base-100/95 px-4 pb-4 pt-3 shadow-xl shadow-black/10 backdrop-blur-xl sm:max-h-[calc(100dvh-4.75rem)] sm:px-6 lg:hidden"
          >
            <div className="mx-auto max-w-7xl">
              <NavigationLinks
                mobile
                isAuthenticated={isAuthenticated}
                onNavigate={() => setIsMobileOpen(false)}
              />

              {isAuthenticated && user ? (
                <div className="mt-3 border-t border-base-300 pt-3">
                  <div className="mb-2 flex items-center gap-3 rounded-2xl bg-base-200/80 p-3">
                    <Avatar user={user} size="large" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-base-content">{user.username}</p>
                      <p className="truncate text-xs text-base-content/60">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {accountLinks.map(({ to, label, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setIsMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                            isActive
                              ? 'border-primary-500/30 bg-primary-500/10 text-primary-600'
                              : 'border-base-300 bg-base-100 text-base-content/75 hover:bg-base-200'
                          }`
                        }
                      >
                        <Icon size={16} aria-hidden="true" />
                        {label}
                      </NavLink>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-error-500/15 bg-error-500/10 text-sm font-semibold text-error-500 transition hover:bg-error-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-500"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Log out
                  </button>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-base-300 pt-3">
                  <Link
                    to="/login"
                    onClick={() => setIsMobileOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-sm font-semibold text-base-content transition hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMobileOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary-500 px-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                  >
                    Sign up
                    <UserRound size={15} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
