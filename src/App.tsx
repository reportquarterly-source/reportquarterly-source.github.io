import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Table2,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { I18nProvider, useI18n } from './context/I18nContext.tsx';
import { ToastProvider, useToast } from './context/ToastContext.tsx';
import { LoginPage } from './components/LoginPage.tsx';
import { NvcLogo } from './components/NvcLogo.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { DataTablesView } from './components/DataTablesView.tsx';
import { OfficeDashboardView } from './components/OfficeDashboardView.tsx';
import { ReportingWizard } from './components/ReportingWizard.tsx';
import { SubmissionDetailView } from './components/SubmissionDetailView.tsx';
import { AdminConsoleView } from './components/AdminConsoleView.tsx';
import { NotificationsView } from './components/NotificationsView.tsx';
import { Modal } from './components/ui/Modal.tsx';
import { AuthUser, NotificationItem } from './types/index.ts';
import { getCurrentBsDate } from './utils/nepaliDate.ts';

type ViewMode =
  | { type: 'dashboard' }
  | { type: 'office_home' }
  | { type: 'tables' }
  | { type: 'admin' }
  | { type: 'notifications' }
  | { type: 'wizard'; submissionId: number }
  | { type: 'detail'; submissionId: number };

function defaultViewForUser(user: AuthUser | null): ViewMode {
  return user?.role === 'office_user' ? { type: 'office_home' } : { type: 'dashboard' };
}

function viewToHash(view: ViewMode): string {
  switch (view.type) {
    case 'dashboard':
      return '#/dashboard';
    case 'office_home':
      return '#/office';
    case 'tables':
      return '#/tables';
    case 'admin':
      return '#/admin';
    case 'notifications':
      return '#/notifications';
    case 'wizard':
      return `#/wizard/${view.submissionId}`;
    case 'detail':
      return `#/submissions/${view.submissionId}`;
  }
}

function parseHashToView(hash: string, user: AuthUser | null): ViewMode {
  const clean = hash.replace(/^#\/?/, '').trim();
  const isOfficeUser = user?.role === 'office_user';
  const isAdmin = user?.role === 'super_admin' || user?.role === 'nvc_admin';

  if (clean.startsWith('wizard/')) {
    const id = Number(clean.slice('wizard/'.length));
    if (Number.isInteger(id) && id > 0) return { type: 'wizard', submissionId: id };
  }
  if (clean.startsWith('submissions/')) {
    const id = Number(clean.slice('submissions/'.length));
    if (Number.isInteger(id) && id > 0) return { type: 'detail', submissionId: id };
  }
  if (clean === 'notifications') return { type: 'notifications' };
  if (clean === 'admin' && isAdmin) return { type: 'admin' };
  if (clean === 'tables' && !isOfficeUser) return { type: 'tables' };
  if (clean === 'office' && isOfficeUser) return { type: 'office_home' };
  if (clean === 'dashboard' && !isOfficeUser) return { type: 'dashboard' };

  return defaultViewForUser(user);
}

function MainShell() {
  const { user, logout, apiFetch } = useAuth();
  const { lang, t } = useI18n();
  const toast = useToast();

  const isOfficeUser = user?.role === 'office_user';
  const [view, setView] = useState<ViewMode>(() =>
    typeof window !== 'undefined' ? parseHashToView(window.location.hash, user) : defaultViewForUser(user)
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications]);

  const todayBsLabel = useMemo(() => {
    const bs = getCurrentBsDate(lang === 'ne');
    return lang === 'ne' ? `वि.सं. ${bs}` : `BS ${bs}`;
  }, [lang]);

  const navigate = useCallback((next: ViewMode) => {
    setView(next);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    const nextHash = viewToHash(next);
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  useEffect(() => {
    if (!user || user.must_change_password) return;
    const initial = parseHashToView(window.location.hash, user);
    setView(initial);
    const expectedHash = viewToHash(initial);
    if (window.location.hash !== expectedHash) {
      window.history.replaceState(null, '', expectedHash);
    }
  }, [user?.id, user?.must_change_password]);

  useEffect(() => {
    const onHashChange = () => {
      if (!user || user.must_change_password) return;
      setView(parseHashToView(window.location.hash, user));
      setMobileMenuOpen(false);
      setNotifOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [user]);

  const refreshNotifications = useCallback(() => {
    if (!user || user.must_change_password) return;
    apiFetch<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((d) => setNotifications(d.notifications))
      .catch(() => {});
  }, [user, apiFetch]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications, view.type]);

  useEffect(() => {
    if (!mobileMenuOpen && !notifOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setNotifOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [mobileMenuOpen, notifOpen]);

  if (!user || user.must_change_password) return <LoginPage />;

  const navItems: Array<{
    id: ViewMode['type'];
    np: string;
    en: string;
    Icon: React.FC<{ className?: string }>;
    visible: boolean;
  }> = [
    {
      id: 'office_home',
      np: 'मेरो कार्यालय ड्यासबोर्ड',
      en: 'My Office Dashboard',
      Icon: Building2,
      visible: isOfficeUser,
    },
    {
      id: 'dashboard',
      np: 'राष्ट्रिय अनुगमन ड्यासबोर्ड',
      en: 'NVC Monitoring Dashboard',
      Icon: LayoutDashboard,
      visible: !isOfficeUser,
    },
    {
      id: 'tables',
      np: '१२ प्रतिवेदन तालिका र निर्यात',
      en: '12 Data Tables & Export',
      Icon: Table2,
      visible: !isOfficeUser,
    },
    {
      id: 'admin',
      np: 'प्रशासन र मास्टर डाटा',
      en: 'Admin & Master Data',
      Icon: Settings,
      visible: user.role === 'super_admin' || user.role === 'nvc_admin',
    },
    {
      id: 'notifications',
      np: 'सूचना तथा पासवर्ड',
      en: 'Notifications & Account',
      Icon: Bell,
      visible: true,
    },
  ];

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.is_read) {
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      apiFetch(`/api/notifications/${item.id}/read`, { method: 'POST' }).catch(() => {});
    }
    setNotifOpen(false);
    if (item.link_submission_id) {
      navigate({ type: 'detail', submissionId: item.link_submission_id });
    } else {
      navigate({ type: 'notifications' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success(t('सबै सूचना पढिएको चिन्ह लगाइयो।', 'All notifications marked as read.'));
    } catch {
      toast.error(t('सूचना अद्यावधिक गर्न सकिएन।', 'Could not update notifications.'));
    }
  };

  const homeView: ViewMode = isOfficeUser ? { type: 'office_home' } : { type: 'dashboard' };
  const breadcrumbLabel = (() => {
    switch (view.type) {
      case 'office_home':
        return t('मेरो कार्यालय ड्यासबोर्ड', 'My Office Dashboard');
      case 'dashboard':
        return t('राष्ट्रिय अनुगमन ड्यासबोर्ड', 'NVC Monitoring Dashboard');
      case 'tables':
        return t('१२ प्रतिवेदन तालिका र निर्यात', '12 Data Tables & Export');
      case 'admin':
        return t('प्रशासन र मास्टर डाटा', 'Admin & Master Data');
      case 'notifications':
        return t('सूचना तथा खाता सुरक्षा', 'Notifications & Account');
      case 'wizard':
        return t('त्रैमासिक प्रतिवेदन फारम', 'Quarterly Reporting Form');
      case 'detail':
        return t('प्रतिवेदन विवरण तथा समीक्षा', 'Submission Details & Review');
    }
  })();

  const handleLogout = () => {
    if (window.confirm(t('के तपाईं लगआउट गर्न चाहनुहुन्छ?', 'Are you sure you want to log out?'))) {
      logout();
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col lg:flex-row">
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-slate-900/55 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 bg-[#0F294D] text-white flex flex-col shrink-0 transition-all duration-200 border-t-1 border-[#B91C1C] ${
          sidebarCollapsed ? 'lg:w-[63px] w-[224px]' : 'w-[224px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <NvcLogo size={36} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-[11px] text-slate-300 truncate">{t('नेपाल सरकार', 'Govt. of Nepal')}</p>
                <h1 className="text-sm font-bold text-white truncate">
                  {t('राष्ट्रिय सतर्कता केन्द्र', 'National Vigilance Center')}
                </h1>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-300 hover:text-white"
            aria-label={t('मेनु बन्द गर्नुहोस्', 'Close menu')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="px-4 py-3 border-b border-white/10 bg-white/5">
            <p className="text-xs font-bold text-white truncate">
              {lang === 'ne' ? user.full_name_np : user.full_name_en}
            </p>
            <p className="text-[11px] text-slate-300 truncate">
              {lang === 'ne' ? user.role_name_np : user.role_name_en}
            </p>
            {user.offices[0] && (
              <p className="text-[11px] text-amber-200 truncate mt-0.5">{user.offices[0].office_name_np}</p>
            )}
          </div>
        )}

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const active = view.type === item.id;
              const Icon = item.Icon;
              const label = lang === 'ne' ? item.np : item.en;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={sidebarCollapsed ? label : undefined}
                  onClick={() => navigate({ type: item.id } as ViewMode)}
                  className={`w-full flex items-center ${
                    sidebarCollapsed ? 'lg:justify-center' : 'justify-between'
                  } gap-2.5 px-3 py-2.5 rounded-md text-xs font-semibold transition-colors text-left relative ${
                    active ? 'bg-white text-[#0F294D]' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{label}</span>}
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#B91C1C] text-white tabular-nums ${
                        sidebarCollapsed ? 'lg:absolute lg:top-1 lg:right-1' : ''
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}

          {view.type === 'wizard' && (
            <div
              title={sidebarCollapsed ? t('त्रैमासिक प्रतिवेदन फारम सक्रिय', 'Reporting Form Active') : undefined}
              className={`mt-4 px-3 py-2 rounded bg-white/10 text-[11px] text-slate-200 flex items-center ${
                sidebarCollapsed ? 'lg:justify-center' : ''
              } gap-2`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate">{t('त्रैमासिक प्रतिवेदन फारम सक्रिय', 'Reporting Form Active')}</span>
              )}
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border border-white/20 hover:bg-red-700/80 rounded-md text-white"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t('लगआउट गर्नुहोस्', 'Sign Out')}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-slate-200 border-t-1 border-t-[#B91C1C] px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label={t('मेनु खोल्नुहोस्', 'Open menu')}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#0F294D]"
              title={sidebarCollapsed ? t('साइडबार खोल्नुहोस्', 'Expand sidebar') : t('साइडबार सानो पार्नुहोस्', 'Collapse sidebar')}
              aria-label={sidebarCollapsed ? t('साइडबार खोल्नुहोस्', 'Expand sidebar') : t('साइडबार सानो पार्नुहोस्', 'Collapse sidebar')}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F294D] truncate">
                {t(
                  'सरकारी कार्यालयमा प्रयोग हुने निवेदनको ढाँचा तथा सोको कार्यान्वयन मार्गदर्शन, २०८३',
                  'Application Format & Implementation Directive Monitoring System, 2083'
                )}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                <button
                  type="button"
                  onClick={() => navigate(homeView)}
                  className="inline-flex items-center gap-1 hover:text-[#0F294D] font-medium"
                >
                  <Home className="w-3 h-3" />
                  <span>{t('गृहपृष्ठ', 'Home')}</span>
                </button>
                <ChevronRight className="w-3 h-3 text-slate-400" />
                <span className="font-semibold text-slate-700 truncate">{breadcrumbLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {todayBsLabel && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded bg-slate-100 text-[11px] font-semibold text-[#0F294D] tabular-nums">
                {todayBsLabel}
              </span>
            )}

            {/* Notification Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700"
                aria-label={t('सूचनाहरू', 'Notifications')}
                aria-expanded={notifOpen}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1 min-w-[16px] text-center text-[10px] font-bold bg-[#B91C1C] text-white rounded">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#0F294D] text-white flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {t('ताजा सूचनाहरू', 'Recent Notifications')} ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-200 hover:text-white"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        {t('सबै पढिएको', 'Mark all read')}
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs text-slate-500">
                        {t('कुनै सूचना छैन।', 'No notifications.')}
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                            n.is_read ? 'opacity-70' : 'bg-blue-50/40'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              n.is_read ? 'bg-slate-300' : 'bg-[#B91C1C]'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#0F294D] truncate">
                              {lang === 'ne' ? n.title_np : n.title_en}
                            </p>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                              {lang === 'ne' ? n.message_np : n.message_en}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-right">
                    <button
                      type="button"
                      onClick={() => navigate({ type: 'notifications' })}
                      className="text-xs font-semibold text-[#0F294D] hover:underline"
                    >
                      {t('सबै सूचना र खाता सेटिङ हेर्नुहोस् →', 'View all notifications & account →')}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLogoutConfirmationOpen(true)}
              className="p-2 rounded-md border border-slate-200 hover:bg-red-50 hover:text-red-700 text-slate-700"
              aria-label={t('बाहिर निस्कनुहोस्', 'Sign out')}
              title={t('बाहिर निस्कनुहोस्', 'Sign out')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {view.type === 'dashboard' && (
            <DashboardView onOpenSubmission={(id) => navigate({ type: 'detail', submissionId: id })} />
          )}
          {view.type === 'office_home' && (
            <OfficeDashboardView
              onOpenWizard={(id) => navigate({ type: 'wizard', submissionId: id })}
              onViewDetail={(id) => navigate({ type: 'detail', submissionId: id })}
            />
          )}
          {view.type === 'tables' && (
            <DataTablesView onOpenSubmission={(id) => navigate({ type: 'detail', submissionId: id })} />
          )}
          {view.type === 'admin' && <AdminConsoleView />}
          {view.type === 'notifications' && (
            <NotificationsView
              onOpenSubmission={(id) => navigate({ type: 'detail', submissionId: id })}
              onNotificationsChanged={refreshNotifications}
            />
          )}
          {view.type === 'wizard' && (
            <ReportingWizard
              submissionId={view.submissionId}
              onBack={() => navigate(homeView)}
              onSubmitted={(sub) => navigate({ type: 'detail', submissionId: sub.id })}
            />
          )}
          {view.type === 'detail' && (
            <SubmissionDetailView
              submissionId={view.submissionId}
              onBack={() => navigate(homeView)}
              onEditForm={(id) => navigate({ type: 'wizard', submissionId: id })}
            />
          )}
        </main>

        <footer className="no-print bg-white border-t border-slate-200 px-4 sm:px-6 py-3 text-[11px] text-slate-500">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-slate-600">
              {t(
                'नेपाल सरकार · राष्ट्रिय सतर्कता केन्द्र, सिंहदरबार, काठमाडौँ',
                'Government of Nepal · National Vigilance Center, Singha Durbar, Kathmandu'
              )}
            </p>
            <p>
              {t(
                'एकीकृत त्रैमासिक प्रगति अनुगमन प्रणाली · मार्गदर्शन २०८३',
                'Unified Quarterly Monitoring Portal · Directive 2083 BS'
              )}
            </p>
          </div>
        </footer>
        <Modal
          open={logoutConfirmationOpen}
          onClose={() => setLogoutConfirmationOpen(false)}
          title={t('के तपाईं लगआउट गर्न चाहनुहुन्छ?', 'Are you sure you want to log out?')}
          maxWidthClass="max-w-sm"
        >
          <div className="flex justify-end gap-2 p-4">
            <button
              type="button"
              onClick={() => setLogoutConfirmationOpen(false)}
              className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50"
            >
              {t('होइन', 'No')}
            </button>
            <button
              type="button"
              onClick={() => {
                setLogoutConfirmationOpen(false);
                logout();
              }}
              className="px-4 py-2 text-sm font-semibold rounded-md bg-red-700 text-white hover:bg-red-800"
            >
              {t('हो', 'Yes')}
            </button>
          </div>
        </Modal>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <MainShell />
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
