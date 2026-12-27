import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchDashboardStatsApi, fetchNotificationsApi } from '../../services/api.js';
import OpportunityScoreBadge from '../discovery/OpportunityScoreBadge.jsx';
import {
  PackageIcon,
  BookmarkIcon,
  DollarSignIcon,
  TruckIcon,
  TrendingUpIcon,
  RefreshIcon,
  ArrowRightIcon,
  CompassIcon,
  CalculatorIcon,
  BellIcon,
  ActivityIcon,
  EyeIcon,
  AlertTriangleIcon,
  SparklesIcon,
  CheckIcon
} from '../common/Icons.jsx';

export default function SellerDashboardView({ onNavigate, onOpenProductDetails, onOpenCalculatorWithProduct }) {
  const { user, token } = useAuth();
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchDashboardStatsApi(token);
      setStats(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadRecentNotifications = useCallback(async () => {
    if (!token) {
      setNotifications([]);
      return;
    }
    try {
      setLoadingNotifs(true);
      const res = await fetchNotificationsApi(token, { page: 1 });
      setNotifications((res.notifications || []).slice(0, 4));
    } catch {
      setNotifications([]);
    } finally {
      setLoadingNotifs(false);
    }
  }, [token]);

  useEffect(() => {
    loadStats();
    loadRecentNotifications();
  }, [loadStats, loadRecentNotifications]);

  const summary = stats?.summary || {
    total_discovered_products: 0,
    saved_products_count: 0,
    total_profit_estimates: 0,
    profitable_estimates: 0,
    loss_making_estimates: 0,
    average_profit_margin: 0,
    total_estimated_profit: 0,
    total_suppliers: 0,
    total_categories: 0
  };

  const topProducts = stats?.top_opportunity_products || [];
  const activities = stats?.recent_activities || [];
  const totalEstimates = summary.total_profit_estimates;
  const profitablePct = totalEstimates > 0 ? Math.round((summary.profitable_estimates / totalEstimates) * 100) : 0;
  const lossPct = totalEstimates > 0 ? Math.round((summary.loss_making_estimates / totalEstimates) * 100) : 0;
  const unreadNotifCount = notifications.filter((n) => !n.is_read).length;

  // Derived strictly from real top_opportunity_products returned by the API
  const avgTopScore =
    topProducts.length > 0
      ? (
          topProducts.reduce((sum, p) => sum + (parseFloat(p.opportunity_score) || 0), 0) /
          topProducts.length
        ).toFixed(1)
      : '—';

  // SVG Donut Chart geometry for Profitable vs Loss-Making simulations
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const profStroke = totalEstimates > 0 ? (profitablePct / 100) * circumference : 0;
  const lossStroke = totalEstimates > 0 ? (lossPct / 100) * circumference : 0;

  const isPositiveProfit = summary.total_estimated_profit >= 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner & Quick Actions */}
      <section className="bg-white border border-[#DCE5EF] rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(23,32,51,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EAF2FF] text-[#3975D7] border border-[#C5DAF9]">
              <SparklesIcon className="w-3.5 h-3.5" />
              <span>Seller Analytics Workspace</span>
            </span>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#172033] tracking-tight">
              Welcome back, {user?.name || 'Seller'}
            </h2>
            <p className="text-sm text-[#64748B] max-w-2xl">
              Monitor live catalog trends, verified supplier acquisition costs, and your isolated profitability simulations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                loadStats();
                loadRecentNotifications();
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 h-9 px-3.5 text-xs sm:text-sm font-medium rounded-xl bg-[#F8FAFC] hover:bg-[#EAF2FF] text-[#172033] hover:text-[#3975D7] border border-[#DCE5EF] hover:border-[#C5DAF9] transition disabled:opacity-60"
            >
              <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="inline-flex items-center gap-2 h-9 px-3.5 text-xs sm:text-sm font-semibold rounded-xl bg-[#E6F7F5] hover:bg-[#D2F0EC] text-[#159A8A] border border-[#BBE7E1] transition"
            >
              <CalculatorIcon className="w-4 h-4" />
              <span>Calculator</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="inline-flex items-center gap-2 h-9 px-4 text-xs sm:text-sm font-semibold rounded-xl bg-[#3975D7] hover:bg-[#2E62BD] text-white shadow-sm transition"
            >
              <span>Explore Products</span>
              <ArrowRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            <span>Failed to load dashboard metrics: {error}</span>
          </div>
          <button
            type="button"
            onClick={loadStats}
            className="px-3 py-1 rounded-lg bg-white border border-[#FECACA] text-xs font-semibold hover:bg-[#FEE2E2] transition"
          >
            Retry
          </button>
        </div>
      )}

      {/* 5 Core KPI Statistics Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('discovery')}
          className="text-left bg-white border border-[#DCE5EF] hover:border-[#3975D7]/50 rounded-2xl p-5 shadow-[0_1px_3px_rgba(23,32,51,0.04)] dt-card-hover flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#64748B]">Total Products</span>
            <span className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#3975D7] flex items-center justify-center shrink-0">
              <PackageIcon className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#172033] tabular-nums">
              {loading ? <span className="inline-block w-12 h-7 bg-[#F1F5F9] rounded animate-pulse" /> : summary.total_discovered_products}
            </div>
            <div className="text-xs text-[#64748B] mt-1">
              Across {summary.total_categories} categories
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('saved')}
          className="text-left bg-white border border-[#DCE5EF] hover:border-[#8065C9]/50 rounded-2xl p-5 shadow-[0_1px_3px_rgba(23,32,51,0.04)] dt-card-hover flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#64748B]">Saved Products</span>
            <span className="w-9 h-9 rounded-xl bg-[#F1EDFF] text-[#8065C9] flex items-center justify-center shrink-0">
              <BookmarkIcon className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#172033] tabular-nums">
              {loading ? <span className="inline-block w-12 h-7 bg-[#F1F5F9] rounded animate-pulse" /> : summary.saved_products_count}
            </div>
            <div className="text-xs text-[#64748B] mt-1">
              {user ? 'In your portfolio' : 'Sign in to bookmark'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calculator')}
          className="text-left bg-white border border-[#DCE5EF] hover:border-[#24966B]/50 rounded-2xl p-5 shadow-[0_1px_3px_rgba(23,32,51,0.04)] dt-card-hover flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#64748B]">Potential Profit</span>
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isPositiveProfit ? 'bg-[#EAF7EF] text-[#24966B]' : 'bg-[#FEF2F2] text-[#DC2626]'
              }`}
            >
              <DollarSignIcon className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div>
            <div
              className={`text-2xl font-bold tabular-nums ${
                isPositiveProfit ? 'text-[#24966B]' : 'text-[#DC2626]'
              }`}
            >
              {loading ? (
                <span className="inline-block w-20 h-7 bg-[#F1F5F9] rounded animate-pulse" />
              ) : (
                `$${summary.total_estimated_profit.toFixed(2)}`
              )}
            </div>
            <div className="text-xs text-[#64748B] mt-1 tabular-nums">
              {totalEstimates} estimate{totalEstimates === 1 ? '' : 's'} &bull; USD
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('discovery')}
          className="text-left bg-white border border-[#DCE5EF] hover:border-[#159A8A]/50 rounded-2xl p-5 shadow-[0_1px_3px_rgba(23,32,51,0.04)] dt-card-hover flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#64748B]">Verified Suppliers</span>
            <span className="w-9 h-9 rounded-xl bg-[#E6F7F5] text-[#159A8A] flex items-center justify-center shrink-0">
              <TruckIcon className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#172033] tabular-nums">
              {loading ? <span className="inline-block w-12 h-7 bg-[#F1F5F9] rounded animate-pulse" /> : summary.total_suppliers}
            </div>
            <div className="text-xs text-[#64748B] mt-1">
              Active sourcing partners
            </div>
          </div>
        </button>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-[0_1px_3px_rgba(23,32,51,0.04)] flex flex-col justify-between gap-4 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#64748B]">Opportunity Score</span>
            <span className="w-9 h-9 rounded-xl bg-[#EAF7EF] text-[#24966B] flex items-center justify-center shrink-0">
              <TrendingUpIcon className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#172033] tabular-nums">
              {loading ? (
                <span className="inline-block w-14 h-7 bg-[#F1F5F9] rounded animate-pulse" />
              ) : (
                <>
                  {avgTopScore}
                  {avgTopScore !== '—' && <span className="text-sm font-medium text-[#64748B]"> / 100</span>}
                </>
              )}
            </div>
            <div className="text-xs text-[#24966B] font-semibold mt-1">
              Top {topProducts.length || 0} candidates avg
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Portfolio Profitability Health */}
        <div className="lg:col-span-5 bg-white border border-[#DCE5EF] rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(23,32,51,0.04)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 border-b border-[#DCE5EF] pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#172033]">
                Profitability Breakdown
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Ratio across your {totalEstimates} saved calculations
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums border shrink-0 ${
                summary.average_profit_margin >= 20
                  ? 'bg-[#EAF7EF] text-[#24966B] border-[#BBE2CB]'
                  : summary.average_profit_margin >= 0
                  ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                  : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
              }`}
            >
              Avg {summary.average_profit_margin}%
            </span>
          </div>

          <div className="py-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90" role="img" aria-label="Profitability donut chart">
                <circle cx="66" cy="66" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="16" />
                {totalEstimates > 0 && (
                  <>
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke="#24966B"
                      strokeWidth="16"
                      strokeDasharray={`${profStroke} ${circumference}`}
                      strokeLinecap={lossPct === 0 ? 'round' : 'butt'}
                    />
                    {lossPct > 0 && (
                      <circle
                        cx="66"
                        cy="66"
                        r={radius}
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth="16"
                        strokeDasharray={`${lossStroke} ${circumference}`}
                        strokeDashoffset={-profStroke}
                      />
                    )}
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold text-[#172033] tabular-nums">
                  {totalEstimates > 0 ? `${profitablePct}%` : '—'}
                </span>
                <span className="text-[11px] font-medium text-[#64748B]">Profitable</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#EAF7EF] border border-[#C6E6D3]">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#24966B]" />
                  Profitable Estimates
                </span>
                <span className="text-sm font-bold text-[#24966B] tabular-nums">
                  {summary.profitable_estimates} ({profitablePct}%)
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE5EF]">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                  Loss-Making Risk
                </span>
                <span className="text-sm font-bold text-[#DC2626] tabular-nums">
                  {summary.loss_making_estimates} ({lossPct}%)
                </span>
              </div>

              <div className="flex items-center justify-between px-1 pt-1 text-xs text-[#64748B]">
                <span>Total Projected Net</span>
                <span className={`font-bold tabular-nums ${isPositiveProfit ? 'text-[#24966B]' : 'text-[#DC2626]'}`}>
                  ${summary.total_estimated_profit.toFixed(2)} USD
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Chart 2: Opportunity Score Leaders */}
        <div className="lg:col-span-7 bg-white border border-[#DCE5EF] rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(23,32,51,0.04)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 border-b border-[#DCE5EF] pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#172033]">
                Opportunity Score Leaders
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Top-ranked catalog candidates by multi-factor score
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="text-xs font-semibold text-[#3975D7] hover:text-[#2E62BD] inline-flex items-center gap-1 shrink-0"
            >
              View all <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="py-4 space-y-4 flex-1 flex flex-col justify-center">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-1.5 animate-pulse">
                    <div className="h-3.5 bg-[#F1F5F9] rounded w-2/3" />
                    <div className="h-2.5 bg-[#F1F5F9] rounded-full w-full" />
                  </div>
                ))}
              </div>
            ) : topProducts.length === 0 ? (
              <div className="text-center py-8 text-sm text-[#64748B]">
                No scored products available yet.
              </div>
            ) : (
              topProducts.map((p) => {
                const scoreVal = Math.min(100, Math.max(0, parseFloat(p.opportunity_score) || 0));
                const barColor =
                  scoreVal >= 85 ? 'bg-[#24966B]' : scoreVal >= 75 ? 'bg-[#3975D7]' : 'bg-[#F59E0B]';
                const spread =
                  p.min_acquisition_cost != null
                    ? parseFloat(p.base_price) - parseFloat(p.min_acquisition_cost)
                    : null;
                return (
                  <div key={p.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenProductDetails(p.id)}
                        className="font-semibold text-[#172033] hover:text-[#3975D7] truncate text-left transition"
                        title={p.title}
                      >
                        {p.title}
                      </button>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        {spread !== null && (
                          <span className="hidden sm:inline text-[#64748B]">
                            Spread:{' '}
                            <strong className={spread >= 0 ? 'text-[#24966B]' : 'text-[#DC2626]'}>
                              ${spread.toFixed(2)}
                            </strong>
                          </span>
                        )}
                        <span className="font-bold text-[#172033]">{scoreVal}/100</span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${scoreVal}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* FULL-WIDTH HORIZONTAL SECTIONS                                            */}
      {/* 1. Recent Product Activity                                                */}
      {/* 2. Top Winning Candidates (4-column horizontal highlight row)             */}
      {/* 3. Notifications (Compact horizontal lavender panel)                      */}
      {/* ========================================================================= */}
      <section
        aria-label="Activity, Top Candidates, and Notifications"
        className="flex flex-col gap-5"
      >
        {/* 1. RECENT PRODUCT ACTIVITY — Full-width Horizontal Row */}
        <div className="w-full bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-[0_1px_3px_rgba(23,32,51,0.05)] space-y-4">
          {/* Header with Inline Real Summary Metrics */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-[#DCE5EF]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#E6F7F5] border border-[#BBE7E1] text-[#159A8A] flex items-center justify-center shrink-0">
                <ActivityIcon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-[15px] font-bold text-[#172033] leading-tight">
                    Recent Product Activity
                  </h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#E6F7F5] text-[#159A8A] border border-[#BBE7E1] tabular-nums">
                    {activities.length}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Your latest bookmarks and profit calculations
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
              <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] text-[#64748B]">
                Saved: <strong className="text-[#172033]">{summary.saved_products_count}</strong>
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-[#EAF2FF] border border-[#C5DAF9] text-[#3975D7]">
                Estimates: <strong>{totalEstimates}</strong>
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-[#EAF7EF] border border-[#BBE2CB] text-[#24966B]">
                Avg Margin: <strong>{summary.average_profit_margin}%</strong>
              </span>
            </div>
          </div>

          {/* Activity Items */}
          {loading ? (
            <div className="h-[72px] bg-[#F8FAFC] border border-[#DCE5EF] rounded-xl animate-pulse" />
          ) : activities.length === 0 ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 border border-dashed border-[#C5DAF9] rounded-xl bg-[#F8FAFC]">
              <div className="flex items-center gap-3.5 text-center sm:text-left">
                <div className="w-11 h-11 rounded-2xl bg-[#EAF2FF] border border-[#C5DAF9] text-[#3975D7] flex items-center justify-center shrink-0">
                  <CompassIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#172033]">No recent activity yet</p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {user
                      ? 'Save a winning product or run a profit calculation to see your timeline here.'
                      : 'Sign in to track your saved products and profit calculations.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(user ? 'discovery' : 'auth')}
                className="h-9 px-4 bg-[#3975D7] hover:bg-[#2E62BD] text-white rounded-lg text-xs font-semibold transition shadow-sm shrink-0"
              >
                {user ? 'Browse Products' : 'Sign In'}
              </button>
            </div>
          ) : (
            <div className={`grid gap-3 ${activities.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
              {activities.map((act) => {
                const dateStr = new Date(act.timestamp).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });

                if (act.type === 'SAVED_PRODUCT') {
                  return (
                    <div
                      key={act.id}
                      className="p-4 bg-[#E6F7F5]/70 hover:bg-[#E6F7F5] border border-[#BBE7E1] hover:border-[#159A8A]/50 rounded-xl transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white border border-[#BBE7E1] text-[#159A8A] flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(21,154,138,0.08)]">
                          <BookmarkIcon className="w-4 h-4" filled />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-semibold text-[#172033] leading-snug truncate">
                            {act.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#DCE5EF] text-[#159A8A] font-medium text-[11px]">
                              {act.details.category}
                            </span>
                            <span>{dateStr}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProductDetails(act.details.productId)}
                        className="h-9 px-4 inline-flex items-center justify-center text-xs font-semibold rounded-lg bg-white hover:bg-[#159A8A] text-[#159A8A] hover:text-white border border-[#BBE7E1] hover:border-[#159A8A] transition shrink-0"
                      >
                        Open
                      </button>
                    </div>
                  );
                }

                const isProf = act.details.isProfitable;
                return (
                  <div
                    key={act.id}
                    className={`p-4 rounded-xl border transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isProf
                        ? 'bg-[#EAF2FF]/75 hover:bg-[#EAF2FF] border-[#C5DAF9] hover:border-[#3975D7]/50'
                        : 'bg-[#FEF2F2]/60 hover:bg-[#FEF2F2] border-[#FECACA]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl bg-white border flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(23,32,51,0.06)] ${
                          isProf
                            ? 'border-[#C5DAF9] text-[#3975D7]'
                            : 'border-[#FECACA] text-[#DC2626]'
                        }`}
                      >
                        <CalculatorIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[#172033] leading-snug truncate">
                          {act.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mt-1 tabular-nums">
                          <span className="text-[#64748B]">
                            Sell <strong className="text-[#172033]">${act.details.sellingPrice}</strong>
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md font-bold text-[11px] border ${
                              isProf
                                ? 'bg-[#EAF7EF] text-[#24966B] border-[#BBE2CB]'
                                : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                            }`}
                          >
                            {isProf ? '+' : ''}${act.details.estimatedProfit} ({act.details.profitMargin}%)
                          </span>
                          <span className="text-[#64748B]">{dateStr}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenCalculatorWithProduct({
                          id: act.details.productId,
                          title: act.details.productTitle,
                          base_price: act.details.sellingPrice,
                          min_acquisition_cost: act.details.totalCost,
                          currency: act.details.currency
                        })
                      }
                      className="h-9 px-4 inline-flex items-center justify-center text-xs font-semibold rounded-lg bg-white hover:bg-[#3975D7] text-[#3975D7] hover:text-white border border-[#C5DAF9] hover:border-[#3975D7] transition shrink-0 shadow-[0_1px_1px_rgba(23,32,51,0.04)]"
                    >
                      Open
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. TOP WINNING CANDIDATES — Full-width 4-Column Horizontal Highlight */}
        <div className="w-full bg-white border border-[#C2E3D0] rounded-2xl p-5 shadow-[0_4px_16px_-8px_rgba(36,150,107,0.18)] relative overflow-hidden space-y-4">
          {/* Subtle top green accent bar */}
          <span className="absolute inset-x-0 top-0 h-1 bg-[#24966B]" aria-hidden="true" />

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#DCE5EF]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EAF7EF] border border-[#BBE2CB] text-[#24966B] flex items-center justify-center shrink-0">
                <TrendingUpIcon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-[15px] font-bold text-[#172033] leading-tight">
                    Top Winning Candidates
                  </h3>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF7EF] text-[#24966B] border border-[#BBE2CB]">
                    Grade A+ / A
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Highest scoring catalog opportunities ranked by multi-factor score
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="h-9 px-4 bg-[#EAF2FF] hover:bg-[#3975D7] text-[#3975D7] hover:text-white border border-[#C5DAF9] hover:border-[#3975D7] rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-auto"
            >
              <span>View Full Catalog ({summary.total_discovered_products})</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 4-Column Horizontal Product Row */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-52 bg-[#F8FAFC] border border-[#DCE5EF] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : topProducts.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-xl bg-[#F8FAFC] border border-dashed border-[#DCE5EF]">
              <p className="text-sm font-semibold text-[#172033]">No top candidates available</p>
              <p className="text-xs text-[#64748B] mt-1">Products will appear here once scored.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {topProducts.map((p) => {
                const retailVal = parseFloat(p.base_price) || 0;
                const costVal = p.min_acquisition_cost != null ? parseFloat(p.min_acquisition_cost) : null;
                const spreadVal = costVal !== null ? retailVal - costVal : null;
                const isPositiveSpread = spreadVal !== null && spreadVal >= 0;

                return (
                  <article
                    key={p.id}
                    className="p-4 bg-[#F8FAFC] hover:bg-[#EAF7EF]/45 border border-[#DCE5EF] hover:border-[#24966B]/50 rounded-xl flex flex-col justify-between gap-3.5 transition-all duration-150 group"
                  >
                    <div className="space-y-3">
                      {/* Score & Category Row */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#64748B] truncate">
                          {p.category || 'Product'}
                        </span>
                        <OpportunityScoreBadge score={p.opportunity_score} />
                      </div>

                      {/* Title */}
                      <button
                        type="button"
                        onClick={() => onOpenProductDetails(p.id)}
                        className="font-display text-sm font-bold text-[#172033] group-hover:text-[#3975D7] text-left transition line-clamp-2 leading-snug min-h-[2.5rem]"
                        title={p.title}
                      >
                        {p.title}
                      </button>

                      {/* Separated Retail & Cost Boxes */}
                      <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                        <div className="px-3 py-2 rounded-lg bg-white border border-[#DCE5EF]">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B] block">
                            Retail
                          </span>
                          <span className="text-sm font-bold text-[#172033]">
                            ${retailVal.toFixed(2)}
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-lg bg-[#EAF7EF] border border-[#BBE2CB]">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#24966B] block">
                            Cost
                          </span>
                          <span className="text-sm font-bold text-[#24966B]">
                            {costVal !== null ? `$${costVal.toFixed(2)}` : 'N/A'}
                          </span>
                        </div>
                      </div>

                      {spreadVal !== null && (
                        <div className="flex items-center justify-between text-xs px-0.5 tabular-nums">
                          <span className="text-[#64748B]">Est. Spread</span>
                          <span className={`font-bold ${isPositiveSpread ? 'text-[#24966B]' : 'text-[#DC2626]'}`}>
                            {isPositiveSpread ? '+' : ''}${spreadVal.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Equal-height Action Buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[#DCE5EF]/80">
                      <button
                        type="button"
                        onClick={() => onOpenProductDetails(p.id)}
                        className="h-9 px-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#DCE5EF] hover:border-[#B6C5D6] rounded-lg transition whitespace-nowrap"
                      >
                        <EyeIcon className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                        <span>Inspect</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCalculatorWithProduct(p)}
                        className="h-9 px-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#3975D7] hover:bg-[#2E62BD] text-white rounded-lg transition shadow-[0_1px_2px_rgba(57,117,215,0.25)] whitespace-nowrap"
                      >
                        <CalculatorIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Calculate</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. NOTIFICATIONS — Compact Full-width Horizontal Lavender Panel */}
        <div className="w-full bg-[#F6F3FF] border border-[#DED6F8] rounded-2xl p-5 shadow-[0_1px_3px_rgba(128,101,201,0.08)] space-y-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#DED6F8]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#DED6F8] text-[#8065C9] flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(128,101,201,0.1)]">
                <BellIcon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-[15px] font-bold text-[#172033] leading-tight">
                    Notifications
                  </h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-[#8065C9] border border-[#DED6F8] tabular-nums">
                    {user ? unreadNotifCount : 0}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Recent account alerts &amp; system updates
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 text-xs text-[#64748B] bg-white/80 px-3 py-1.5 rounded-lg border border-[#DED6F8] self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-[#8065C9]" />
              <span className="font-medium">Channels: In-App &bull; Email &bull; WhatsApp</span>
            </div>
          </div>

          {!user ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 rounded-xl bg-white/80 border border-[#DED6F8]">
              <div className="flex items-center gap-3.5 text-center sm:text-left">
                <div className="w-11 h-11 rounded-2xl bg-[#F1EDFF] border border-[#DED6F8] text-[#8065C9] flex items-center justify-center shrink-0">
                  <BellIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#172033]">Sign in for alerts</p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    View real-time product, pricing, and AI job notifications once signed in.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="h-9 px-4 bg-[#8065C9] hover:bg-[#6D52B8] text-white rounded-lg text-xs font-semibold transition shrink-0"
              >
                Sign In
              </button>
            </div>
          ) : loadingNotifs ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 bg-white/80 border border-[#DED6F8] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 rounded-xl bg-white/80 border border-[#DED6F8]">
              <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                <span className="w-14 h-14 rounded-full bg-[#F1EDFF] flex items-center justify-center shrink-0" aria-hidden="true">
                  <span className="w-10 h-10 rounded-xl bg-white border border-[#DED6F8] text-[#8065C9] flex items-center justify-center shadow-sm">
                    <BellIcon className="w-5 h-5" />
                  </span>
                </span>
                <div>
                  <h4 className="font-display text-sm font-bold text-[#172033]">No alerts yet</h4>
                  <p className="text-xs text-[#64748B] mt-0.5 max-w-lg leading-relaxed">
                    You&apos;re all caught up. New price drops, trend spikes, and background AI job updates will appear here automatically.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF7EF] border border-[#BBE2CB] text-xs font-semibold text-[#24966B] shrink-0">
                <CheckIcon className="w-3.5 h-3.5" />
                <span>All caught up</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between ${
                    n.is_read
                      ? 'bg-white border-[#DCE5EF] hover:border-[#DED6F8]'
                      : 'bg-white border-[#8065C9]/45 shadow-[0_2px_8px_-4px_rgba(128,101,201,0.22)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#172033] flex items-center gap-1.5 min-w-0">
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#8065C9] shrink-0" aria-label="Unread" />
                        )}
                        <span className="truncate">{n.title}</span>
                      </span>
                      <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-md bg-[#F1EDFF] border border-[#DED6F8] text-[#8065C9] shrink-0">
                        {n.channel}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 leading-relaxed">
                      {n.message}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] mt-3 pt-2 border-t border-[#F1F5F9]">
                    <span>{new Date(n.created_at).toLocaleDateString()}</span>
                    <span className={`font-semibold ${n.is_read ? 'text-[#64748B]' : 'text-[#8065C9]'}`}>
                      {n.is_read ? 'Read' : 'New'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
