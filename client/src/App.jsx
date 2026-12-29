import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ToastContainer from './components/common/ToastContainer.jsx';
import AuthCard from './components/auth/AuthCard.jsx';
import SellerDashboardView from './components/dashboard/SellerDashboardView.jsx';
import ProfitCalculatorView from './components/estimates/ProfitCalculatorView.jsx';
import ProductDiscoveryView from './components/discovery/ProductDiscoveryView.jsx';
import SavedProductsView from './components/discovery/SavedProductsView.jsx';
import ProductDetailsModal from './components/discovery/ProductDetailsModal.jsx';
import NotificationDrawer from './components/notifications/NotificationDrawer.jsx';
import PricingPlansModal from './components/payments/PricingPlansModal.jsx';
import AdminPortalView from './components/admin/AdminPortalView.jsx';
import { fetchHealth, fetchDbHealth } from './services/api.js';
import {
  BrandLogoMark,
  LayoutDashboardIcon,
  CompassIcon,
  BookmarkIcon,
  CalculatorIcon,
  ShieldIcon,
  UserIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
  RefreshIcon,
  CrownIcon,
  ActivityIcon,
  AlertTriangleIcon
} from './components/common/Icons.jsx';

const PAGE_META = {
  dashboard: {
    title: 'Overview Dashboard',
    subtitle: 'Product analytics, supplier economics, and seller activity'
  },
  discovery: {
    title: 'Product Discovery',
    subtitle: 'Search, filter, and compare high-opportunity e-commerce products'
  },
  saved: {
    title: 'Saved Products',
    subtitle: 'Your isolated portfolio of bookmarked winning candidates'
  },
  calculator: {
    title: 'Profit Calculator',
    subtitle: 'Simulate pricing, landed costs, ad spend, and net margins'
  },
  admin: {
    title: 'Admin Workstation',
    subtitle: 'Platform governance, account controls, jobs, and financial telemetry'
  },
  auth: {
    title: 'Account Access',
    subtitle: 'Sign in or register to unlock isolated seller research tools'
  }
};

const VALID_TABS = new Set(['dashboard', 'discovery', 'saved', 'calculator', 'admin', 'auth']);
const ACTIVE_TAB_STORAGE_KEY = 'droptrend_active_tab';

function parseTabFromHash() {
  if (typeof window === 'undefined') return null;
  const rawHash = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  return VALID_TABS.has(rawHash) ? rawHash : null;
}

function getInitialTab() {
  const hashTab = parseTabFromHash();
  if (hashTab) return hashTab;

  try {
    const savedTab = window.localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
    if (savedTab && VALID_TABS.has(savedTab)) {
      return savedTab;
    }
  } catch {
    // Ignore storage access errors (e.g. restricted browser contexts)
  }

  return 'dashboard';
}

function DashboardContent() {
  const { user, token, logout, loading } = useAuth();
  const isAdmin = user && Array.isArray(user.roles) && user.roles.includes('admin');
  const [activeTab, setActiveTab] = useState(() => getInitialTab()); // 'dashboard' | 'discovery' | 'saved' | 'calculator' | 'admin' | 'auth'
  const [calculatorPreset, setCalculatorPreset] = useState(null);
  const [inspectingProductId, setInspectingProductId] = useState(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [apiStatus, setApiStatus] = useState({ loading: true, data: null, error: null });
  const [dbStatus, setDbStatus] = useState({ loading: true, data: null, error: null });

  const checkConnectivity = async () => {
    setApiStatus((prev) => ({ ...prev, loading: true, error: null }));
    setDbStatus((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const apiData = await fetchHealth();
      setApiStatus({ loading: false, data: apiData, error: null });
    } catch (err) {
      setApiStatus({ loading: false, data: null, error: err.message });
    }

    try {
      const dbData = await fetchDbHealth();
      setDbStatus({ loading: false, data: dbData, error: null });
    } catch (err) {
      setDbStatus({ loading: false, data: null, error: err.message });
    }
  };

  useEffect(() => {
    checkConnectivity();
  }, []);

  // Sync URL hash and respond to browser Back/Forward navigation
  useEffect(() => {
    const initialHashTab = parseTabFromHash();
    if (!initialHashTab && activeTab !== 'dashboard') {
      window.history.replaceState(null, '', `#/${activeTab}`);
    }

    const handleHashChange = () => {
      const nextTab = parseTabFromHash() || 'dashboard';
      setActiveTab(nextTab);
      try {
        if (nextTab !== 'auth') {
          window.localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, nextTab);
        }
      } catch {
        // Ignore storage errors
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (tab) => {
    const nextTab = VALID_TABS.has(tab) ? tab : 'dashboard';
    setActiveTab(nextTab);
    setMobileMenuOpen(false);

    try {
      if (nextTab !== 'auth') {
        window.localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, nextTab);
      }
    } catch {
      // Ignore storage errors
    }

    const targetHash = `#/${nextTab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      window.localStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    await logout();
    navigateTo('dashboard');
  };

  // Handler to bridge Product Discovery / Supplier Comparison / Dashboard to the Profitability Calculator
  const handleOpenCalculatorWithProduct = (productOrOffer) => {
    setCalculatorPreset({
      id: productOrOffer.id || null,
      title: productOrOffer.title || `Product #${productOrOffer.id || 'Custom'}`,
      selling_price: productOrOffer.base_price || productOrOffer.selling_price || '49.99',
      product_cost: productOrOffer.min_acquisition_cost || productOrOffer.unit_price || '15.00',
      shipping_cost: productOrOffer.shipping_cost !== undefined ? productOrOffer.shipping_cost : '3.50',
      currency: productOrOffer.currency || 'USD'
    });
    navigateTo('calculator');
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
    { id: 'discovery', label: 'Product Discovery', icon: CompassIcon },
    { id: 'saved', label: 'Saved Products', icon: BookmarkIcon },
    { id: 'calculator', label: 'Profit Calculator', icon: CalculatorIcon, hasDot: Boolean(calculatorPreset) }
  ];

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'DT';

  const currentMeta = PAGE_META[activeTab] || PAGE_META.dashboard;
  const isApiOnline = Boolean(apiStatus.data);
  const isDbOnline = Boolean(dbStatus.data?.database?.connected);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Identity */}
      <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="flex items-center gap-3 text-left min-w-0"
        >
          <BrandLogoMark className="w-9 h-9" />
          <div className="min-w-0">
            <div className="font-display font-bold text-[15px] text-[#172033] leading-tight truncate">
              DropTrend AI
            </div>
            <div className="text-[11px] font-medium text-[#64748B] truncate">
              Product Analytics
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition"
        >
          <XIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav aria-label="Primary Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div className="space-y-1">
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EAF2FF] text-[#2563EB] font-semibold'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172033]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#2563EB]' : 'text-[#64748B]'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.hasDot && (
                  <span
                    className="w-2 h-2 rounded-full bg-[#2563EB] shrink-0"
                    title="Product preset loaded"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Admin Section (Only visible to verified Admins) */}
        {isAdmin && (
          <div className="space-y-1 pt-4 border-t border-[#E2E8F0]">
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Governance
            </div>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              aria-current={activeTab === 'admin' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeTab === 'admin'
                  ? 'bg-[#EAF2FF] text-[#2563EB] font-semibold'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172033]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <ShieldIcon className={`w-[18px] h-[18px] shrink-0 ${activeTab === 'admin' ? 'text-[#2563EB]' : 'text-[#64748B]'}`} />
                <span className="truncate">Admin Portal</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE] shrink-0">
                Admin
              </span>
            </button>
          </div>
        )}

        {/* System Health Compact Card */}
        <div className="pt-4 border-t border-[#E2E8F0]">
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center justify-between">
            <span>System Status</span>
            <button
              type="button"
              onClick={checkConnectivity}
              aria-label="Refresh system status"
              title="Run connectivity diagnostics"
              className="text-[#64748B] hover:text-[#2563EB] transition p-0.5 rounded"
            >
              <RefreshIcon className={`w-3.5 h-3.5 ${apiStatus.loading || dbStatus.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="mx-1 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B] flex items-center gap-1.5">
                <ActivityIcon className="w-3.5 h-3.5" />
                API Service
              </span>
              {apiStatus.loading ? (
                <span className="text-[11px] font-medium text-[#D97706]">Checking</span>
              ) : isApiOnline ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F9F79]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0F9F79]" />
                  Online
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                  Offline
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">MariaDB</span>
              {dbStatus.loading ? (
                <span className="text-[11px] font-medium text-[#D97706]">Checking</span>
              ) : isDbOnline ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F9F79]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0F9F79]" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                  Disconnected
                </span>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Bottom User Profile Section */}
      <div className="p-3 border-t border-[#E2E8F0] bg-white shrink-0">
        {user ? (
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#EAF2FF] text-[#2563EB] font-display font-bold text-xs flex items-center justify-center border border-[#BFDBFE] shrink-0">
                {userInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#172033] truncate leading-tight">
                  {user.name}
                </div>
                <div className="text-[11px] font-medium text-[#64748B] capitalize truncate">
                  {user.roles?.join(', ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#DC2626] bg-white hover:bg-[#FEF2F2] border border-[#E2E8F0] hover:border-[#FECACA] transition"
            >
              <LogOutIcon className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigateTo('auth')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition shadow-sm"
          >
            <UserIcon className="w-4 h-4" />
            <span>Sign In / Register</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#172033] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-[#E2E8F0] bg-white z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-900/35 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white border-r border-[#E2E8F0] shadow-xl transform transition-transform duration-200 ease-out lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile Navigation Drawer"
      >
        {SidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header Bar */}
        <header className="h-16 sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#475569] hover:text-[#172033] hover:bg-[#F1F5F9] transition shrink-0"
            >
              <MenuIcon className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#172033] leading-tight truncate">
                {currentMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-[#64748B] truncate">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={checkConnectivity}
              aria-label="Run Diagnostics"
              title="Verify API & Database Health"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-white hover:bg-[#F1F5F9] text-[#475569] hover:text-[#172033] border border-[#E2E8F0] transition"
            >
              <RefreshIcon className={`w-3.5 h-3.5 ${apiStatus.loading || dbStatus.loading ? 'animate-spin' : ''}`} />
              <span>Diagnostics</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPricingModalOpen(true)}
              aria-label="Upgrade Subscription Plan"
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-sm transition"
            >
              <CrownIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upgrade Plan</span>
              <span className="sm:hidden">Upgrade</span>
            </button>

            {user && (
              <div className="flex items-center gap-2 pl-2 border-l border-[#E2E8F0]">
                <NotificationDrawer token={token} />
              </div>
            )}

            {!user && (
              <button
                type="button"
                onClick={() => navigateTo('auth')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#EAF2FF] hover:bg-[#DBEAFE] text-[#2563EB] border border-[#BFDBFE] transition hidden sm:inline-flex items-center gap-1.5"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 min-w-0">
          {/* Connectivity Warning Banner (only shown if offline after check) */}
          {!apiStatus.loading && !isApiOnline && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                <span>
                  Backend API appears offline. Start the Express server on port 5000 and retry diagnostics.
                </span>
              </div>
              <button
                type="button"
                onClick={checkConnectivity}
                className="px-3 py-1 rounded-lg bg-white border border-[#FECACA] text-xs font-semibold hover:bg-[#FEE2E2] transition"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-medium text-[#64748B]">Verifying authenticated session...</p>
            </div>
          ) : (
            <div className="min-w-0">
              {/* Tab 1: Dashboard */}
              {activeTab === 'dashboard' && (
                <SellerDashboardView
                  onNavigate={navigateTo}
                  onOpenProductDetails={(id) => setInspectingProductId(id)}
                  onOpenCalculatorWithProduct={handleOpenCalculatorWithProduct}
                />
              )}

              {/* Tab 2: Product Discovery Catalog */}
              {activeTab === 'discovery' && (
                <ProductDiscoveryView
                  onOpenCalculatorWithProduct={handleOpenCalculatorWithProduct}
                />
              )}

              {/* Tab 3: Saved Products */}
              {activeTab === 'saved' && (
                user ? (
                  <SavedProductsView
                    onSelectProduct={(p) => setInspectingProductId(p.id)}
                    onOpenCalculator={handleOpenCalculatorWithProduct}
                  />
                ) : (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center space-y-4 max-w-md mx-auto my-8 shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-[#EAF2FF] border border-[#BFDBFE] text-[#2563EB] mx-auto flex items-center justify-center">
                      <BookmarkIcon className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-[#172033]">
                        Sign In to View Saved Products
                      </h3>
                      <p className="text-sm text-[#64748B] leading-relaxed">
                        Product bookmarks and research portfolios are strictly isolated to authenticated user accounts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('auth')}
                      className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-sm font-semibold transition shadow-sm"
                    >
                      Go to Sign In / Register
                    </button>
                  </div>
                )
              )}

              {/* Tab 4: Profit Calculator */}
              {activeTab === 'calculator' && (
                user ? (
                  <ProfitCalculatorView
                    initialValues={calculatorPreset}
                    onClearInitialValues={() => setCalculatorPreset(null)}
                  />
                ) : (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center space-y-4 max-w-md mx-auto my-8 shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-[#EAF2FF] border border-[#BFDBFE] text-[#2563EB] mx-auto flex items-center justify-center">
                      <CalculatorIcon className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-[#172033]">
                        Sign In to Calculate &amp; Save Estimates
                      </h3>
                      <p className="text-sm text-[#64748B] leading-relaxed">
                        Test financial formulas and preserve your isolated calculation history once signed in.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('auth')}
                      className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-sm font-semibold transition shadow-sm"
                    >
                      Go to Sign In / Register
                    </button>
                  </div>
                )
              )}

              {/* Tab 5: Authentication Card */}
              {activeTab === 'auth' && (
                <div className="py-6 sm:py-10">
                  <AuthCard onSuccess={() => navigateTo('dashboard')} />
                </div>
              )}

              {/* Tab 6: Admin Workstation (Guarded by RBAC) */}
              {activeTab === 'admin' && (
                isAdmin ? (
                  <AdminPortalView />
                ) : (
                  <div className="bg-white border border-[#FECACA] rounded-2xl p-10 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
                    <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto border border-[#FECACA]">
                      <ShieldIcon className="w-7 h-7" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#172033]">
                      Access Prohibited (HTTP 403)
                    </h2>
                    <p className="text-sm text-[#64748B] leading-relaxed">
                      The Admin Workstation is restricted to verified administrators. Sellers and unauthorized accounts cannot access administrative controls.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTo('dashboard')}
                      className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-sm font-semibold transition shadow-sm"
                    >
                      Return to Seller Dashboard
                    </button>
                  </div>
                )
              )}
            </div>
          )}

          {/* Global Product Details Inspection Modal */}
          {inspectingProductId && (
            <ProductDetailsModal
              productId={inspectingProductId}
              onClose={() => setInspectingProductId(null)}
              onOpenCalculator={handleOpenCalculatorWithProduct}
              onCompareSuppliers={() => {
                setInspectingProductId(null);
                navigateTo('discovery');
              }}
              onSave={() => {}}
              isSaved={false}
            />
          )}

          {/* Pricing & Subscriptions Modal */}
          {isPricingModalOpen && (
            <PricingPlansModal
              token={token}
              onClose={() => setIsPricingModalOpen(false)}
            />
          )}
        </main>

        {/* Global Application Footer */}
        <footer className="border-t border-[#E2E8F0] bg-white py-4 px-6 lg:px-8 mt-auto">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>DropTrend AI &copy; 2026 &mdash; Real-Time E-Commerce Product &amp; Supplier Analytics</span>
            <span className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${isDbOnline ? 'bg-[#0F9F79]' : 'bg-[#DC2626]'}`} />
                {isDbOnline ? 'Database Connected' : 'Database Offline'}
              </span>
              <span>&bull;</span>
              <span>Multi-Tenant Protected</span>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ToastContainer />
        <DashboardContent />
      </ToastProvider>
    </AuthProvider>
  );
}
