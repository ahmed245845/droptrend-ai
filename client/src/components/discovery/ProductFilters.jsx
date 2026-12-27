import { SearchIcon, XIcon, RefreshIcon } from '../common/Icons.jsx';

/**
 * ProductFilters Component (Premium Light SaaS Theme)
 * Responsive discovery filters toolbar with keyword search, category selector,
 * opportunity score threshold, price bounds, and growth/score sorting.
 */
export default function ProductFilters({
  search,
  setSearch,
  category,
  setCategory,
  categories,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  minScore,
  setMinScore,
  sort,
  setSort,
  onReset
}) {
  const hasActiveFilters = Boolean(
    search || category || minPrice || maxPrice || minScore || sort !== 'score_desc'
  );

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      {/* Top Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="product-search-input" className="sr-only">
            Search products by title or keywords
          </label>
          <SearchIcon className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="product-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search winning products by name or keyword (e.g. pillow, charger, dog)..."
            aria-label="Search winning products"
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-10 pr-9 py-2.5 text-sm text-[#172033] placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search input"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            title="Reset all filters to defaults"
            aria-label="Reset all filters to defaults"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#172033] text-xs font-semibold transition shrink-0"
          >
            <RefreshIcon className="w-3.5 h-3.5 text-[#64748B]" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div>
          <label htmlFor="filter-category" className="block text-xs font-semibold text-[#64748B] mb-1.5">
            Category
          </label>
          <select
            id="filter-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#172033] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          >
            <option value="">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-min-score" className="block text-xs font-semibold text-[#64748B] mb-1.5">
            Min Opportunity Score
          </label>
          <select
            id="filter-min-score"
            value={minScore}
            onChange={(e) => setMinScore(e.target.value)}
            aria-label="Filter by minimum opportunity score"
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#172033] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          >
            <option value="">All Scores (0+)</option>
            <option value="70">Grade B+ (70+)</option>
            <option value="80">Grade A (80+)</option>
            <option value="90">Grade A+ (90+)</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-min-price" className="block text-xs font-semibold text-[#64748B] mb-1.5">
            Min Price (USD)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="1"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="0.00"
            aria-label="Minimum price in dollars"
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#172033] placeholder-[#94A3B8] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          />
        </div>

        <div>
          <label htmlFor="filter-max-price" className="block text-xs font-semibold text-[#64748B] mb-1.5">
            Max Price (USD)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="1"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="100.00"
            aria-label="Maximum price in dollars"
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#172033] placeholder-[#94A3B8] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          />
        </div>

        <div>
          <label htmlFor="filter-sort-order" className="block text-xs font-semibold text-[#64748B] mb-1.5">
            Sort By
          </label>
          <select
            id="filter-sort-order"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort product catalog"
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#172033] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          >
            <option value="score_desc">Opportunity Score (Highest)</option>
            <option value="growth_desc">Trend Growth (Highest)</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title_asc">Title: A to Z</option>
            <option value="newest">Recently Added</option>
          </select>
        </div>
      </div>
    </div>
  );
}
