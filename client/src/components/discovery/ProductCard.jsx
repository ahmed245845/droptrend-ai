import OpportunityScoreBadge from './OpportunityScoreBadge.jsx';
import {
  getCategoryVisual,
  BookmarkIcon,
  CalculatorIcon,
  SparklesIcon,
  TrendingUpIcon,
  TruckIcon,
  EyeIcon
} from '../common/Icons.jsx';

/**
 * ProductCard Component (Premium Light SaaS Theme)
 * Displays product visual placeholder, category, opportunity score, retail vs supply cost,
 * derived gross margin percentage, supplier offers, and quick actions.
 */
export default function ProductCard({
  product,
  onSelect,
  onSave,
  isSaved,
  onOpenCalculator,
  isSelected,
  onToggleSelect,
  onOpenAi
}) {
  const visual = getCategoryVisual(product.category);
  const retailPrice = parseFloat(product.base_price) || 0;
  const supplyCost = product.min_acquisition_cost != null ? parseFloat(product.min_acquisition_cost) : null;
  const grossMarginPct =
    supplyCost !== null && retailPrice > 0
      ? (((retailPrice - supplyCost) / retailPrice) * 100).toFixed(0)
      : null;

  return (
    <article
      className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 group ${
        isSelected
          ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-md'
          : 'border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-lg hover:shadow-slate-900/5'
      }`}
    >
      <div>
        {/* Consistent Aspect-Ratio Product Visual */}
        <div
          onClick={() => onSelect(product)}
          className={`relative aspect-[16/10] w-full ${visual.bg} flex items-center justify-center cursor-pointer overflow-hidden border-b border-[#E2E8F0]`}
        >
          {/* Batch Select Checkbox */}
          {onToggleSelect && (
            <div
              className="absolute top-3 left-3 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="checkbox"
                checked={!!isSelected}
                onChange={() => onToggleSelect(product.id)}
                aria-label={`Select ${product.title} for batch operations`}
                className="w-4 h-4 rounded border-[#CBD5E1] text-[#2563EB] accent-[#2563EB] bg-white cursor-pointer shadow-sm"
                title="Select for batch operations"
              />
            </div>
          )}

          {/* Top-right Opportunity Score */}
          <div className="absolute top-3 right-3 z-10 bg-white/90 backdrop-blur rounded-full shadow-sm">
            <OpportunityScoreBadge score={product.opportunity_score} />
          </div>

          {/* Centered Category Icon Graphic */}
          <div className={`${visual.iconColor} opacity-80 group-hover:scale-110 transition-transform duration-200`}>
            {visual.icon}
          </div>

          {/* Growth Rate Pill */}
          {product.growth_rate && (
            <div className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 border border-[#A7F3D0] text-[#0F9F79] text-[11px] font-semibold tabular-nums shadow-sm">
              <TrendingUpIcon className="w-3 h-3" />
              <span>+{product.growth_rate}%</span>
            </div>
          )}

          {/* Margin Pill (derived from real retail vs supply cost) */}
          {grossMarginPct !== null && (
            <div
              className={`absolute bottom-2.5 right-3 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums border shadow-sm bg-white/95 ${
                Number(grossMarginPct) >= 35
                  ? 'text-[#0F9F79] border-[#A7F3D0]'
                  : Number(grossMarginPct) >= 0
                  ? 'text-[#2563EB] border-[#BFDBFE]'
                  : 'text-[#DC2626] border-[#FECACA]'
              }`}
              title="Estimated gross margin before ads & platform fees"
            >
              {grossMarginPct}% margin
            </div>
          )}
        </div>

        {/* Body Content */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border truncate max-w-[180px] ${visual.tagBg}`}>
              {product.category}
            </span>
            <span className="text-[11px] font-medium text-[#64748B] tabular-nums shrink-0">
              {product.search_volume
                ? `${(product.search_volume / 1000).toFixed(1)}k /mo`
                : 'Active'}
            </span>
          </div>

          <h3
            onClick={() => onSelect(product)}
            className="font-display text-sm font-bold text-[#172033] group-hover:text-[#2563EB] transition cursor-pointer line-clamp-2 leading-snug min-h-[2.5rem]"
            title={product.title}
          >
            {product.title}
          </h3>

          {/* Pricing Grid */}
          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#F1F5F9]">
            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[11px] text-[#64748B] block">Est. Selling</span>
              <span className="text-sm font-bold text-[#172033] tabular-nums">
                ${retailPrice.toFixed(2)}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0]/70">
              <span className="text-[11px] text-[#047857] block">Supply Cost</span>
              <span className="text-sm font-bold text-[#0F9F79] tabular-nums">
                {supplyCost !== null ? `$${supplyCost.toFixed(2)}` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Supplier Offers Metadata */}
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <TruckIcon className="w-3.5 h-3.5 text-[#64748B]" />
              <span className="tabular-nums">{product.supplier_offers_count || 0} supplier offer{product.supplier_offers_count === 1 ? '' : 's'}</span>
            </span>
            {isSaved && (
              <span className="text-[11px] font-semibold text-[#0F9F79]">Saved</span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 pb-4 pt-2 border-t border-[#F1F5F9] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#172033] rounded-lg text-xs font-semibold transition truncate"
        >
          <EyeIcon className="w-3.5 h-3.5 text-[#64748B]" />
          <span>Details</span>
        </button>

        {onOpenAi && (
          <button
            type="button"
            onClick={() => onOpenAi(product)}
            title="Analyze with Gemini AI"
            aria-label={`Analyze ${product.title} with Gemini AI`}
            className="inline-flex items-center justify-center gap-1 py-2 px-2.5 bg-[#EAF2FF] hover:bg-[#DBEAFE] text-[#2563EB] border border-[#BFDBFE] rounded-lg text-xs font-semibold transition shrink-0"
          >
            <SparklesIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenCalculator(product)}
          title="Open in Profit Calculator"
          aria-label={`Calculate profit for ${product.title}`}
          className="p-2 bg-white hover:bg-[#F1F5F9] text-[#475569] hover:text-[#2563EB] border border-[#E2E8F0] rounded-lg transition shrink-0"
        >
          <CalculatorIcon className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onSave(product.id)}
          title={isSaved ? 'Bookmarked in your portfolio' : 'Save product'}
          aria-label={isSaved ? `Remove ${product.title} from portfolio` : `Save ${product.title} to portfolio`}
          className={`p-2 rounded-lg transition border shrink-0 ${
            isSaved
              ? 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]'
              : 'bg-white hover:bg-[#FFFBEB] text-[#64748B] hover:text-[#D97706] border-[#E2E8F0] hover:border-[#FDE68A]'
          }`}
        >
          <BookmarkIcon className="w-3.5 h-3.5" filled={isSaved} />
        </button>
      </div>
    </article>
  );
}
