import React, { useState, useEffect } from 'react';
import {
  fetchAiDescriptionApi,
  fetchAiSummaryApi,
  fetchAiProsConsApi,
  fetchAiRecommendationsApi,
  fetchAiExplainScoreApi
} from '../../services/api';
import { SparklesIcon, XIcon, CopyIcon, CheckIcon, AlertTriangleIcon } from '../common/Icons.jsx';

export default function ProductAiAnalysisModal({ product, token, onClose }) {
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(false);
  const [dataCache, setDataCache] = useState({});
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    loadTabContent(activeTab);
  }, [activeTab]);

  async function loadTabContent(tab) {
    if (dataCache[tab]) return;

    setLoading(true);
    setError(null);

    try {
      let result;
      if (tab === 'description') {
        result = await fetchAiDescriptionApi(product.id, token);
      } else if (tab === 'summary') {
        result = await fetchAiSummaryApi(product.id, token);
      } else if (tab === 'pros_cons') {
        result = await fetchAiProsConsApi(product.id, token);
      } else if (tab === 'recommendations') {
        result = await fetchAiRecommendationsApi(product.id, token);
      } else if (tab === 'explain_score') {
        result = await fetchAiExplainScoreApi(product.id, token);
      }

      setDataCache((prev) => ({ ...prev, [tab]: result.data }));
    } catch (err) {
      setError(err.message || 'Failed to fetch AI insights.');
    } finally {
      setLoading(false);
    }
  }

  const currentData = dataCache[activeTab];

  function copyText(text) {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[90vh] dt-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Light Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex justify-between items-start gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE]">
                <SparklesIcon className="w-3.5 h-3.5" />
                Gemini AI Engine
              </span>
              <span className="text-xs text-[#64748B] tabular-nums">Product #{product.id}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#172033] line-clamp-1">
              {product.title}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {product.category} &bull; Opportunity Score: <strong className="text-[#172033]">{product.opportunity_score}/100</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI analysis modal"
            className="text-[#64748B] hover:text-[#172033] p-2 rounded-lg hover:bg-[#E2E8F0]/70 transition shrink-0"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#E2E8F0] bg-white px-5 sm:px-6 gap-1 overflow-x-auto">
          {[
            { id: 'summary', label: 'Market Summary' },
            { id: 'description', label: 'Sales Copy' },
            { id: 'pros_cons', label: 'Pros & Cons' },
            { id: 'recommendations', label: 'Strategy' },
            { id: 'explain_score', label: 'Score Analysis' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#2563EB] border-t-transparent" />
              <p className="text-sm text-[#64748B] font-medium">Synthesizing intelligence with Gemini AI...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#DC2626] text-sm space-y-2.5">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                <span>AI Request Failed</span>
              </div>
              <p className="text-xs">{error}</p>
              <button
                type="button"
                onClick={() => loadTabContent(activeTab)}
                className="px-3.5 py-1.5 bg-[#DC2626] text-white rounded-lg text-xs font-semibold hover:bg-[#B91C1C] transition"
              >
                Retry Request
              </button>
            </div>
          )}

          {!loading && !error && currentData && (
            <div className="space-y-4">
              {/* Data Source Badge */}
              <div className="flex flex-wrap justify-between items-center gap-2 text-xs pb-3 border-b border-[#E2E8F0]">
                <span className="inline-flex items-center gap-1.5 text-[#64748B] font-medium">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      currentData.source === 'gemini_api_live' ? 'bg-[#0F9F79]' : 'bg-[#F59E0B]'
                    }`}
                  />
                  Mode: {currentData.source === 'gemini_api_live' ? 'Live Gemini 1.5' : 'Verified Domain Fallback'}
                </span>
                {currentData.fallback_reason && (
                  <span className="text-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 rounded-full border border-[#FDE68A] text-[11px]">
                    Reason: {currentData.fallback_reason}
                  </span>
                )}
              </div>

              {activeTab === 'summary' && (
                <div className="bg-[#F8FAFC] p-5 rounded-xl border border-[#E2E8F0] text-[#172033] whitespace-pre-line leading-relaxed text-sm">
                  {currentData.summary}
                </div>
              )}

              {activeTab === 'description' && (
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => copyText(currentData.description)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2563EB] bg-[#EAF2FF] hover:bg-[#DBEAFE] rounded-lg border border-[#BFDBFE] transition"
                    >
                      {copied ? <CheckIcon className="w-3.5 h-3.5" /> : <CopyIcon className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy Sales Copy'}
                    </button>
                  </div>
                  <div className="bg-[#F8FAFC] p-5 rounded-xl border border-[#E2E8F0] text-[#172033] whitespace-pre-line leading-relaxed text-sm">
                    {currentData.description}
                  </div>
                </div>
              )}

              {activeTab === 'pros_cons' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl">
                    <h4 className="font-display font-bold text-[#065F46] text-sm mb-3 flex items-center gap-1.5">
                      <CheckIcon className="w-4 h-4 text-[#0F9F79]" />
                      Key Advantages (Pros)
                    </h4>
                    <ul className="space-y-2 text-xs sm:text-sm text-[#065F46]">
                      {(currentData.analysis?.pros || []).map((pro, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#0F9F79] font-bold">•</span>
                          <span>{pro}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl">
                    <h4 className="font-display font-bold text-[#991B1B] text-sm mb-3 flex items-center gap-1.5">
                      <AlertTriangleIcon className="w-4 h-4 text-[#DC2626]" />
                      Risks &amp; Watchouts (Cons)
                    </h4>
                    <ul className="space-y-2 text-xs sm:text-sm text-[#991B1B]">
                      {(currentData.analysis?.cons || []).map((con, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#DC2626] font-bold">•</span>
                          <span>{con}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'recommendations' && (
                <div className="bg-[#F8FAFC] p-5 rounded-xl border border-[#E2E8F0] text-[#172033] whitespace-pre-line text-sm leading-relaxed">
                  {currentData.recommendations}
                </div>
              )}

              {activeTab === 'explain_score' && (
                <div className="space-y-4">
                  <div className="p-5 bg-[#EAF2FF]/60 border border-[#BFDBFE] rounded-xl text-sm text-[#172033] whitespace-pre-line leading-relaxed">
                    {currentData.explanation}
                  </div>

                  {currentData.score_analysis && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
                      <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                        <div className="text-[11px] text-[#64748B]">Overall Score</div>
                        <div className="text-lg font-bold text-[#2563EB] mt-0.5">{currentData.score_analysis.score} / 100</div>
                      </div>
                      <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                        <div className="text-[11px] text-[#64748B]">Grade</div>
                        <div className="text-lg font-bold text-[#172033] mt-0.5">{currentData.score_analysis.grade}</div>
                      </div>
                      <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                        <div className="text-[11px] text-[#64748B]">Search Demand</div>
                        <div className="text-lg font-bold text-[#172033] mt-0.5">
                          {currentData.score_analysis.breakdown?.search_volume?.score || 30} pts
                        </div>
                      </div>
                      <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                        <div className="text-[11px] text-[#64748B]">Trend Growth</div>
                        <div className="text-lg font-bold text-[#0F9F79] mt-0.5">
                          {currentData.score_analysis.breakdown?.growth_rate?.score || 30} pts
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#E2E8F0] rounded-xl text-xs font-semibold transition"
          >
            Close Insights
          </button>
        </div>
      </div>
    </div>
  );
}
