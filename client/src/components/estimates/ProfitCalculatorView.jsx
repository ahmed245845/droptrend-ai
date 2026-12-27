import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fetchEstimatesApi, createEstimateApi, deleteEstimateApi } from '../../services/api.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import {
  CalculatorIcon,
  RefreshIcon,
  TrashIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  CheckIcon,
  AlertTriangleIcon,
  XIcon
} from '../common/Icons.jsx';

const CURRENCY_SYMBOLS = {
  USD: '$',
  PKR: 'Rs.',
  EUR: '€',
  GBP: '£'
};

export default function ProfitCalculatorView({ initialValues, onClearInitialValues }) {
  const { token, user } = useAuth();
  const toast = useToast();

  // Form state
  const [sellingPrice, setSellingPrice] = useState('49.99');
  const [productCost, setProductCost] = useState('12.50');
  const [shippingCost, setShippingCost] = useState('3.50');
  const [platformFees, setPlatformFees] = useState('3.50');
  const [adCost, setAdCost] = useState('8.00');
  const [otherCost, setOtherCost] = useState('1.00');
  const [currency, setCurrency] = useState('USD');

  // UI state
  const [estimates, setEstimates] = useState([]);
  const [loadingEstimates, setLoadingEstimates] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync initial values when preloaded from product discovery or supplier comparison
  useEffect(() => {
    if (initialValues) {
      if (initialValues.selling_price !== undefined) setSellingPrice(String(initialValues.selling_price));
      else if (initialValues.base_price !== undefined) setSellingPrice(String(initialValues.base_price));

      if (initialValues.product_cost !== undefined) setProductCost(String(initialValues.product_cost));
      else if (initialValues.min_acquisition_cost !== undefined) setProductCost(String(initialValues.min_acquisition_cost));

      if (initialValues.shipping_cost !== undefined) setShippingCost(String(initialValues.shipping_cost));
      if (initialValues.currency !== undefined) setCurrency(initialValues.currency);
    }
  }, [initialValues]);

  // Exact preserved calculation formulas
  const sp = parseFloat(sellingPrice) || 0;
  const pc = parseFloat(productCost) || 0;
  const sc = parseFloat(shippingCost) || 0;
  const pf = parseFloat(platformFees) || 0;
  const ac = parseFloat(adCost) || 0;
  const oc = parseFloat(otherCost) || 0;

  const totalCostNum = pc + sc + pf + ac + oc;
  const totalCost = totalCostNum.toFixed(2);
  const estimatedProfitNum = sp - parseFloat(totalCost);
  const estimatedProfit = estimatedProfitNum.toFixed(2);
  const profitMargin = sp > 0 ? (((sp - parseFloat(totalCost)) / sp) * 100).toFixed(2) : '0.00';
  const roiPct = totalCostNum > 0 ? ((estimatedProfitNum / totalCostNum) * 100).toFixed(1) : '0.0';
  const sym = CURRENCY_SYMBOLS[currency] || '$';

  // Inline validation messages
  const invalidSellingPrice = sellingPrice !== '' && sp <= 0;
  const negativeCost = pc < 0 || sc < 0 || pf < 0 || ac < 0 || oc < 0;

  // Cost breakdown segments for visual bar
  const costSegments = [
    { label: 'Product', value: pc, color: 'bg-[#2563EB]' },
    { label: 'Shipping', value: sc, color: 'bg-[#0D9488]' },
    { label: 'Platform Fees', value: pf, color: 'bg-[#F59E0B]' },
    { label: 'Advertising', value: ac, color: 'bg-[#64748B]' },
    { label: 'Other', value: oc, color: 'bg-[#94A3B8]' }
  ].filter((seg) => seg.value > 0);

  const loadEstimates = async () => {
    try {
      setLoadingEstimates(true);
      const res = await fetchEstimatesApi(token);
      setEstimates(res.data || []);
    } catch (err) {
      console.error('Failed to load estimates:', err.message);
    } finally {
      setLoadingEstimates(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadEstimates();
    }
  }, [token]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (sp <= 0) {
      toast.error('Selling price must be greater than zero.', 'Validation Error');
      return;
    }
    if (negativeCost) {
      toast.error('Cost fields cannot be negative.', 'Validation Error');
      return;
    }
    setSaving(true);

    try {
      await createEstimateApi(
        {
          product_id: initialValues?.id || null,
          selling_price: parseFloat(sellingPrice),
          product_cost: parseFloat(productCost),
          shipping_cost: parseFloat(shippingCost),
          platform_fees: parseFloat(platformFees),
          advertising_cost: parseFloat(adCost),
          other_costs: parseFloat(otherCost),
          currency
        },
        token
      );

      toast.success('Calculation successfully saved to your isolated portfolio!', 'Estimate Saved');
      await loadEstimates();
    } catch (err) {
      toast.error(err.message, 'Calculation Save Failed');
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!pendingDeleteId) return;
    setDeleting(true);
    try {
      await deleteEstimateApi(pendingDeleteId, token);
      setEstimates((prev) => prev.filter((e) => e.id !== pendingDeleteId));
      toast.success('Estimate deleted successfully from your portfolio.', 'Estimate Removed');
    } catch (err) {
      toast.error(`Delete failed: ${err.message}`, 'Delete Failed');
    } finally {
      setDeleting(false);
      setPendingDeleteId(null);
    }
  };

  const handleLoadEstimate = (est) => {
    if (est.selling_price) setSellingPrice(String(est.selling_price));
    if (est.product_cost) setProductCost(String(est.product_cost));
    if (est.shipping_cost !== undefined) setShippingCost(String(est.shipping_cost));
    if (est.platform_fees !== undefined) setPlatformFees(String(est.platform_fees));
    if (est.advertising_cost !== undefined) setAdCost(String(est.advertising_cost));
    if (est.other_costs !== undefined) setOtherCost(String(est.other_costs));
    if (est.currency) setCurrency(est.currency);
    toast.info(`Loaded calculation #${est.id} into editor!`, 'Calculation Loaded');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const marginNum = parseFloat(profitMargin);
  const isHealthy = marginNum >= 20;
  const isPositive = estimatedProfitNum >= 0;

  return (
    <div className="space-y-6">
      {/* Main Calculator Grid */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form Card */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#172033]">
                Unit Economics Inputs
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Enter your retail price and unit costs. Calculations update instantly.
              </p>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] self-start sm:self-auto">
              Account: {user?.name}
            </span>
          </div>

          {initialValues && (
            <div className="p-3.5 bg-[#EAF2FF] border border-[#BFDBFE] rounded-xl flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-[#2563EB] block">Preloaded Product</span>
                <span className="text-[#172033] font-medium truncate block">
                  {initialValues.title || (initialValues.id ? `Product #${initialValues.id}` : 'Custom Sourcing Data')}
                </span>
              </div>
              {onClearInitialValues && (
                <button
                  type="button"
                  onClick={onClearInitialValues}
                  aria-label="Clear preloaded product"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#475569] border border-[#BFDBFE] font-medium shrink-0"
                >
                  <XIcon className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Input Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Selling Price */}
            <div>
              <label htmlFor="calc-sp" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Selling Price <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
                  {sym}
                </span>
                <input
                  id="calc-sp"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className={`w-full bg-[#F8FAFC] border rounded-xl pl-10 pr-3 py-2.5 text-sm font-medium text-[#172033] tabular-nums focus:bg-white focus:outline-none focus:ring-2 transition ${
                    invalidSellingPrice
                      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                      : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                  }`}
                />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">
                {invalidSellingPrice ? (
                  <span className="text-[#DC2626] font-medium">Must be greater than 0.</span>
                ) : (
                  'Target retail price paid by customer.'
                )}
              </p>
            </div>

            {/* Currency Selector */}
            <div>
              <label htmlFor="calc-currency" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Currency
              </label>
              <select
                id="calc-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#172033] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
              >
                <option value="USD">USD ($) — US Dollar</option>
                <option value="PKR">PKR (Rs.) — Pakistani Rupee</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
              </select>
              <p className="text-[11px] text-[#64748B] mt-1">Applied consistently to saved estimates.</p>
            </div>

            {/* Product Cost */}
            <div>
              <label htmlFor="calc-pc" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Product Cost (Supplier) <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
                  {sym}
                </span>
                <input
                  id="calc-pc"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={productCost}
                  onChange={(e) => setProductCost(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-3 py-2.5 text-sm font-medium text-[#172033] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
                />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">Wholesale unit cost from supplier.</p>
            </div>

            {/* Shipping Cost */}
            <div>
              <label htmlFor="calc-sc" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Shipping Cost
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
                  {sym}
                </span>
                <input
                  id="calc-sc"
                  type="number"
                  step="0.01"
                  min="0"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-3 py-2.5 text-sm font-medium text-[#172033] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
                />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">Fulfillment &amp; freight per order.</p>
            </div>

            {/* Platform Fees */}
            <div>
              <label htmlFor="calc-pf" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Platform &amp; Payment Fees
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
                  {sym}
                </span>
                <input
                  id="calc-pf"
                  type="number"
                  step="0.01"
                  min="0"
                  value={platformFees}
                  onChange={(e) => setPlatformFees(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-3 py-2.5 text-sm font-medium text-[#172033] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
                />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">Shopify, Stripe, or marketplace fees.</p>
            </div>

            {/* Advertising Cost */}
            <div>
              <label htmlFor="calc-ac" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Advertising / CAC
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
                  {sym}
                </span>
                <input
                  id="calc-ac"
                  type="number"
                  step="0.01"
                  min="0"
                  value={adCost}
                  onChange={(e) => setAdCost(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-3 py-2.5 text-sm font-medium text-[#172033] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
                />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">Estimated ad cost per conversion.</p>
            </div>

            {/* Other Expenses */}
            <div className="sm:col-span-2">
              <label htmlFor="calc-oc" className="block text-xs font-semibold text-[#172033] mb-1.5">
                Other Expenses / Packaging
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
                  {sym}
                </span>
                <input
                  id="calc-oc"
                  type="number"
                  step="0.01"
                  min="0"
                  value={otherCost}
                  onChange={(e) => setOtherCost(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-3 py-2.5 text-sm font-medium text-[#172033] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
                />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">Custom inserts, duties, or returns reserve.</p>
            </div>
          </div>

          {negativeCost && (
            <div role="alert" className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#DC2626] flex items-center gap-2">
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>Cost values cannot be negative. Please enter 0 or higher.</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saving || sp <= 0 || negativeCost}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-6 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl font-semibold text-sm transition shadow-sm disabled:opacity-50"
            >
              <CalculatorIcon className="w-4 h-4" />
              <span>{saving ? 'Saving Estimate...' : 'Save Estimate'}</span>
            </button>
          </div>
        </div>

        {/* Right: Sticky Live Results Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <h3 className="font-display text-base font-bold text-[#172033]">
                Live Profit Summary
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  isHealthy
                    ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                    : isPositive
                    ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                    : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                }`}
              >
                {isPositive ? (
                  <TrendingUpIcon className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDownIcon className="w-3.5 h-3.5" />
                )}
                {isHealthy ? 'Healthy Margin' : isPositive ? 'Thin Margin' : 'Loss Warning'}
              </span>
            </div>

            {/* Hero Net Profit Highlight */}
            <div
              className={`p-5 rounded-2xl border text-center ${
                isHealthy
                  ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                  : isPositive
                  ? 'bg-[#FFFBEB] border-[#FDE68A]'
                  : 'bg-[#FEF2F2] border-[#FECACA]'
              }`}
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Estimated Net Profit / Unit
              </span>
              <div
                className={`font-display text-3xl sm:text-4xl font-extrabold tabular-nums mt-1 ${
                  isHealthy ? 'text-[#0F9F79]' : isPositive ? 'text-[#B45309]' : 'text-[#DC2626]'
                }`}
              >
                {currency} {estimatedProfit}
              </div>
              <div className="mt-3 pt-3 border-t border-black/5 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-medium text-[#64748B] block">Profit Margin</span>
                  <span
                    className={`text-lg font-bold tabular-nums ${
                      isHealthy ? 'text-[#0F9F79]' : isPositive ? 'text-[#B45309]' : 'text-[#DC2626]'
                    }`}
                  >
                    {profitMargin}%
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-[#64748B] block">Est. ROI</span>
                  <span className="text-lg font-bold text-[#172033] tabular-nums">{roiPct}%</span>
                </div>
              </div>
            </div>

            {/* Revenue vs Total Costs Breakdown */}
            <div className="space-y-2.5 text-sm tabular-nums">
              <div className="flex justify-between items-center text-[#172033]">
                <span className="text-[#64748B]">Selling Price</span>
                <span className="font-semibold">{currency} {sp.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-[#172033]">
                <span className="text-[#64748B]">Total Unit Cost</span>
                <span className="font-semibold text-[#DC2626]">- {currency} {totalCost}</span>
              </div>
              <div className="pt-2.5 border-t border-[#E2E8F0] flex justify-between items-center">
                <span className="font-semibold text-[#172033]">Net Profit</span>
                <span className={`font-bold ${isPositive ? 'text-[#0F9F79]' : 'text-[#DC2626]'}`}>
                  {currency} {estimatedProfit}
                </span>
              </div>
            </div>

            {/* Visual Cost Breakdown Bar */}
            {totalCostNum > 0 && (
              <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                <div className="flex justify-between text-xs font-semibold text-[#64748B]">
                  <span>Cost Breakdown</span>
                  <span className="tabular-nums">{currency} {totalCost}</span>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#F1F5F9]">
                  {costSegments.map((seg) => (
                    <div
                      key={seg.label}
                      style={{ width: `${(seg.value / totalCostNum) * 100}%` }}
                      className={`${seg.color} h-full`}
                      title={`${seg.label}: ${currency} ${seg.value.toFixed(2)}`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-[#64748B]">
                  {costSegments.map((seg) => (
                    <span key={seg.label} className="inline-flex items-center gap-1.5 tabular-nums">
                      <span className={`w-2 h-2 rounded-full ${seg.color}`} />
                      {seg.label}: {currency} {seg.value.toFixed(2)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </form>

      {/* Saved Estimates Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_1px_2px_rgba(23,32,51,0.04)] overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-base font-bold text-[#172033]">
                Saved Profit Estimates
              </h3>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE] tabular-nums">
                {estimates.length}
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Only estimates belonging to your account are displayed and editable.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0F9F79] border border-[#A7F3D0] tabular-nums">
              <CheckIcon className="w-3.5 h-3.5" />
              {estimates.filter((e) => parseFloat(e.estimated_profit) > 0).length} Profitable
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] tabular-nums">
              {estimates.filter((e) => parseFloat(e.estimated_profit) <= 0).length} Loss
            </span>
            <button
              type="button"
              onClick={loadEstimates}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 bg-white hover:bg-[#F1F5F9] text-[#172033] rounded-lg border border-[#E2E8F0] transition"
            >
              <RefreshIcon className={`w-3.5 h-3.5 text-[#64748B] ${loadingEstimates ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {loadingEstimates ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            <div className="w-6 h-6 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading saved estimates...
          </div>
        ) : estimates.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#172033]">No saved estimates yet</p>
            <p className="text-xs text-[#64748B]">
              Calculate a scenario above and click &ldquo;Save Estimate&rdquo; to store it.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8FAFC] text-[#64748B] text-[11px] font-semibold uppercase tracking-wider border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Selling Price</th>
                  <th className="py-3 px-4">Total Cost</th>
                  <th className="py-3 px-4">Net Profit</th>
                  <th className="py-3 px-4">Margin</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                {estimates.map((est) => {
                  const estProf = parseFloat(est.estimated_profit);
                  const estMargin = parseFloat(est.profit_margin);
                  return (
                    <tr key={est.id} className="hover:bg-[#F8FAFC] transition">
                      <td className="py-3 px-4 text-[#64748B] font-medium">#{est.id}</td>
                      <td className="py-3 px-4 font-semibold text-[#172033] max-w-xs truncate">
                        {est.product_title || 'Custom Estimate'}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#172033] whitespace-nowrap">
                        {est.currency} {est.selling_price}
                      </td>
                      <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                        {est.currency} {est.total_cost}
                      </td>
                      <td
                        className={`py-3 px-4 font-bold whitespace-nowrap ${
                          estProf >= 0 ? 'text-[#0F9F79]' : 'text-[#DC2626]'
                        }`}
                      >
                        {est.currency} {est.estimated_profit}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            estMargin >= 20
                              ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                              : estMargin >= 0
                              ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                              : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                          }`}
                        >
                          {est.profit_margin}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleLoadEstimate(est)}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#EAF2FF] hover:bg-[#DBEAFE] text-[#2563EB] transition"
                            title="Load values into calculator form"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(est.id)}
                            aria-label={`Delete estimate ${est.id}`}
                            className="p-1.5 text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg transition"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={pendingDeleteId !== null}
        title="Delete Profit Estimate"
        description={`Are you sure you want to permanently delete estimate #${pendingDeleteId}?`}
        confirmLabel="Delete Estimate"
        variant="danger"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
