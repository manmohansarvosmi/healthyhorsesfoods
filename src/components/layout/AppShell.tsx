import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  GitBranch,
  Users,
  Hospital,
  UserRoundCheck,
  UtensilsCrossed,
  ChefHat,
  Factory,
  Package,
  ShoppingCart,
  Receipt,
  CreditCard,
  Truck,
  BookOpen,
  Landmark,
  BarChart3,
  CheckSquare,
  Bell,
  Settings,
  Search,
  Calendar,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ModuleKey, UserRole } from '../../types';
import { canAccessModule, canSwitchAllBranches, ROLE_LABELS } from '../../utils/permissions';
import { cn } from '../../utils/cn';
import { ToastContainer } from '../ui/Toast';
import { Dropdown } from '../ui/Dropdown';
import { getInitials } from '../../utils/format';

interface NavEntry {
  key: ModuleKey;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Overview' | 'People & Clinical' | 'Kitchen & Supply' | 'Commercial' | 'Finance & Admin';
}

const NAV_ITEMS: NavEntry[] = [
  { key: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard, group: 'Overview' },
  { key: 'organization', label: 'Organization', path: '/organization', icon: Building2, group: 'Overview' },
  { key: 'branches', label: 'Branch Management', path: '/branches', icon: GitBranch, group: 'Overview' },

  { key: 'hrms', label: 'HRMS', path: '/hrms', icon: Users, group: 'People & Clinical' },
  { key: 'hospitals', label: 'Hospitals & Customers', path: '/hospitals', icon: Hospital, group: 'People & Clinical' },
  { key: 'patients', label: 'Patients', path: '/patients', icon: UserRoundCheck, group: 'People & Clinical' },
  { key: 'diets', label: 'Diet & Meals', path: '/diets', icon: UtensilsCrossed, group: 'People & Clinical' },

  { key: 'kitchen', label: 'Kitchen & Recipes', path: '/kitchen', icon: ChefHat, group: 'Kitchen & Supply' },
  { key: 'production', label: 'Production', path: '/production', icon: Factory, group: 'Kitchen & Supply' },
  { key: 'inventory', label: 'Inventory', path: '/inventory', icon: Package, group: 'Kitchen & Supply' },
  { key: 'purchase', label: 'Purchase', path: '/purchase', icon: ShoppingCart, group: 'Kitchen & Supply' },

  { key: 'billing', label: 'Hospital Billing', path: '/billing', icon: Receipt, group: 'Commercial' },
  { key: 'pos', label: 'Canteen POS', path: '/pos', icon: CreditCard, group: 'Commercial' },
  { key: 'delivery', label: 'Delivery', path: '/delivery', icon: Truck, group: 'Commercial' },

  { key: 'finance', label: 'Finance & Accounting', path: '/finance', icon: BookOpen, group: 'Finance & Admin' },
  { key: 'banking', label: 'Banking', path: '/banking', icon: Landmark, group: 'Finance & Admin' },
  { key: 'reports', label: 'Reports', path: '/reports', icon: BarChart3, group: 'Finance & Admin' },
  { key: 'tasks', label: 'Task Management', path: '/tasks', icon: CheckSquare, group: 'Finance & Admin' },
  { key: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, group: 'Finance & Admin' },
  { key: 'settings', label: 'Settings', path: '/settings', icon: Settings, group: 'Finance & Admin' },
];

const GROUPS: NavEntry['group'][] = [
  'Overview',
  'People & Clinical',
  'Kitchen & Supply',
  'Commercial',
  'Finance & Admin',
];

export const AppShell: React.FC = () => {
  const {
    state,
    user,
    selectedBranchId,
    setSelectedBranchId,
    globalSearch,
    setGlobalSearch,
    dateFilter,
    setDateFilter,
    switchRole,
    logout,
    markNotificationRead,
  } = useApp();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuQuery, setMenuQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = useMemo(
    () =>
      state.notifications.filter(
        (n) => !n.read && (selectedBranchId === 'ALL' || n.branchId === 'ALL' || n.branchId === selectedBranchId)
      ).length,
    [state.notifications, selectedBranchId]
  );

  const pendingMissedCount = useMemo(
    () =>
      state.missedPunchRequests.filter(
        (m) => m.status === 'Pending' && (selectedBranchId === 'ALL' || m.branchId === selectedBranchId)
      ).length,
    [state.missedPunchRequests, selectedBranchId]
  );

  const pendingPrCount = useMemo(
    () =>
      state.purchaseRequisitions.filter(
        (p) => p.status === 'Pending' && (selectedBranchId === 'ALL' || p.branchId === selectedBranchId)
      ).length,
    [state.purchaseRequisitions, selectedBranchId]
  );

  const allowedItems = useMemo(
    () => (user ? NAV_ITEMS.filter((it) => canAccessModule(user.role, it.key)) : []),
    [user]
  );

  const filteredNavItems = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return allowedItems;
    return allowedItems.filter(
      (it) => it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q)
    );
  }, [allowedItems, menuQuery]);

  const getBadgeCount = (key: ModuleKey): number => {
    if (key === 'notifications') return unreadCount;
    if (key === 'hrms') return pendingMissedCount;
    if (key === 'purchase') return pendingPrCount;
    return 0;
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const quickSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const out: { label: string; meta: string; path: string }[] = [];
    state.employees
      .filter((e) => e.name.toLowerCase().includes(q) || e.empCode.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((e) => out.push({ label: e.name, meta: `Employee · ${e.empCode}`, path: '/hrms' }));
    state.patients
      .filter((p) => p.name.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) => out.push({ label: p.name, meta: `Patient · ${p.mrn}`, path: '/patients' }));
    state.items
      .filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((i) => out.push({ label: i.name, meta: `Inventory · ${i.sku}`, path: '/inventory' }));
    state.hospitals
      .filter((h) => h.name.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((h) => out.push({ label: h.name, meta: `Hospital · ${h.code}`, path: '/hospitals' }));
    state.invoices
      .filter((i) => i.invoiceNo.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((i) => out.push({ label: i.invoiceNo, meta: `Invoice · ${i.periodLabel}`, path: '/billing' }));
    return out;
  }, [globalSearch, state]);

  if (!user) return null;

  const canAll = canSwitchAllBranches(user.role);

  const renderSidebar = (isMobile = false) => {
    const compact = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-white text-navy-900 border-r border-[#e7e2e8] shadow-[1px_0_16px_rgba(24,24,31,0.03)]">
        {/* Top Brand Header */}
        <div
          className={cn(
            'flex h-15 items-center border-b border-[#efe9f0] shrink-0',
            compact ? 'justify-center px-2' : 'justify-between px-3.5'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                'flex items-center justify-center shrink-0 overflow-hidden',
                compact ? 'h-9 w-11' : 'h-9 w-14'
              )}
            >
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-31_at_10.06.21_PM_e6a2b0a5.jpeg"
                alt="Healthy Horse logo"
                className="h-full w-full object-contain mix-blend-multiply"
              />
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-navy-900 tracking-tight truncate whitespace-nowrap leading-tight">
                  Healthy Horse
                </p>
                <p className="text-[0.65625rem] font-semibold text-teal-600 truncate whitespace-nowrap leading-tight">
                  Hospital Food ERP
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              type="button"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !compact && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-700 transition-colors"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Expand button when collapsed */}
        {compact && (
          <div className="flex justify-center pt-2.5 pb-1 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Quick Menu Search */}
        {!compact && (
          <div className="px-3 pt-2.5 pb-1 shrink-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="Find module..."
                className="w-full rounded-lg border border-[#e9e3ea] bg-[#faf8fa] pl-8 pr-7 py-1.5 text-xs text-navy-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
              {menuQuery && (
                <button
                  type="button"
                  onClick={() => setMenuQuery('')}
                  aria-label="Clear menu filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scrollable Navigation Groups */}
        <nav className={cn('flex-1 overflow-y-auto py-2.5 space-y-3 no-scrollbar', compact ? 'px-2' : 'px-3')}>
          {GROUPS.map((group) => {
            const items = filteredNavItems.filter((i) => i.group === group);
            if (items.length === 0) return null;
            const isGroupCollapsed = !compact && !menuQuery && Boolean(collapsedGroups[group]);

            return (
              <div key={group}>
                {!compact ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    className="flex w-full items-center justify-between px-2 mb-1 text-[0.625rem] font-bold uppercase tracking-[0.07em] text-slate-400 hover:text-navy-900 transition-colors"
                  >
                    <span>{group}</span>
                    <ChevronDown
                      className={cn(
                        'h-3 w-3 transition-transform duration-150',
                        isGroupCollapsed && '-rotate-90'
                      )}
                    />
                  </button>
                ) : (
                  <div className="mx-2 mb-2 border-t border-slate-100 first:hidden" />
                )}

                {!isGroupCollapsed && (
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const badge = getBadgeCount(item.key);
                      return (
                        <NavLink
                          key={item.key}
                          to={item.path}
                          end={item.path === '/'}
                          title={compact ? item.label : undefined}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              'group relative flex items-center rounded-xl transition-all duration-150 whitespace-nowrap',
                              compact ? 'justify-center p-2' : 'gap-2.5 px-2 py-1.5 text-xs',
                              isActive
                                ? 'bg-gradient-to-r from-teal-50 to-teal-50/40 text-teal-800 font-semibold ring-1 ring-teal-200/80 shadow-[0_1px_3px_rgba(181,11,118,0.08)]'
                                : 'font-medium text-slate-600 hover:bg-[#faf6f9] hover:text-navy-900'
                            )
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && !compact && (
                                <span
                                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-teal-600"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={cn(
                                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all',
                                  isActive
                                    ? 'bg-white text-teal-600 shadow-2xs ring-1 ring-teal-200/80'
                                    : 'text-slate-400 group-hover:bg-white group-hover:text-teal-600 group-hover:shadow-2xs'
                                )}
                              >
                                <Icon className="h-[0.9375rem] w-[0.9375rem]" />
                              </span>

                              {!compact && (
                                <>
                                  <span className="truncate flex-1">{item.label}</span>
                                  {badge > 0 ? (
                                    <span
                                      className={cn(
                                        'inline-flex min-w-[1.125rem] items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[0.625rem] font-bold tabular-nums leading-none',
                                        item.key === 'notifications'
                                          ? 'bg-teal-600 text-white'
                                          : 'bg-teal-100 text-teal-800'
                                      )}
                                    >
                                      {badge}
                                    </span>
                                  ) : (
                                    isActive && <ChevronRight className="h-3.5 w-3.5 text-teal-500 shrink-0" />
                                  )}
                                </>
                              )}

                              {compact && badge > 0 && (
                                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-teal-600 ring-2 ring-white" />
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {filteredNavItems.length === 0 && !compact && (
            <p className="px-3 py-6 text-center text-xs text-slate-400">
              No modules match &ldquo;{menuQuery}&rdquo;
            </p>
          )}
        </nav>

        {/* Upgraded User Profile Card Footer */}
        <div className={cn('border-t border-[#efe9f0] p-2.5 shrink-0 bg-white', compact && 'flex justify-center')}>
          {compact ? (
            <button
              type="button"
              onClick={logout}
              title={`Sign out (${user.name})`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 border border-teal-200 font-display text-[0.6875rem] font-bold text-teal-700 hover:bg-teal-100 transition-colors"
            >
              {getInitials(user.name)}
            </button>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#ece6ed] bg-[#faf8fa] px-2.5 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 border border-teal-200 font-display text-[0.6875rem] font-bold text-teal-700">
                {getInitials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-navy-900 truncate leading-tight">{user.name}</p>
                <p className="text-[0.65625rem] text-slate-500 truncate leading-tight mt-0.5">{ROLE_LABELS[user.role]}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#f7f4f7] text-navy-900">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-[width] duration-200 ease-out',
          sidebarCollapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'
        )}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-navy-950/50 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-64 max-w-[82vw]">{renderSidebar(true)}</aside>
        </div>
      )}

      {/* Main content area */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-[padding] duration-200 ease-out',
          sidebarCollapsed ? 'lg:pl-[4.5rem]' : 'lg:pl-64'
        )}
      >
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 backdrop-blur px-4 lg:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Branch Selector */}
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="global-branch" className="hidden sm:inline text-xs font-medium text-slate-500">
                Branch
              </label>
              <Dropdown
                id="global-branch"
                value={selectedBranchId}
                onChange={(val) => setSelectedBranchId(val)}
                disabled={!canAll}
                className="w-[11.5625rem] sm:w-[14.6875rem]"
                menuClassName="w-[18.125rem]"
                ariaLabel="Select branch"
                options={[
                  ...(canAll
                    ? [{ value: 'ALL', label: 'All Branches', sublabel: 'Consolidated Head Office', badge: 'ALL' }]
                    : []),
                  ...state.branches.map((b) => ({
                    value: b.id,
                    label: b.name,
                    sublabel: b.city,
                    badge: b.code,
                  })),
                ]}
              />
            </div>

            {/* Global Search */}
            <div className="relative hidden md:block flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search employees, patients, items, invoices..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              {quickSearchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 rounded-lg border border-slate-200 bg-white shadow-lg py-1 z-50">
                  {quickSearchResults.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setGlobalSearch('');
                        navigate(res.path);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span className="font-medium text-navy-900 truncate">{res.label}</span>
                      <span className="ml-2 text-slate-500 whitespace-nowrap shrink-0">{res.meta}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Date filter */}
            <div className="hidden lg:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-[7.25rem] bg-transparent text-xs font-medium text-slate-700 focus:outline-none tabular-nums"
                aria-label="Global date filter"
              />
            </div>

            {/* Notification center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                aria-label="Notification center"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 font-mono text-[0.625rem] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-lg border border-slate-200 bg-white shadow-lg z-50">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                    <span className="text-xs font-semibold text-navy-900">Notifications</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {state.notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          if (n.linkTo) navigate(n.linkTo);
                        }}
                        className={cn(
                          'block w-full px-4 py-2.5 text-left hover:bg-slate-50',
                          !n.read && 'bg-teal-50/40'
                        )}
                      >
                        <p className="text-xs font-medium text-slate-900">{n.title}</p>
                        <p className="mt-0.5 text-[0.6875rem] text-slate-500 line-clamp-2">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-[0.625rem] font-bold text-white shrink-0">
                  {getInitials(user.name)}
                </div>
                <div className="hidden sm:block min-w-0">
                  <p className="text-xs font-medium text-navy-900 truncate max-w-[6.875rem] leading-tight">
                    {user.name}
                  </p>
                  <p className="text-[0.625rem] text-slate-500 truncate max-w-[6.875rem] leading-tight">
                    {ROLE_LABELS[user.role]}
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-lg border border-slate-200 bg-white shadow-lg z-50 py-1.5">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-navy-900 truncate">{user.name}</p>
                    <p className="text-[0.6875rem] text-slate-500 truncate">{user.email}</p>
                  </div>
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <label htmlFor="role-switch" className="block text-[0.6875rem] font-medium text-slate-500 mb-1">
                      Preview Active Role
                    </label>
                    <Dropdown
                      id="role-switch"
                      value={user.role}
                      align="right"
                      className="w-full"
                      menuClassName="w-[13.75rem]"
                      onChange={(val) => {
                        switchRole(val as UserRole);
                        setProfileOpen(false);
                        navigate('/');
                      }}
                      options={Object.values(UserRole).map((r) => ({
                        value: r,
                        label: ROLE_LABELS[r],
                      }))}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-3 lg:px-5 lg:py-3.5 min-w-0 overflow-x-hidden">
          <div className="w-full">
            <Outlet />
          </div>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};
