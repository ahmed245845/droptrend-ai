import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  fetchProductsApi,
  saveProductApi,
  fetchSavedProductsApi,
  batchSaveProductsApi,
  enqueueJobApi
} from '../../services/api.js';
import ProductFilters from './ProductFilters.jsx';
import ProductCard from './ProductCard.jsx';
import ProductDetailsModal from './ProductDetailsModal.jsx';
import SupplierComparisonModal from './SupplierComparisonModal.jsx';
import ProductAiAnalysisModal from '../ai/ProductAiAnalysisModal.jsx';
import {
  BookmarkIcon,
  SparklesIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CompassIcon,
  AlertTriangleIcon
} from '../common/Icons.jsx';

export default function ProductDiscoveryView({ onOpenCalculatorWithProduct }) {
  const { token } = useAuth();
  const toast = useToast();

  // Filters state
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minScore, setMinScore] = useState('');
  const [sort, setSort] = useState('score_desc');
  const [page, setPage] = useState(1);

  // Data state
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Batch Selection state
  const [selectedProductIds, setSelectedProductIds] = useState(new Set());
  const [batchActionLoading, setBatchActionLoading] = useState(false);

  // Modals state
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [comparingProductId, setComparingProductId] = useState(null);
  const [aiModalProduct, setAiModalProduct] = useState(null);
  const [savedProductIds, setSavedProductIds] = useState(new Set());

  const loadSavedIds = async () => {
    if (!token) return;
    try {
      const res = await fetchSavedProductsApi(token);
      const ids = new Set((res.data || []).map((b) => b.product_id));
      setSavedProductIds(ids);
    } catch {
      // Ignored
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchProductsApi({
        q: search,
        category,
        minPrice,
        maxPrice,
        minScore,
        sort,
        page,
        limit: 12
      });
      setProducts(res.data || []);
      setCategories(res.categories || []);
      setPagination(res.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [search, category, minPrice, maxPrice, minScore, sort, page]);

  useEffect(() => {
    loadSavedIds();
  }, [token]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setMinScore('');
    setSort('score_desc');
    setPage(1);
    setSelectedProductIds(new Set());
  };

  const handleSave = async (productId) => {
    if (!token) {
      toast.warning('Please log in to bookmark products.', 'Authentication Required');
      return;
    }
    try {
      await saveProductApi(productId, 'Saved from Discovery Catalog', token);
      setSavedProductIds((prev) => new Set([...prev, productId]));
      toast.success(`Product #${productId} added to your Saved Portfolio!`, 'Product Bookmarked');
    } catch (err) {
      toast.error(err.message, 'Bookmark Failed');
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllOnPage = () => {
    if (selectedProductIds.size === products.length && products.length > 0) {
      setSelectedProductIds(new Set());
    } else {
      setSelectedProductIds(new Set(products.map((p) => p.id)));
    }
  };

  const handleBatchSave = async () => {
    if (!token) {
      toast.warning('Please log in to save products.', 'Authentication Required');
      return;
    }
    if (selectedProductIds.size === 0) return;

    setBatchActionLoading(true);
    try {
      const idsArray = Array.from(selectedProductIds);
      const res = await batchSaveProductsApi(idsArray, 'Batch saved from catalog', token);
      setSavedProductIds((prev) => new Set([...prev, ...(res.data?.saved_ids || [])]));
      toast.success(
        `Batch saved: ${res.data?.saved_count || 0} saved, ${res.data?.skipped_count || 0} skipped.`,
        'Batch Portfolio Update'
      );
      setSelectedProductIds(new Set());
    } catch (err) {
      toast.error(err.message || 'Batch save failed', 'Batch Save Error');
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleBatchAiQueue = async () => {
    if (!token) {
      toast.warning('Please log in to trigger background AI analysis.', 'Authentication Required');
      return;
    }
    if (selectedProductIds.size === 0) return;

    setBatchActionLoading(true);
    try {
      const idsArray = Array.from(selectedProductIds);
      const res = await enqueueJobApi('ai_batch_analysis', { product_ids: idsArray }, null, token);
      toast.info(
        `Background AI analysis enqueued for ${idsArray.length} products (Job #${res.job?.id || 'queued'}).`,
        'Job Enqueued'
      );
      setSelectedProductIds(new Set());
    } catch (err) {
      toast.error(err.message || 'Failed to enqueue background job', 'Job Queue Error');
    } finally {
      setBatchActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters Toolbar */}
      <ProductFilters
        search={search}
        setSearch={(val) => { setSearch(val); setPage(1); }}
        category={category}
        setCategory={(val) => { setCategory(val); setPage(1); }}
        categories={categories}
        minPrice={minPrice}
        setMinPrice={(val) => { setMinPrice(val); setPage(1); }}
        maxPrice={maxPrice}
        setMaxPrice={(val) => { setMaxPrice(val); setPage(1); }}
        minScore={minScore}
        setMinScore={(val) => { setMinScore(val); setPage(1); }}
        sort={sort}
        setSort={(val) => { setSort(val); setPage(1); }}
        onReset={handleResetFilters}
      />

      {/* Catalog Results Summary & Batch Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-white px-4 py-3 rounded-xl border border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-[#172033]">
            <input
              type="checkbox"
              checked={products.length > 0 && selectedProductIds.size === products.length}
              onChange={handleSelectAllOnPage}
              className="w-4 h-4 rounded border-[#CBD5E1] accent-[#2563EB] cursor-pointer"
            />
            <span>Select all on page ({products.length})</span>
          </label>
          {selectedProductIds.size > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#2563EB] font-semibold border border-[#BFDBFE] tabular-nums">
              {selectedProductIds.size} selected
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 text-[#64748B] tabular-nums">
          <span>
            Showing <strong className="text-[#172033]">{products.length}</strong> of{' '}
            <strong className="text-[#172033]">{pagination.total}</strong> products
          </span>
          <span className="hidden sm:inline text-[#CBD5E1]">|</span>
          <span className="hidden sm:inline">
            Page {pagination.page} of {pagination.totalPages}
          </span>
        </div>
      </div>

      {/* Sticky Batch Actions Bar */}
      {selectedProductIds.size > 0 && (
        <div className="sticky top-[4.5rem] z-10 bg-[#EAF2FF]/95 backdrop-blur border border-[#BFDBFE] rounded-xl p-3.5 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#172033] font-medium">
            <strong className="text-[#2563EB] font-bold tabular-nums">{selectedProductIds.size}</strong> product(s) selected for batch actions
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBatchSave}
              disabled={batchActionLoading}
              className="inline-flex items-center gap-1.5 py-1.5 px-3.5 bg-[#0F9F79] hover:bg-[#0B8565] disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition shadow-sm"
            >
              <BookmarkIcon className="w-3.5 h-3.5" />
              <span>Save Selected ({selectedProductIds.size})</span>
            </button>
            <button
              type="button"
              onClick={handleBatchAiQueue}
              disabled={batchActionLoading}
              className="inline-flex items-center gap-1.5 py-1.5 px-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition shadow-sm"
            >
              <SparklesIcon className="w-3.5 h-3.5" />
              <span>Run AI Analysis</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedProductIds(new Set())}
              className="py-1.5 px-3 bg-white hover:bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] rounded-lg text-xs font-medium transition"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-[16/10] bg-[#F1F5F9]" />
              <div className="p-4 space-y-3">
                <div className="flex justify-between">
                  <div className="h-4 w-24 bg-[#F1F5F9] rounded" />
                  <div className="h-4 w-12 bg-[#F1F5F9] rounded" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-4 w-11/12 bg-[#F1F5F9] rounded" />
                  <div className="h-4 w-2/3 bg-[#F1F5F9] rounded" />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="h-12 bg-[#F8FAFC] rounded-xl" />
                  <div className="h-12 bg-[#F8FAFC] rounded-xl" />
                </div>
                <div className="h-8 bg-[#F1F5F9] rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="p-5 bg-[#FEF2F2] border border-[#FECACA] rounded-2xl text-sm text-[#DC2626] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangleIcon className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadProducts}
            className="px-3.5 py-1.5 bg-white border border-[#FECACA] rounded-lg text-xs font-semibold hover:bg-[#FEE2E2] transition"
          >
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white py-20 px-6 text-center border border-dashed border-[#CBD5E1] rounded-2xl space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F1F5F9] text-[#64748B] mx-auto flex items-center justify-center">
            <CompassIcon className="w-6 h-6" />
          </div>
          <h3 className="font-display text-base font-bold text-[#172033]">
            No products matched your filters
          </h3>
          <p className="text-sm text-[#64748B] max-w-sm mx-auto">
            Try adjusting your keyword search, opportunity score threshold, or price range.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-semibold transition shadow-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onSelect={(prod) => setSelectedProductId(prod.id)}
              onSave={handleSave}
              isSaved={savedProductIds.has(p.id)}
              onOpenCalculator={(prod) => onOpenCalculatorWithProduct(prod)}
              isSelected={selectedProductIds.has(p.id)}
              onToggleSelect={handleToggleSelect}
              onOpenAi={(prod) => setAiModalProduct(prod)}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 flex justify-between items-center text-xs font-medium">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={pagination.page <= 1}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] disabled:opacity-40 rounded-lg text-[#172033] transition"
          >
            <ChevronLeftIcon className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <span className="text-[#64748B] tabular-nums">
            Page <strong className="text-[#172033]">{pagination.page}</strong> of{' '}
            <strong className="text-[#172033]">{pagination.totalPages}</strong>
          </span>

          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            disabled={pagination.page >= pagination.totalPages}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] disabled:opacity-40 rounded-lg text-[#172033] transition"
          >
            <span>Next</span>
            <ChevronRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Product Details Modal */}
      {selectedProductId && (
        <ProductDetailsModal
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
          onOpenCalculator={(prod) => onOpenCalculatorWithProduct(prod)}
          onCompareSuppliers={(id) => setComparingProductId(id)}
          onSave={handleSave}
          isSaved={savedProductIds.has(selectedProductId)}
        />
      )}

      {/* Supplier Comparison Modal */}
      {comparingProductId && (
        <SupplierComparisonModal
          productId={comparingProductId}
          onClose={() => setComparingProductId(null)}
          onSelectOfferForCalculator={(offer, prod) => {
            onOpenCalculatorWithProduct({
              id: prod.id,
              title: prod.title,
              base_price: prod.base_price,
              min_acquisition_cost: offer.unit_price,
              shipping_cost: offer.shipping_cost
            });
          }}
        />
      )}

      {/* Gemini AI Analysis Modal */}
      {aiModalProduct && (
        <ProductAiAnalysisModal
          product={aiModalProduct}
          token={token}
          onClose={() => setAiModalProduct(null)}
        />
      )}
    </div>
  );
}
