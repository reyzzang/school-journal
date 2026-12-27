import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareText,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, getInitials } from '../utils/format';
import TbcBadge from './TbcBadge';

const NAV_ITEMS = [
  { to: '/', label: 'მიმოხილვა', icon: LayoutGrid, end: true },
  { to: '/journal', label: 'ჟურნალი', icon: BookOpen },
  { to: '/homework', label: 'დავალებები', icon: ClipboardList },
  { to: '/schedule', label: 'ცხრილი', icon: CalendarDays },
  { to: '/assistant', label: 'AI კონსულტანტი', icon: MessageSquareText },
];

const PAGE_TITLES = {
  '/': 'მიმოხილვა',
  '/journal': 'ჟურნალი',
  '/homework': 'საშინაო დავალებები',
  '/schedule': 'გაკვეთილების ცხრილი',
  '/assistant': 'AI კონსულტანტი',
};

const SidebarContent = ({ user, onNavigate, onLogout }) => {
  const roleLabel = ROLE_LABELS[user?.role] || '';
  const secondaryInfo =
    user?.role === 'student'
      ? `კლასი ${user.className} · ${user.studentCode}`
      : user?.role === 'parent'
        ? user?.linkedStudent
          ? `მოსწავლე: ${user.linkedStudent.fullName}`
          : 'მშობლის ანგარიში'
        : user?.teachingClasses?.length
          ? `კლასები: ${user.teachingClasses.join(', ')}`
          : 'პედაგოგი';

  return (
    <div className="flex h-full flex-col bg-shell text-shell-text">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-shell-line px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-shell-muted/30 bg-accent font-mono text-xs font-semibold text-white">
            EJ
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight text-shell-text">
              ელექტრონული ჟურნალი
            </p>
            <p className="mt-0.5 text-[11px] text-shell-muted">
              სასკოლო სისტემა
            </p>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded p-1 text-shell-muted transition-colors hover:bg-shell-hover hover:text-shell-text lg:hidden"
            aria-label="მენიუს დახურვა"
          >
            <X className="h-5 w-5" strokeWidth={1.6} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="ძირითადი ნავიგაცია">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-shell-active text-white'
                  : 'text-shell-muted hover:bg-shell-hover hover:text-shell-text'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`h-4 w-0.5 rounded-full transition-colors ${
                    isActive ? 'bg-[#88B8A2]' : 'bg-transparent'
                  }`}
                />
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom section: TBC Branding + User card */}
      <div className="space-y-3 border-t border-shell-line px-3 py-4">
        <TbcBadge variant="dark" />

        <div className="rounded-md border border-shell-line bg-shell-hover/40 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
              {getInitials(user?.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-shell-text">
                {user?.fullName}
              </p>
              <p className="truncate text-[11px] text-shell-muted">{roleLabel}</p>
            </div>
          </div>
          <p className="mt-2 truncate border-t border-shell-line/80 pt-2 text-[11px] text-shell-muted">
            {secondaryInfo}
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded border border-shell-line px-2.5 py-1.5 text-xs font-medium text-shell-muted transition-colors hover:border-shell-muted/40 hover:bg-shell-hover hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
            სისტემიდან გასვლა
          </button>
        </div>
      </div>
    </div>
  );
};

const Layout = () => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || 'ელექტრონული ჟურნალი';

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop persistent sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent user={user} onLogout={logout} />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#0D1613]/55"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw]">
            <SidebarContent
              user={user}
              onNavigate={() => setMobileOpen(false)}
              onLogout={logout}
            />
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Compact mobile top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md border border-line p-1.5 text-ink transition-colors hover:bg-surface-muted"
            aria-label="მენიუს გახსნა"
          >
            <Menu className="h-5 w-5" strokeWidth={1.6} />
          </button>
          <span className="truncate text-sm font-semibold text-ink">{pageTitle}</span>
          <span className="font-mono text-xs font-medium text-ink-muted">
            {ROLE_LABELS[user?.role]?.slice(0, 1)}
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div key={location.pathname} className="view-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;