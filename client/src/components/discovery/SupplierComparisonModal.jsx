import { useState, useEffect } from 'react';
import { fetchSupplierComparisonApi } from '../../services/api.js';
import SupplierMapModal from '../maps/SupplierMapModal.jsx';
import { XIcon, MapPinIcon, StarIcon, AlertTriangleIcon, CalculatorIcon } from '../common/Icons.jsx';

export default function SupplierComparisonModal({ productId, onClose, onSelectOfferForCalculator }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('cost_asc');
  const [error, setError] = useState(null);
  const [mapSupplier, setMapSupplier] = useState(null);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !mapSupplier) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose, mapSupplier]);

  useEffect(() => {
    async function loadComparison() {
      try {
        setLoading(true);
        const res = await fetchSupplierComparisonApi(productId, sort);
        setData(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (productId) {
      loadComparison();
    }
  }, [productId, sort]);

  if (!productId) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E2E8F0] rounded-2xl max-w-5xl w-full shadow-2xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden dt-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] block">
              Supplier Comparison Matrix
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#172033] mt-0.5 leading-snug">
              {data?.product?.title || 'Comparing Suppliers...'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Compare landed unit cost, shipping speed, MOQ, and supplier ratings.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close supplier comparison modal"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#E2E8F0]/70 transition shrink-0"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#64748B]">Loading supplier comparison...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#DC2626] flex items-center gap-2">
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {/* Quick Highlights */}
              {data?.comparison_summary && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                  <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl">
                    <span className="text-xs font-medium text-[#047857] block">Best Total Cost</span>
                    <div className="text-xl font-bold text-[#0F9F79] mt-1">
                      ${data.comparison_summary.best_price_offer?.total_acquisition_cost || 'N/A'}
                    </div>
                    <span className="text-xs text-[#64748B] block truncate mt-0.5">
                      via {data.comparison_summary.best_price_offer?.supplier_name}
                    </span>
                  </div>

                  <div className="p-4 bg-[#EAF2FF] border border-[#BFDBFE] rounded-xl">
                    <span className="text-xs font-medium text-[#1D4ED8] block">Fastest Delivery</span>
                    <div className="text-xl font-bold text-[#2563EB] mt-1">
                      {data.comparison_summary.fastest_shipping_offer?.estimated_days} Days
                    </div>
                    <span className="text-xs text-[#64748B] block truncate mt-0.5">
                      via {data.comparison_summary.fastest_shipping_offer?.supplier_name}
                    </span>
                  </div>

                  <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl">
                    <span className="text-xs font-medium text-[#B45309] block">Highest Rated</span>
                    <div className="text-xl font-bold text-[#D97706] mt-1 inline-flex items-center gap-1">
                      <StarIcon className="w-4 h-4" filled />
                      {data.comparison_summary.highest_rated_supplier?.rating} / 5.0
                    </div>
                    <span className="text-xs text-[#64748B] block truncate mt-0.5">
                      {data.comparison_summary.highest_rated_supplier?.supplier_name}
                    </span>
                  </div>
                </div>
              )}

              {/* Sorting Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="text-[#64748B]">
                  Found <strong className="text-[#172033]">{data?.offers?.length || 0}</strong> verified supplier offers
                </span>
                <div className="flex items-center gap-2">
                  <label htmlFor="supplier-sort-select" className="text-[#64748B] font-medium">
                    Sort by:
                  </label>
                  <select
                    id="supplier-sort-select"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort supplier matrix"
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-1.5 text-[#172033] text-xs font-medium focus:bg-white focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="cost_asc">Total Cost: Lowest First</option>
                    <option value="cost_desc">Total Cost: Highest First</option>
                    <option value="days_asc">Fulfillment Speed: Fastest</option>
                    <option value="rating_desc">Rating: Highest First</option>
                    <option value="moq_asc">MOQ: Lowest First</option>
                  </select>
                </div>
              </div>

              {/* Matrix Table */}
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                  <thead className="bg-[#F8FAFC] text-[#64748B] text-[11px] font-semibold uppercase tracking-wider border-b border-[#E2E8F0]">
                    <tr>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Rating</th>
                      <th className="py-3 px-4">Unit</th>
                      <th className="py-3 px-4">Shipping</th>
                      <th className="py-3 px-4 text-[#2563EB]">Total Cost</th>
                      <th className="py-3 px-4">MOQ</th>
                      <th className="py-3 px-4">Delivery</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {data?.offers?.map((offer) => (
                      <tr key={offer.offer_id} className="hover:bg-[#F8FAFC] transition">
                        <td className="py-3 px-4 font-semibold text-[#172033]">
                          {offer.supplier_name}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setMapSupplier({ id: offer.supplier_id, name: offer.supplier_name })}
                            className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#2563EB] transition text-xs font-medium"
                            title="View on OpenStreetMap"
                          >
                            <MapPinIcon className="w-3.5 h-3.5" />
                            <span>{offer.city ? `${offer.city}, ` : ''}{offer.country}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 text-[#D97706] font-semibold">
                            <StarIcon className="w-3.5 h-3.5" filled />
                            {offer.rating}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#172033]">${offer.unit_price}</td>
                        <td className="py-3 px-4 text-[#64748B]">${offer.shipping_cost}</td>
                        <td className="py-3 px-4 font-bold text-[#0F9F79]">
                          ${offer.total_acquisition_cost}
                        </td>
                        <td className="py-3 px-4 text-[#475569]">{offer.moq} pcs</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
                              offer.estimated_days <= 5
                                ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
                                : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]'
                            }`}
                          >
                            {offer.estimated_days} days
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setMapSupplier({ id: offer.supplier_id, name: offer.supplier_name })}
                              title="View supplier on map"
                              aria-label={`View map for ${offer.supplier_name}`}
                              className="p-1.5 text-[#64748B] hover:text-[#2563EB] bg-white hover:bg-[#EAF2FF] rounded-lg border border-[#E2E8F0] transition"
                            >
                              <MapPinIcon className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectOfferForCalculator(offer, data.product);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#EAF2FF] hover:bg-[#DBEAFE] text-[#2563EB] border border-[#BFDBFE] rounded-lg text-xs font-semibold transition"
                            >
                              <CalculatorIcon className="w-3.5 h-3.5" />
                              <span>Calculate</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-xs text-[#64748B]">
          <span>DropTrend AI &bull; Normalized landed acquisition pricing</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#E2E8F0] rounded-xl font-semibold transition"
          >
            Close Matrix
          </button>
        </div>
      </div>

      {mapSupplier && (
        <SupplierMapModal
          supplierId={mapSupplier.id}
          supplierName={mapSupplier.name}
          onClose={() => setMapSupplier(null)}
        />
      )}
    </div>
  );
}
