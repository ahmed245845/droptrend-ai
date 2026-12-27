import React, { useState, useEffect } from 'react';
import { fetchPricingPlansApi, fetchUserSubscriptionApi, createCheckoutSessionApi } from '../../services/api';
import { CrownIcon, XIcon, CheckIcon, AlertTriangleIcon } from '../common/Icons.jsx';

export default function PricingPlansModal({ token, onClose, onSubscriptionUpdated }) {
  const [plans, setPlans] = useState([]);
  const [userSub, setUserSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscribingCode, setSubscribingCode] = useState(null);
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    loadPricingData();
  }, [token]);

  async function loadPricingData() {
    setLoading(true);
    setError(null);
    try {
      const [plansRes, subRes] = await Promise.all([
        fetchPricingPlansApi(),
        token ? fetchUserSubscriptionApi(token) : Promise.resolve({ data: null })
      ]);
      setPlans(plansRes.data || []);
      setUserSub(subRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load subscription tiers');
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckout(planCode) {
    setSubscribingCode(planCode);
    setError(null);
    try {
      const session = await createCheckoutSessionApi(planCode, token);
      setCheckoutResult(session.data);
      if (onSubscriptionUpdated) {
        onSubscriptionUpdated();
      }
    } catch (err) {
      setError(err.message || 'Checkout failed');
    } finally {
      setSubscribingCode(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[90vh] dt-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Light Header */}
        <div className="px-5 sm:px-6 py-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex justify-between items-start gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE]">
                <CrownIcon className="w-3.5 h-3.5" />
                Merchant Subscriptions
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#ECFDF5] text-[#0F9F79] border border-[#A7F3D0]">
                Sandbox Mode
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#172033]">
              Upgrade Your Research Plan
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Unlock expanded AI analysis, supplier comparison matrices, and real-time alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pricing modal"
            className="text-[#64748B] hover:text-[#172033] p-2 rounded-lg hover:bg-[#E2E8F0]/70 transition shrink-0"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#2563EB] border-t-transparent" />
              <p className="text-sm text-[#64748B] font-medium">Loading pricing plans...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#DC2626] text-sm flex items-center gap-2">
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {checkoutResult && (
            <div className="p-5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-white border border-[#A7F3D0] text-[#0F9F79] flex items-center justify-center shrink-0">
                <CheckIcon className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display font-bold text-[#065F46] text-sm">Sandbox Checkout Initiated</h4>
                <p className="text-xs text-[#047857]">
                  Reference: <span className="font-mono font-semibold">{checkoutResult.transaction_ref}</span>
                </p>
                <p className="text-xs text-[#047857]">
                  Plan: <span className="font-semibold">{checkoutResult.plan.name}</span> (${checkoutResult.plan.price} / mo)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutResult(null);
                    loadPricingData();
                  }}
                  className="mt-2 px-3.5 py-1.5 bg-[#0F9F79] text-white rounded-lg text-xs font-semibold hover:bg-[#0B8565] transition"
                >
                  Return to Plans
                </button>
              </div>
            </div>
          )}

          {!loading && plans.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {plans.map((p) => {
                const isCurrent = userSub?.plan?.code === p.code && userSub?.has_active_subscription;
                const isPro = p.code === 'pro_seller';

                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-6 flex flex-col justify-between transition-all relative ${
                      isPro
                        ? 'border-[#2563EB] bg-[#EAF2FF]/25 ring-2 ring-[#2563EB]/20 shadow-md'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] shadow-sm'
                    }`}
                  >
                    {isPro && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-[#2563EB] text-white text-[11px] font-bold rounded-full uppercase tracking-wider shadow-sm whitespace-nowrap">
                        Most Popular
                      </span>
                    )}

                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-display font-bold text-lg text-[#172033]">{p.name}</h3>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#ECFDF5] text-[#0F9F79] border border-[#A7F3D0] shrink-0">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">{p.description}</p>

                      <div className="mt-5 mb-6 tabular-nums">
                        <span className="font-display text-3xl font-extrabold text-[#172033]">${p.price}</span>
                        <span className="text-xs text-[#64748B] font-medium"> / {p.interval_type || 'month'}</span>
                      </div>

                      <ul className="space-y-2.5 text-xs text-[#475569]">
                        {(p.features || []).map((feat, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckIcon className="w-4 h-4 text-[#0F9F79] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
                      {isCurrent ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#64748B] bg-[#F1F5F9] cursor-not-allowed"
                        >
                          Active Subscription
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCheckout(p.code)}
                          disabled={subscribingCode === p.code}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition shadow-sm ${
                            isPro
                              ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                              : 'bg-white text-[#172033] border border-[#E2E8F0] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          {subscribingCode === p.code ? 'Preparing Checkout...' : `Select ${p.name}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap justify-between items-center gap-2 text-xs text-[#64748B]">
          <span>Sandbox test mode active. No real charges are processed.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#E2E8F0] rounded-xl font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
