import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fetchSavedProductsApi, deleteSavedProductApi, batchDeleteSavedProductsApi } from '../../services/api.js';
import OpportunityScoreBadge from './OpportunityScoreBadge.jsx';
import ProductAiAnalysisModal from '../ai/ProductAiAnalysisModal.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import {
  getCategoryVisual,
  SearchIcon,
  XIcon,
  RefreshIcon,
  TrashIcon,
  CalculatorIcon,
  SparklesIcon,
  EyeIcon,
  BookmarkIcon,
  GridIcon,
  ListIcon,
  AlertTriangleIcon
} from '../common/Icons.jsx';

export default function SavedProductsView({ onSelectProduct, onOpenCalculator }) {
  const { token, user } = useAuth();
  const toast = useToast();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Client-side search, filter & view mode
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Batch delete state
  const [selectedSavedIds, setSelectedSavedIds] = useState(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [aiProduct, setAiProduct] = useState(null);

  // Accessible Confirmation Modal state
  const [confirmState, setConfirmState] = useState(null); // { type: 'single' | 'batch', id?: number }

  const loadBookmarks = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchSavedProductsApi(token);
      setBookmarks(res.data || []);
      setSelectedSavedIds(new Set());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadBookmarks();
    }
  }, [token]);

  const categories = useMemo(() => {
    return Array.from(new Set(bookmarks.map((b) => b.category).filter(Boolean))).sort();
  }, [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookmarks.filter((b) => {
      const matchesCat = !categoryFilter || b.category === categoryFilter;
      const matchesQuery =
        !q ||
        (b.title && b.title.toLowerCase().includes(q)) ||
        (b.category && b.category.toLowerCase().includes(q)) ||
        (b.notes && b.notes.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [bookmarks, searchQuery, categoryFilter]);

  const executeConfirmedDelete = async () => {
    if (!confirmState) return;

    if (confirmState.type === 'single') {
      const id = confirmState.id;
      setBatchDeleting(true);
      try {
        await deleteSavedProductApi(id, token);
        setBookmarks((prev) => prev.filter((b) => b.id !== id));
        setSelectedSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        toast.success('Product removed from portfolio.', 'Bookmark Removed');
      } catch (err) {
        toast.error(`Failed to remove bookmark: ${err.message}`, 'Removal Failed');
      } finally {
        setBatchDeleting(false);
        setConfirmState(null);
      }
      return;
    }

    if (confirmState.type === 'batch') {
      const idsArray = Array.from(selectedSavedIds);
      setBatchDeleting(true);
      try {
        const res = await batchDeleteSavedProductsApi(idsArray, token);
        setBookmarks((prev) => prev.filter((b) => !selectedSavedIds.has(b.id)));
        toast.success(
          `Batch removed ${res.data?.deleted_count || idsArray.length} items from your portfolio.`,
          'Batch Removal Complete'
        );
        setSelectedSavedIds(new Set());
      } catch (err) {
        toast.error(err.message || 'Batch delete failed', 'Batch Delete Failed');
      } finally {
        setBatchDeleting(false);
        setConfirmState(null);
      }
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedSavedIds.size === filteredBookmarks.length && filteredBookmarks.length > 0) {
      setSelectedSavedIds(new Set());
    } else {
      setSelectedSavedIds(new Set(filteredBookmarks.map((b) => b.id)));
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-lg font-bold text-[#172033]">
                Saved Products Portfolio
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#2563EB] border border-[#BFDBFE] tabular-nums">
                {bookmarks.length} Saved
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Private research portfolio isolated for <strong className="text-[#172033]">{user?.name}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Grid / Table Toggle */}
            <div className="inline-flex p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid card view"
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'grid' ? 'bg-white text-[#2563EB] shadow-sm' : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                <GridIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table list view"
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'table' ? 'bg-white text-[#2563EB] shadow-sm' : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>

            {filteredBookmarks.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-xs font-medium px-3 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] rounded-lg border border-[#E2E8F0] transition"
              >
                {selectedSavedIds.size === filteredBookmarks.length ? 'Deselect All' : 'Select All'}
              </button>
            )}

            <button
              type="button"
              onClick={loadBookmarks}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] rounded-lg border border-[#E2E8F0] transition disabled:opacity-60"
            >
              <RefreshIcon className={`w-3.5 h-3.5 text-[#64748B] ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved products by name, category, or notes..."
              aria-label="Search saved products"
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-9 py-2 text-sm text-[#172033] placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear saved search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#172033]"
              >
                <XIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter saved products by category"
            className="sm:w-56 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm text-[#172033] focus:bg-white focus:outline-none focus:border-[#2563EB] transition"
          >
            <option value="">All Categories ({categories.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Batch Removal Toolbar */}
      {selectedSavedIds.size > 0 && (
        <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="text-[#172033] font-medium">
            <strong className="text-[#DC2626] tabular-nums">{selectedSavedIds.size}</strong> saved item(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmState({ type: 'batch' })}
              disabled={batchDeleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition"
            >
              <TrashIcon className="w-3.5 h-3.5" />
              <span>Remove Selected ({selectedSavedIds.size})</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedSavedIds(new Set())}
              className="px-3 py-1.5 bg-white hover:bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] rounded-lg text-xs font-medium transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-[16/9] bg-[#F1F5F9]" />
              <div className="p-4 space-y-3">
                <div className="h-4 w-3/4 bg-[#F1F5F9] rounded" />
                <div className="h-12 bg-[#F8FAFC] rounded-xl" />
                <div className="h-8 bg-[#F1F5F9] rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="p-5 bg-[#FEF2F2] border border-[#FECACA] rounded-2xl text-sm text-[#DC2626] flex items-center gap-2.5"
        >
          <AlertTriangleIcon className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : filteredBookmarks.length === 0 ? (
        <div className="bg-white text-center py-20 px-6 border border-dashed border-[#CBD5E1] rounded-2xl space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF2FF] text-[#2563EB] mx-auto flex items-center justify-center">
            <BookmarkIcon className="w-6 h-6" />
          </div>
          <h3 className="font-display text-base font-bold text-[#172033]">
            {bookmarks.length === 0
              ? 'No saved products yet'
              : 'No saved products match your filter'}
          </h3>
          <p className="text-sm text-[#64748B] max-w-sm mx-auto">
            {bookmarks.length === 0
              ? 'Explore Product Discovery, review supplier acquisition costs, and bookmark winning candidates.'
              : 'Clear your search or category filter to view all bookmarked products.'}
          </p>
          {(searchQuery || categoryFilter) && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setCategoryFilter(''); }}
              className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-semibold transition"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBookmarks.map((b) => {
            const isSelected = selectedSavedIds.has(b.id);
            const visual = getCategoryVisual(b.category);
            const retailPrice = parseFloat(b.base_price) || 0;
            const supplyCost = b.min_acquisition_cost != null ? parseFloat(b.min_acquisition_cost) : null;
            const estSpread = supplyCost !== null ? retailPrice - supplyCost : null;

            return (
              <article
                key={b.id}
                className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-[#DC2626] ring-2 ring-[#DC2626]/15 shadow-md'
                    : 'border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-md'
                }`}
              >
                <div>
                  {/* Visual Thumbnail Header */}
                  <div
                    onClick={() => onSelectProduct({ id: b.product_id, title: b.title })}
                    className={`relative aspect-[16/9] ${visual.bg} flex items-center justify-center border-b border-[#E2E8F0] cursor-pointer`}
                  >
                    <div
                      className="absolute top-3 left-3 z-10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(b.id)}
                        aria-label={`Select ${b.title} for removal`}
                        className="w-4 h-4 rounded border-[#CBD5E1] accent-[#DC2626] bg-white cursor-pointer"
                      />
                    </div>
                    <div className="absolute top-3 right-3 bg-white/95 rounded-full shadow-sm">
                      <OpportunityScoreBadge score={b.opportunity_score} />
                    </div>
                    <div className={`${visual.iconColor} opacity-80`}>{visual.icon}</div>
                    <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 border border-[#A7F3D0] text-[#0F9F79] text-[11px] font-semibold shadow-sm">
                      <BookmarkIcon className="w-3 h-3" filled />
                      Saved
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-3">
                    <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${visual.tagBg}`}>
                      {b.category}
                    </span>

                    <h3
                      onClick={() => onSelectProduct({ id: b.product_id, title: b.title })}
                      className="font-display text-sm font-bold text-[#172033] hover:text-[#2563EB] cursor-pointer transition line-clamp-2 leading-snug"
                    >
                      {b.title}
                    </h3>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F1F5F9] tabular-nums">
                      <div>
                        <span className="text-[11px] text-[#64748B] block">Retail</span>
                        <span className="text-xs font-bold text-[#172033]">${retailPrice.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#64748B] block">Supply</span>
                        <span className="text-xs font-bold text-[#0F9F79]">
                          {supplyCost !== null ? `$${supplyCost.toFixed(2)}` : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#64748B] block">Spread</span>
                        <span className={`text-xs font-bold ${estSpread !== null && estSpread >= 0 ? 'text-[#2563EB]' : 'text-[#DC2626]'}`}>
                          {estSpread !== null ? `$${estSpread.toFixed(2)}` : '—'}
                        </span>
                      </div>
                    </div>

                    {b.notes && (
                      <div className="px-3 py-2 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs text-[#64748B] italic line-clamp-2">
                        &ldquo;{b.notes}&rdquo;
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-[#F1F5F9] flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectProduct({ id: b.product_id, title: b.title })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#172033] rounded-lg text-xs font-semibold transition"
                  >
                    <EyeIcon className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Inspect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAiProduct({
                        id: b.product_id,
                        title: b.title,
                        category: b.category,
                        base_price: b.base_price,
                        opportunity_score: b.opportunity_score
                      })
                    }
                    title="Run Gemini AI Analysis"
                    aria-label={`Analyze ${b.title} with Gemini AI`}
                    className="p-2 bg-[#EAF2FF] hover:bg-[#DBEAFE] text-[#2563EB] rounded-lg border border-[#BFDBFE] transition"
                  >
                    <SparklesIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCalculator({
                        id: b.product_id,
                        title: b.title,
                        base_price: b.base_price,
                        min_acquisition_cost: b.min_acquisition_cost
                      })
                    }
                    title="Open in Profit Calculator"
                    aria-label={`Calculate profit for ${b.title}`}
                    className="p-2 bg-white hover:bg-[#F1F5F9] text-[#475569] hover:text-[#2563EB] rounded-lg border border-[#E2E8F0] transition"
                  >
                    <CalculatorIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmState({ type: 'single', id: b.id })}
                    title="Remove from saved products"
                    aria-label={`Remove ${b.title} from saved products`}
                    className="p-2 text-[#DC2626] bg-white hover:bg-[#FEF2F2] rounded-lg border border-[#E2E8F0] hover:border-[#FECACA] transition"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Clean Responsive Table View */
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8FAFC] text-[#64748B] text-[11px] font-semibold uppercase tracking-wider border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={filteredBookmarks.length > 0 && selectedSavedIds.size === filteredBookmarks.length}
                      onChange={handleSelectAll}
                      aria-label="Select all visible saved products"
                      className="w-4 h-4 rounded border-[#CBD5E1] accent-[#DC2626]"
                    />
                  </th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Retail</th>
                  <th className="py-3 px-4">Supply Cost</th>
                  <th className="py-3 px-4">Spread</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredBookmarks.map((b) => {
                  const retailPrice = parseFloat(b.base_price) || 0;
                  const supplyCost = b.min_acquisition_cost != null ? parseFloat(b.min_acquisition_cost) : null;
                  const estSpread = supplyCost !== null ? retailPrice - supplyCost : null;
                  return (
                    <tr key={b.id} className="hover:bg-[#F8FAFC] transition">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedSavedIds.has(b.id)}
                          onChange={() => handleToggleSelect(b.id)}
                          aria-label={`Select ${b.title}`}
                          className="w-4 h-4 rounded border-[#CBD5E1] accent-[#DC2626]"
                        />
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <button
                          type="button"
                          onClick={() => onSelectProduct({ id: b.product_id, title: b.title })}
                          className="font-semibold text-[#172033] hover:text-[#2563EB] text-left truncate block max-w-full"
                        >
                          {b.title}
                        </button>
                        {b.notes && <span className="text-[11px] text-[#64748B] truncate block">{b.notes}</span>}
                      </td>
                      <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">{b.category}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <OpportunityScoreBadge score={b.opportunity_score} />
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#172033] tabular-nums whitespace-nowrap">
                        ${retailPrice.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F9F79] tabular-nums whitespace-nowrap">
                        {supplyCost !== null ? `$${supplyCost.toFixed(2)}` : 'N/A'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
                        {estSpread !== null ? `$${estSpread.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCalculator({
                                id: b.product_id,
                                title: b.title,
                                base_price: b.base_price,
                                min_acquisition_cost: b.min_acquisition_cost
                              })
                            }
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#EAF2FF] text-[#2563EB] hover:bg-[#DBEAFE] transition"
                          >
                            Calculate
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmState({ type: 'single', id: b.id })}
                            aria-label={`Remove ${b.title}`}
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
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'batch'
            ? `Remove ${selectedSavedIds.size} Saved Products`
            : 'Remove Saved Product'
        }
        description={
          confirmState?.type === 'batch'
            ? `Are you sure you want to remove ${selectedSavedIds.size} selected product(s) from your saved portfolio?`
            : 'Are you sure you want to remove this product from your saved portfolio?'
        }
        confirmLabel="Remove"
        variant="danger"
        loading={batchDeleting}
        onConfirm={executeConfirmedDelete}
        onCancel={() => setConfirmState(null)}
      />

      {/* Gemini AI Modal */}
      {aiProduct && (
        <ProductAiAnalysisModal
          product={aiProduct}
          token={token}
          onClose={() => setAiProduct(null)}
        />
      )}
    </div>
  );
}
