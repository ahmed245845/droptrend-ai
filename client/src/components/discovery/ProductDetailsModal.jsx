import { useState, useEffect } from 'react';
import { fetchProductByIdApi, fetchProductTrendsApi } from '../../services/api.js';
import OpportunityScoreBadge from './OpportunityScoreBadge.jsx';
import {
  XIcon,
  ExternalLinkIcon,
  TrendingUpIcon,
  BookmarkIcon,
  CalculatorIcon,
  ArrowRightIcon,
  AlertTriangleIcon
} from '../common/Icons.jsx';

export default function ProductDetailsModal({ productId, onClose, onOpenCalculator, onCompareSuppliers, onSave, isSaved }) {
  const [product, setProduct] = useState(null);
  const [trendsData, setTrendsData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'trends'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    async function loadDetails() {
      try {
        setLoading(true);
        setError(null);
        const [prodRes, trendsRes] = await Promise.all([
          fetchProductByIdApi(productId),
          fetchProductTrendsApi(productId).catch(() => ({ data: [] }))
        ]);
        setProduct(prodRes.data);
        setTrendsData(trendsRes.trends || trendsRes.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (productId) {
      loadDetails();
    }
  }, [productId]);

  if (!productId) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E2E8F0] rounded-2xl max-w-3xl w-full shadow-2xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden dt-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F0] flex items-start justify-between gap-3 bg-[#F8FAFC]">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE]">
                {product?.category || 'Product'}
              </span>
              {product?.opportunity_score && (
                <OpportunityScoreBadge score={product.opportunity_score} />
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#172033] leading-snug">
              {product?.title || 'Loading Product Details...'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details modal"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#E2E8F0]/70 transition shrink-0"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 sm:px-6 border-b border-[#E2E8F0] bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition ${
              activeTab === 'overview'
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Overview &amp; Telemetry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('trends')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition inline-flex items-center gap-1.5 ${
              activeTab === 'trends'
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-[#64748B] hover:text-[#172033]'
            }`}
          >
            <TrendingUpIcon className="w-4 h-4" />
            <span>Trend History</span>
            {trendsData && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] tabular-nums">
                {trendsData.length}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#64748B]">Fetching product telemetry and supplier records...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626] flex items-center gap-2">
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : activeTab === 'overview' ? (
            <>
              {/* Description */}
              <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Product Summary
                </span>
                <p className="text-sm text-[#172033] leading-relaxed">
                  {product.description || 'No description provided.'}
                </p>
              </div>

              {/* Opportunity Scoring Engine Breakdown */}
              {product.opportunity_analysis && (
                <div className="p-4 bg-white border border-[#E2E8F0] rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                      Opportunity Score Breakdown
                    </span>
                    <span className="text-xs text-[#64748B]">
                      Grade <strong className="text-[#172033]">{product.opportunity_analysis.grade}</strong> ({product.opportunity_analysis.potential})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                    {Object.entries(product.opportunity_analysis.breakdown).map(([key, item]) => (
                      <div key={key} className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                        <span className="text-[11px] text-[#64748B] block truncate">{item.label}</span>
                        <div className="text-lg font-bold text-[#172033] mt-1">{item.value}<span className="text-xs font-normal text-[#64748B]">/100</span></div>
                        <div className="mt-1.5 h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                          <div
                            style={{ width: `${Math.min(100, item.value)}%` }}
                            className="h-full bg-[#2563EB] rounded-full"
                          />
                        </div>
                        <span className="text-[10px] text-[#64748B] block mt-1">Weight: {item.weight}</span>
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] text-[#64748B] italic">
                    {product.opportunity_analysis.sampleDataNotice}
                  </p>
                </div>
              )}

              {/* Market Telemetry Row */}
              {product.latest_trend && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                  <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                    <span className="text-xs text-[#64748B] block">Monthly Search Volume</span>
                    <div className="text-lg font-bold text-[#172033] mt-1">
                      {product.latest_trend.search_volume.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl">
                    <span className="text-xs text-[#047857] block">Trend Growth Rate</span>
                    <div className="text-lg font-bold text-[#0F9F79] mt-1">
                      +{product.latest_trend.growth_rate}%
                    </div>
                  </div>
                  <div className="p-4 bg-[#EAF2FF] border border-[#BFDBFE] rounded-xl">
                    <span className="text-xs text-[#1D4ED8] block">Customer Sentiment</span>
                    <div className="text-lg font-bold text-[#2563EB] mt-1">
                      {(product.latest_trend.sentiment_score * 100).toFixed(0)}% Positive
                    </div>
                  </div>
                </div>
              )}

              {/* External Sourcing Channels */}
              <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">
                  Identified Sourcing Channels
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.sources?.map((s) => (
                    <a
                      key={s.id}
                      href={s.source_url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#EAF2FF] border border-[#E2E8F0] hover:border-[#BFDBFE] rounded-lg text-xs font-medium text-[#172033] hover:text-[#2563EB] transition"
                    >
                      <ExternalLinkIcon className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>{s.provider}</span>
                      <span className="text-[#94A3B8] text-[11px]">({s.external_id})</span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Supplier Economics Preview */}
              <div className="p-4 bg-[#EAF2FF]/60 border border-[#BFDBFE] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] block">
                    Supplier Acquisition Economics
                  </span>
                  <div className="text-xs sm:text-sm text-[#172033] mt-1 tabular-nums">
                    <strong>{product.supplier_summary?.total_offers || 0}</strong> offers &bull; Lowest:{' '}
                    <strong className="text-[#0F9F79]">
                      ${product.supplier_summary?.lowest_acquisition_cost || 'N/A'}
                    </strong>{' '}
                    &bull; Fastest: {product.supplier_summary?.fastest_days || 'N/A'} days
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCompareSuppliers(product.id);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#F8FAFC] border border-[#BFDBFE] text-[#2563EB] rounded-lg font-semibold text-xs transition shrink-0"
                >
                  <span>Compare Suppliers</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                <h4 className="font-display text-sm font-bold text-[#172033]">Trend Metric Snapshots</h4>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Historical telemetry points recorded for this product.
                </p>
              </div>

              {trendsData.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-[#CBD5E1] rounded-xl text-sm text-[#64748B]">
                  No historical trend snapshots recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                  <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                    <thead className="bg-[#F8FAFC] text-[#64748B] text-[11px] font-semibold uppercase tracking-wider border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-3 px-4">Snapshot Date</th>
                        <th className="py-3 px-4">Search Volume</th>
                        <th className="py-3 px-4">Growth Rate</th>
                        <th className="py-3 px-4">Sentiment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {trendsData.map((t, idx) => (
                        <tr key={t.id || idx} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 text-[#64748B]">
                            {new Date(t.measured_at || t.recorded_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#172033]">
                            {Number(t.search_volume).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-[#0F9F79] font-bold">
                            +{t.growth_rate}%
                          </td>
                          <td className="py-3 px-4 text-[#2563EB] font-semibold">
                            {(Number(t.sentiment_score) * 100).toFixed(0)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => product && onSave(product.id)}
            disabled={isSaved || !product}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition border ${
              isSaved
                ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                : 'bg-white hover:bg-[#FFFBEB] text-[#172033] hover:text-[#D97706] border-[#E2E8F0] hover:border-[#FDE68A]'
            }`}
          >
            <BookmarkIcon className="w-3.5 h-3.5" filled={isSaved} />
            <span>{isSaved ? 'Saved in Portfolio' : 'Save Product'}</span>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!product}
              onClick={() => {
                onClose();
                onOpenCalculator(product);
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition shadow-sm"
            >
              <CalculatorIcon className="w-3.5 h-3.5" />
              <span>Calculate Profit</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] rounded-xl text-xs font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
