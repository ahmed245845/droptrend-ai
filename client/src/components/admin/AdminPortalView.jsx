import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  fetchAdminOverviewApi,
  fetchAdminUsersApi,
  updateAdminUserStatusApi,
  fetchAdminJobTelemetryApi,
  fetchAdminFinancialsApi
} from '../../services/api.js';
import {
  ShieldIcon,
  UsersIcon,
  PackageIcon,
  ZapIcon,
  CreditCardIcon,
  RefreshIcon,
  SearchIcon,
  AlertTriangleIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ActivityIcon,
  XIcon
} from '../common/Icons.jsx';

export default function AdminPortalView() {
  const { user, token } = useAuth();
  const toast = useToast();

  // Check RBAC permission on client side as an immediate UI boundary
  const isAdmin = user && Array.isArray(user.roles) && user.roles.includes('admin');

  // Sub-navigation state
  const [activeSubTab, setActiveSubTab] = useState('overview'); // 'overview' | 'users' | 'jobs' | 'financials'

  // Overview Data State
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState(null);

  // Users Directory State
  const [users, setUsers] = useState([]);
  const [usersPagination, setUsersPagination] = useState({ total: 0, page: 1, limit: 10, total_pages: 1 });
  const [usersSearch, setUsersSearch] = useState('');
  const [usersStatusFilter, setUsersStatusFilter] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState(null);

  // User Status Confirmation Modal State
  const [pendingStatusChange, setPendingStatusChange] = useState(null); // { targetUser, nextStatus }
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Job Telemetry State
  const [jobTelemetry, setJobTelemetry] = useState(null);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobsError, setJobsError] = useState(null);

  // Financial Analytics State
  const [financials, setFinancials] = useState(null);
  const [loadingFinancials, setLoadingFinancials] = useState(false);
  const [financialsError, setFinancialsError] = useState(null);

  // 1. Fetch Overview KPIs & Charts
  const loadOverview = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoadingOverview(true);
    setOverviewError(null);
    try {
      const res = await fetchAdminOverviewApi(token);
      setOverview(res.data);
    } catch (err) {
      setOverviewError(err.message);
      toast.error(err.message, 'Admin Overview Error');
    } finally {
      setLoadingOverview(false);
    }
  }, [token, isAdmin, toast]);

  // 2. Fetch User Directory
  const loadUsers = useCallback(async (page = 1) => {
    if (!token || !isAdmin) return;
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const res = await fetchAdminUsersApi(token, {
        page,
        limit: 10,
        q: usersSearch,
        status: usersStatusFilter
      });
      setUsers(res.data || []);
      setUsersPagination(res.pagination || { total: 0, page: 1, limit: 10, total_pages: 1 });
    } catch (err) {
      setUsersError(err.message);
      toast.error(err.message, 'User Directory Error');
    } finally {
      setLoadingUsers(false);
    }
  }, [token, isAdmin, usersSearch, usersStatusFilter, toast]);

  // 3. Fetch Job Telemetry
  const loadJobTelemetry = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoadingJobs(true);
    setJobsError(null);
    try {
      const res = await fetchAdminJobTelemetryApi(token);
      setJobTelemetry(res.data);
    } catch (err) {
      setJobsError(err.message);
      toast.error(err.message, 'Job Telemetry Error');
    } finally {
      setLoadingJobs(false);
    }
  }, [token, isAdmin, toast]);

  // 4. Fetch Financial Analytics
  const loadFinancials = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoadingFinancials(true);
    setFinancialsError(null);
    try {
      const res = await fetchAdminFinancialsApi(token);
      setFinancials(res.data);
    } catch (err) {
      setFinancialsError(err.message);
      toast.error(err.message, 'Financial Analytics Error');
    } finally {
      setLoadingFinancials(false);
    }
  }, [token, isAdmin, toast]);

  // Initial load
  useEffect(() => {
    if (isAdmin) {
      loadOverview();
    }
  }, [isAdmin, loadOverview]);

  // Lazy-load sub-tabs on activation
  useEffect(() => {
    if (!isAdmin) return;
    if (activeSubTab === 'users') {
      loadUsers(1);
    } else if (activeSubTab === 'jobs') {
      loadJobTelemetry();
    } else if (activeSubTab === 'financials') {
      loadFinancials();
    }
  }, [activeSubTab, isAdmin, loadUsers, loadJobTelemetry, loadFinancials]);

  // Handle User Status Change (Confirm & Execute)
  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    const { targetUser, nextStatus } = pendingStatusChange;

    if (user?.id === targetUser.id) {
      toast.error('Administrators cannot suspend their own active account.', 'Operation Prohibited');
      setPendingStatusChange(null);
      return;
    }

    setUpdatingStatus(true);
    try {
      const res = await updateAdminUserStatusApi(targetUser.id, nextStatus, token);
      toast.success(
        res.message || `User #${targetUser.id} is now ${nextStatus}.`,
        'Account Status Updated'
      );
      setPendingStatusChange(null);
      await loadUsers(usersPagination.page);
      loadOverview();
    } catch (err) {
      toast.error(err.message, 'Status Update Failed');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Immediate Client-Side RBAC Guard
  if (!isAdmin) {
    return (
      <div className="bg-white border border-[#FECACA] rounded-2xl p-10 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto border border-[#FECACA]">
          <ShieldIcon className="w-7 h-7" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#172033]">Access Prohibited (HTTP 403)</h2>
        <p className="text-sm text-[#64748B] leading-relaxed">
          The Admin Workstation is restricted to verified platform administrators. Your account does not possess administrative privileges.
        </p>
        <div className="pt-2">
          <span className="text-xs px-3 py-1 rounded-full bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]">
            Session Role: {user?.roles?.join(', ') || 'unauthenticated'}
          </span>
        </div>
      </div>
    );
  }

  const kpis = overview?.governance_kpis;
  const charts = overview?.charts;

  // Real data calculations
  const totalUsers = kpis?.users?.total || 0;
  const activeUsersPct = totalUsers > 0 ? Math.round(((kpis?.users?.active || 0) / totalUsers) * 100) : 0;
  const suspendedUsersPct = totalUsers > 0 ? Math.round(((kpis?.users?.suspended || 0) / totalUsers) * 100) : 0;

  const totalJobs = kpis?.jobs?.total || 0;
  const completedJobsPct = totalJobs > 0 ? Math.round(((kpis?.jobs?.completed || 0) / totalJobs) * 100) : 0;
  const failedJobsPct = totalJobs > 0 ? Math.round(((kpis?.jobs?.failed || 0) / totalJobs) * 100) : 0;

  // Real MRR calculated strictly from active subscriptions
  const calculatedMrr = financials?.summary?.mrr
    ? parseFloat(financials.summary.mrr).toFixed(2)
    : financials?.plan_adoption
    ? financials.plan_adoption
        .filter((p) => p.billing_interval === 'monthly')
        .reduce((sum, p) => sum + (parseFloat(p.price) || 0) * (p.active_subscribers || 0), 0)
        .toFixed(2)
    : null;

  const handleRefreshActive = () => {
    if (activeSubTab === 'overview') loadOverview();
    else if (activeSubTab === 'users') loadUsers(usersPagination.page);
    else if (activeSubTab === 'jobs') loadJobTelemetry();
    else if (activeSubTab === 'financials') loadFinancials();
  };

  return (
    <div className="space-y-6">
      {/* Admin Header & Sub-Navigation Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE]">
                <ShieldIcon className="w-3.5 h-3.5" />
                Verified Administrator
              </span>
              <span className="text-xs text-[#64748B]">Server-Side RBAC Enforced</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#172033]">
              Platform Governance &amp; Telemetry
            </h2>
            <p className="text-sm text-[#64748B] max-w-2xl">
              Oversee account security, monitor background job execution, and review verified financial records.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefreshActive}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-xl bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#E2E8F0] transition self-start sm:self-auto shrink-0"
          >
            <RefreshIcon className="w-4 h-4 text-[#64748B]" />
            <span>Refresh View</span>
          </button>
        </div>

        {/* Sub-Tab Bar */}
        <div className="flex items-center gap-1.5 pt-4 border-t border-[#E2E8F0] overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview & Telemetry', icon: ActivityIcon },
            { id: 'users', label: 'User Directory', icon: UsersIcon },
            { id: 'jobs', label: 'Job Telemetry', icon: ZapIcon },
            { id: 'financials', label: 'Financial Analytics', icon: CreditCardIcon }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: OVERVIEW & TELEMETRY CHARTS                                    */}
      {/* ========================================================================= */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {loadingOverview ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl py-20 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#64748B]">Loading platform telemetry...</p>
            </div>
          ) : overviewError ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626] flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                {overviewError}
              </span>
              <button type="button" onClick={loadOverview} className="px-3 py-1 bg-white border border-[#FECACA] rounded-lg text-xs font-semibold">
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* 4 Core KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">Registered Accounts</span>
                    <span className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#2563EB] flex items-center justify-center">
                      <UsersIcon className="w-[18px] h-[18px]" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-[#172033] tabular-nums">
                    {kpis?.users?.total || 0}
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="text-[#0F9F79] font-semibold">{kpis?.users?.active || 0} active</span>
                    <span className="text-[#CBD5E1]">&bull;</span>
                    <span className="text-[#DC2626] font-semibold">{kpis?.users?.suspended || 0} suspended</span>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">Catalog Scale</span>
                    <span className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                      <PackageIcon className="w-[18px] h-[18px]" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-[#172033] tabular-nums">
                    {kpis?.catalog?.total_products || 0}
                  </div>
                  <div className="text-xs text-[#64748B] tabular-nums">
                    {kpis?.catalog?.total_suppliers || 0} suppliers &bull; {kpis?.catalog?.total_saved_bookmarks || 0} saved
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">Async Job Engine</span>
                    <span className="w-9 h-9 rounded-xl bg-[#FFFBEB] text-[#D97706] flex items-center justify-center">
                      <ZapIcon className="w-[18px] h-[18px]" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-[#172033] tabular-nums">
                    {kpis?.jobs?.total || 0}
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="text-[#0F9F79] font-semibold">{kpis?.jobs?.completed || 0} completed</span>
                    <span className="text-[#CBD5E1]">&bull;</span>
                    <span className="text-[#DC2626] font-semibold">{kpis?.jobs?.failed || 0} failed</span>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">Realized Gross Revenue</span>
                    <span className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#0F9F79] flex items-center justify-center">
                      <CreditCardIcon className="w-[18px] h-[18px]" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-[#0F9F79] tabular-nums">
                    ${kpis?.financials?.gross_revenue || '0.00'}{' '}
                    <span className="text-xs font-semibold text-[#64748B]">{kpis?.financials?.currency || 'USD'}</span>
                  </div>
                  <div className="text-xs text-[#64748B] tabular-nums">
                    {kpis?.financials?.active_subscriptions || 0} active subscription{kpis?.financials?.active_subscriptions === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              {/* Telemetry Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart 1: Active vs Suspended Users */}
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#172033]">Account Status Distribution</h3>
                      <p className="text-xs text-[#64748B] mt-0.5">Active accounts versus suspended tenants</p>
                    </div>
                    <span className="text-xs font-semibold text-[#64748B] tabular-nums">Total: {totalUsers}</span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs font-semibold tabular-nums">
                      <span className="text-[#0F9F79]">Active: {kpis?.users?.active || 0} ({activeUsersPct}%)</span>
                      <span className="text-[#DC2626]">Suspended: {kpis?.users?.suspended || 0} ({suspendedUsersPct}%)</span>
                    </div>
                    <div className="h-3.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden flex">
                      <div style={{ width: `${activeUsersPct}%` }} className="bg-[#0F9F79] h-full transition-all duration-500" />
                      <div style={{ width: `${suspendedUsersPct}%` }} className="bg-[#DC2626] h-full transition-all duration-500" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 bg-[#ECFDF5]/60 rounded-xl border border-[#A7F3D0]/70">
                      <span className="text-[11px] font-semibold text-[#047857] uppercase tracking-wider block">Operational</span>
                      <span className="text-xl font-bold text-[#0F9F79] tabular-nums mt-0.5 block">{kpis?.users?.active || 0}</span>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Full authenticated API access</p>
                    </div>
                    <div className="p-3.5 bg-[#FEF2F2]/60 rounded-xl border border-[#FECACA]/70">
                      <span className="text-[11px] font-semibold text-[#B91C1C] uppercase tracking-wider block">Suspended</span>
                      <span className="text-xl font-bold text-[#DC2626] tabular-nums mt-0.5 block">{kpis?.users?.suspended || 0}</span>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Sessions &amp; logins blocked</p>
                    </div>
                  </div>
                </div>

                {/* Chart 2: Background Job Statuses */}
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#172033]">Background Job Queue Status</h3>
                      <p className="text-xs text-[#64748B] mt-0.5">Worker execution health across async tasks</p>
                    </div>
                    <span className="text-xs font-semibold text-[#64748B] tabular-nums">Total: {totalJobs}</span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs font-semibold tabular-nums">
                      <span className="text-[#0F9F79]">Completed: {kpis?.jobs?.completed || 0} ({completedJobsPct}%)</span>
                      <span className="text-[#DC2626]">Failed: {kpis?.jobs?.failed || 0} ({failedJobsPct}%)</span>
                    </div>
                    <div className="h-3.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden flex">
                      <div style={{ width: `${completedJobsPct}%` }} className="bg-[#0F9F79] h-full transition-all duration-500" />
                      <div style={{ width: `${failedJobsPct}%` }} className="bg-[#DC2626] h-full transition-all duration-500" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                    <div className="p-3 bg-[#EAF2FF]/70 rounded-xl border border-[#BFDBFE]/70">
                      <span className="text-[11px] font-medium text-[#64748B] block">Processing</span>
                      <span className="text-lg font-bold text-[#2563EB]">{kpis?.jobs?.processing || 0}</span>
                    </div>
                    <div className="p-3 bg-[#FFFBEB]/70 rounded-xl border border-[#FDE68A]/70">
                      <span className="text-[11px] font-medium text-[#64748B] block">Pending</span>
                      <span className="text-lg font-bold text-[#D97706]">{kpis?.jobs?.pending || 0}</span>
                    </div>
                    <div className="p-3 bg-[#ECFDF5]/70 rounded-xl border border-[#A7F3D0]/70">
                      <span className="text-[11px] font-medium text-[#64748B] block">Success Rate</span>
                      <span className="text-lg font-bold text-[#0F9F79]">{completedJobsPct}%</span>
                    </div>
                  </div>
                </div>

                {/* Chart 3: Category Distribution */}
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-4">
                  <div className="border-b border-[#E2E8F0] pb-3.5">
                    <h3 className="font-display text-sm font-bold text-[#172033]">Catalog Category Distribution</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">Product volume and average score by niche</p>
                  </div>

                  <div className="space-y-3">
                    {charts?.category_distribution?.map((cat) => {
                      const maxCount = Math.max(...(charts.category_distribution.map((c) => c.product_count) || [1]));
                      const barWidth = Math.max(8, Math.round((cat.product_count / maxCount) * 100));

                      return (
                        <div key={cat.category} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-medium text-[#172033] truncate">{cat.category}</span>
                            <span className="text-[#64748B] tabular-nums shrink-0">
                              <strong className="text-[#172033]">{cat.product_count}</strong> items &bull; Avg{' '}
                              <strong className="text-[#2563EB]">{cat.avg_score}</strong>
                            </span>
                          </div>
                          <div className="h-2.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                            <div style={{ width: `${barWidth}%` }} className="h-full bg-[#2563EB] rounded-full transition-all duration-500" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Chart 4: Opportunity Score Tier Breakdown */}
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-4 flex flex-col justify-between">
                  <div className="border-b border-[#E2E8F0] pb-3.5">
                    <h3 className="font-display text-sm font-bold text-[#172033]">Opportunity Score Tiers</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">Catalog grading distribution from scoring engine</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums flex-1 items-center">
                    <div className="p-4 bg-[#ECFDF5] rounded-xl border border-[#A7F3D0] text-center">
                      <span className="text-[11px] text-[#047857] uppercase tracking-wider block font-semibold">Grade A+</span>
                      <span className="text-[10px] text-[#0F9F79] block">90+ score</span>
                      <span className="text-2xl font-bold text-[#172033] mt-1.5 block">
                        {charts?.score_tier_breakdown?.grade_a_plus || 0}
                      </span>
                    </div>
                    <div className="p-4 bg-[#EAF2FF] rounded-xl border border-[#BFDBFE] text-center">
                      <span className="text-[11px] text-[#1D4ED8] uppercase tracking-wider block font-semibold">Grade A</span>
                      <span className="text-[10px] text-[#2563EB] block">80–89 score</span>
                      <span className="text-2xl font-bold text-[#172033] mt-1.5 block">
                        {charts?.score_tier_breakdown?.grade_a || 0}
                      </span>
                    </div>
                    <div className="p-4 bg-[#FFFBEB] rounded-xl border border-[#FDE68A] text-center">
                      <span className="text-[11px] text-[#B45309] uppercase tracking-wider block font-semibold">Grade B</span>
                      <span className="text-[10px] text-[#D97706] block">70–79 score</span>
                      <span className="text-2xl font-bold text-[#172033] mt-1.5 block">
                        {charts?.score_tier_breakdown?.grade_b || 0}
                      </span>
                    </div>
                    <div className="p-4 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0] text-center">
                      <span className="text-[11px] text-[#475569] uppercase tracking-wider block font-semibold">Grade C</span>
                      <span className="text-[10px] text-[#64748B] block">&lt; 70 score</span>
                      <span className="text-2xl font-bold text-[#172033] mt-1.5 block">
                        {charts?.score_tier_breakdown?.grade_c || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: USER GOVERNANCE DIRECTORY                                      */}
      {/* ========================================================================= */}
      {activeSubTab === 'users' && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_1px_2px_rgba(23,32,51,0.04)] overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#E2E8F0]">
            <div>
              <h3 className="font-display text-base font-bold text-[#172033] flex items-center gap-2">
                <span>User Governance Directory</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] tabular-nums">
                  {usersPagination.total} Total
                </span>
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Search accounts, review merchant activity, and suspend or restore access.
              </p>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <SearchIcon className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search name or email..."
                  value={usersSearch}
                  onChange={(e) => setUsersSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') loadUsers(1);
                  }}
                  aria-label="Search users"
                  className="w-full sm:w-52 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-8 pr-3 py-2 text-xs text-[#172033] placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#2563EB] transition"
                />
              </div>

              <select
                value={usersStatusFilter}
                onChange={(e) => setUsersStatusFilter(e.target.value)}
                aria-label="Filter users by status"
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#172033] focus:bg-white focus:outline-none focus:border-[#2563EB] transition"
              >
                <option value="">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="suspended">Suspended Only</option>
                <option value="pending">Pending Only</option>
              </select>

              <button
                type="button"
                onClick={() => loadUsers(1)}
                className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-semibold transition shadow-sm"
              >
                Search
              </button>
            </div>
          </div>

          {loadingUsers ? (
            <div className="py-16 text-center text-sm text-[#64748B]">
              <div className="w-6 h-6 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading users directory...
            </div>
          ) : usersError ? (
            <div className="m-5 p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626]">
              {usersError}
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#64748B] space-y-2">
              <p className="font-semibold text-[#172033]">No users match your search criteria.</p>
              <button
                type="button"
                onClick={() => {
                  setUsersSearch('');
                  setUsersStatusFilter('');
                  loadUsers(1);
                }}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F8FAFC] text-[#64748B] uppercase text-[11px] font-semibold tracking-wider border-b border-[#E2E8F0]">
                  <tr>
                    <th className="py-3 px-4">User &amp; Email</th>
                    <th className="py-3 px-4">Roles</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Activity</th>
                    <th className="py-3 px-4">Registered</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {users.map((u) => {
                    const isSelf = user?.id === u.id;
                    const isSuspended = u.status === 'suspended';

                    return (
                      <tr key={u.id} className="hover:bg-[#F8FAFC] transition">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#172033] flex items-center gap-2">
                            <span>{u.name}</span>
                            {isSelf && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE]">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#64748B]">{u.email}</div>
                          <div className="text-[11px] text-[#94A3B8] tabular-nums">ID #{u.id}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {u.roles.map((r) => (
                              <span
                                key={r}
                                className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md border ${
                                  r === 'admin'
                                    ? 'bg-[#EAF2FF] text-[#2563EB] border-[#BFDBFE]'
                                    : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]'
                                }`}
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              u.status === 'active'
                                ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                                : u.status === 'suspended'
                                ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                                : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            <span className="capitalize">{u.status}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-[#475569] tabular-nums">
                          <div>{u.saved_products_count} saved</div>
                          <div className="text-[#64748B]">{u.profit_estimates_count} estimates</div>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {isSelf ? (
                            <span className="text-xs text-[#94A3B8] italic" title="Administrators cannot suspend their own account">
                              Protected Self
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingStatusChange({
                                  targetUser: u,
                                  nextStatus: isSuspended ? 'active' : 'suspended'
                                })
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                                isSuspended
                                  ? 'bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#0F9F79] border-[#A7F3D0]'
                                  : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]'
                              }`}
                            >
                              {isSuspended ? 'Restore Account' : 'Suspend Account'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {usersPagination.total_pages > 1 && (
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
              <div className="tabular-nums">
                Page <strong className="text-[#172033]">{usersPagination.page}</strong> of{' '}
                <strong className="text-[#172033]">{usersPagination.total_pages}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={usersPagination.page <= 1 || loadingUsers}
                  onClick={() => loadUsers(usersPagination.page - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F1F5F9] disabled:opacity-40 text-[#172033] rounded-lg border border-[#E2E8F0] transition font-medium"
                >
                  <ChevronLeftIcon className="w-3.5 h-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={usersPagination.page >= usersPagination.total_pages || loadingUsers}
                  onClick={() => loadUsers(usersPagination.page + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F1F5F9] disabled:opacity-40 text-[#172033] rounded-lg border border-[#E2E8F0] transition font-medium"
                >
                  Next
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: ASYNC JOB TELEMETRY                                            */}
      {/* ========================================================================= */}
      {activeSubTab === 'jobs' && (
        <div className="space-y-6">
          {loadingJobs ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl py-20 text-center text-sm text-[#64748B]">
              <div className="w-7 h-7 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading background job telemetry...
            </div>
          ) : jobsError ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626]">
              {jobsError}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Total Enqueued</span>
                  <span className="text-2xl font-bold text-[#172033] mt-1.5 block">
                    {jobTelemetry?.summary?.total_jobs || 0}
                  </span>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Completed</span>
                  <span className="text-2xl font-bold text-[#0F9F79] mt-1.5 block">
                    {jobTelemetry?.summary?.completed || 0}
                  </span>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Failed</span>
                  <span className="text-2xl font-bold text-[#DC2626] mt-1.5 block">
                    {jobTelemetry?.summary?.failed || 0}
                  </span>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Avg Attempts</span>
                  <span className="text-2xl font-bold text-[#D97706] mt-1.5 block">
                    {jobTelemetry?.summary?.avg_attempts || 0}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_1px_2px_rgba(23,32,51,0.04)] overflow-hidden">
                <div className="p-5 border-b border-[#E2E8F0]">
                  <h3 className="font-display text-base font-bold text-[#172033]">Recent Async Job Executions</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">Audit trail of recent background worker tasks</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-[#64748B] uppercase text-[11px] font-semibold tracking-wider border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-3 px-4">Job ID</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Triggered By</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Attempts</th>
                        <th className="py-3 px-4">Completed At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                      {jobTelemetry?.recent_jobs?.map((job) => (
                        <tr key={job.id} className="hover:bg-[#F8FAFC] transition">
                          <td className="py-3 px-4 font-semibold text-[#172033]">#{job.id}</td>
                          <td className="py-3 px-4 text-[#2563EB] font-semibold">{job.job_type}</td>
                          <td className="py-3 px-4 text-[#475569]">{job.user_name || `User #${job.user_id}`}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] uppercase font-semibold border ${
                                job.status === 'completed'
                                  ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                                  : job.status === 'failed'
                                  ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                                  : 'bg-[#EAF2FF] text-[#2563EB] border-[#BFDBFE]'
                              }`}
                            >
                              {job.status}
                            </span>
                            {job.error_message && (
                              <div className="text-[11px] text-[#DC2626] mt-1">{job.error_message}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#64748B]">
                            {job.attempts} / {job.max_attempts}
                          </td>
                          <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                            {job.completed_at ? new Date(job.completed_at).toLocaleTimeString() : 'In Queue'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: FINANCIAL ANALYTICS & SUBSCRIPTION GOVERNANCE                  */}
      {/* ========================================================================= */}
      {activeSubTab === 'financials' && (
        <div className="space-y-6">
          {loadingFinancials ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl py-20 text-center text-sm text-[#64748B]">
              <div className="w-7 h-7 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading financial analytics...
            </div>
          ) : financialsError ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626]">
              {financialsError}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Realized Gross Revenue</span>
                  <span className="text-2xl font-bold text-[#0F9F79] mt-1.5 block">
                    ${financials?.summary?.gross_revenue || '0.00'}{' '}
                    <span className="text-xs font-semibold text-[#64748B]">{financials?.summary?.currency || 'USD'}</span>
                  </span>
                  <p className="text-xs text-[#64748B] mt-1">Sum of verified succeeded transactions</p>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Calculated MRR Run Rate</span>
                  <span className="text-2xl font-bold text-[#2563EB] mt-1.5 block">
                    ${calculatedMrr || '0.00'}{' '}
                    <span className="text-xs font-semibold text-[#64748B]">{financials?.summary?.mrr_currency || 'USD'}</span>
                  </span>
                  <p className="text-xs text-[#64748B] mt-1">Active recurring monthly subscriptions</p>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
                  <span className="text-xs font-semibold text-[#64748B] block">Total Payment Attempts</span>
                  <span className="text-2xl font-bold text-[#172033] mt-1.5 block">
                    {financials?.summary?.total_transactions || 0}
                  </span>
                  <p className="text-xs font-semibold text-[#0F9F79] mt-1 inline-flex items-center gap-1">
                    <CheckIcon className="w-3.5 h-3.5" />
                    {financials?.summary?.succeeded_count || 0} succeeded
                  </p>
                </div>
              </div>

              {/* Plan Adoption Matrix */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3.5">
                  <h3 className="font-display text-base font-bold text-[#172033]">Tier Plan Adoption</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">Active subscriber breakdown across pricing tiers</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                  {financials?.plan_adoption?.map((plan) => (
                    <div key={plan.id} className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2.5">
                      <div className="font-display text-sm font-bold text-[#172033]">{plan.name}</div>
                      <div className="text-sm font-semibold text-[#2563EB]">
                        ${plan.price} {plan.currency}
                        <span className="text-xs font-normal text-[#64748B]"> / {plan.billing_interval}</span>
                      </div>
                      <div className="pt-2.5 border-t border-[#E2E8F0] flex justify-between text-xs">
                        <span className="text-[#64748B]">Active Subscribers</span>
                        <strong className="text-[#0F9F79]">{plan.active_subscribers}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Payment Transactions */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_1px_2px_rgba(23,32,51,0.04)] overflow-hidden">
                <div className="p-5 border-b border-[#E2E8F0]">
                  <h3 className="font-display text-base font-bold text-[#172033]">Recent Payment Transactions</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">Audit log of verified sandbox and gateway payments</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-[#64748B] uppercase text-[11px] font-semibold tracking-wider border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-3 px-4">Txn ID</th>
                        <th className="py-3 px-4">Merchant</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Gateway</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                      {financials?.recent_transactions?.map((txn) => (
                        <tr key={txn.id} className="hover:bg-[#F8FAFC] transition">
                          <td className="py-3 px-4 font-semibold text-[#172033]">#{txn.id}</td>
                          <td className="py-3 px-4 text-[#172033] font-medium">{txn.user_name || `User #${txn.user_id}`}</td>
                          <td className="py-3 px-4 text-[#0F9F79] font-bold whitespace-nowrap">
                            ${parseFloat(txn.amount).toFixed(2)} {txn.currency}
                          </td>
                          <td className="py-3 px-4 text-[#64748B]">{txn.provider}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] uppercase font-semibold border ${
                                txn.status === 'succeeded'
                                  ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                                  : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                              }`}
                            >
                              {txn.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                            {new Date(txn.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: USER ACCOUNT STATUS CONFIRMATION                                   */}
      {/* ========================================================================= */}
      {pendingStatusChange && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 dt-modal-enter">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                    pendingStatusChange.nextStatus === 'suspended'
                      ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                      : 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                  }`}
                >
                  {pendingStatusChange.nextStatus === 'suspended' ? (
                    <AlertTriangleIcon className="w-5 h-5" />
                  ) : (
                    <CheckIcon className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#172033]">
                    Confirm Account {pendingStatusChange.nextStatus === 'suspended' ? 'Suspension' : 'Restoration'}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Target Account: <strong className="text-[#172033]">{pendingStatusChange.targetUser.name}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => setPendingStatusChange(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0]">
              {pendingStatusChange.nextStatus === 'suspended' ? (
                <>
                  Suspending this user will immediately block their active authentication tokens and prevent future sign-ins with an{' '}
                  <code className="text-xs font-mono text-[#DC2626]">ACCOUNT_SUSPENDED</code> (HTTP 403) security response.
                </>
              ) : (
                <>
                  Restoring this account will reactivate full privileges, permitting the merchant to log in and access product discovery and portfolio estimates.
                </>
              )}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => setPendingStatusChange(null)}
                className="px-4 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#E2E8F0] rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={updatingStatus}
                onClick={handleConfirmStatusChange}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition shadow-sm ${
                  pendingStatusChange.nextStatus === 'suspended'
                    ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    : 'bg-[#0F9F79] hover:bg-[#0B8565]'
                }`}
              >
                {updatingStatus
                  ? 'Updating...'
                  : pendingStatusChange.nextStatus === 'suspended'
                  ? 'Confirm Suspension'
                  : 'Confirm Restoration'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
