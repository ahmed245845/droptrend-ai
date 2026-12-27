/**
 * DropTrend AI — Profitability Calculator Domain Service
 * 
 * Implements core domain mathematical business logic using decimal-safe calculations
 * to avoid IEEE 754 floating-point inaccuracies.
 * 
 * Formulas:
 * Total Cost = Product Cost + Shipping Cost + Platform Fees + Advertising Cost + Other Expenses
 * Estimated Profit = Selling Price - Total Cost
 * Profit Margin = (Estimated Profit / Selling Price) * 100
 */

// Helper to convert decimal amounts to integer cents for safe arithmetic
const toCents = (val) => Math.round(Number(val) * 100);

// Helper to convert cents back to fixed 2-decimal string
const fromCents = (cents) => (cents / 100).toFixed(2);

/**
 * Calculates total cost, estimated profit, and profit margin
 * @param {Object} params
 * @param {number|string} params.selling_price
 * @param {number|string} params.product_cost
 * @param {number|string} [params.shipping_cost=0]
 * @param {number|string} [params.platform_fees=0]
 * @param {number|string} [params.advertising_cost=0]
 * @param {number|string} [params.other_costs=0]
 * @param {string} [params.currency='USD']
 * @returns {Object} Structured calculation result
 */
export function calculateProfitability({
  selling_price,
  product_cost,
  shipping_cost = 0,
  platform_fees = 0,
  advertising_cost = 0,
  other_costs = 0,
  other_expenses = 0,
  currency = 'USD'
}) {
  const otherCostInput = other_costs !== undefined && other_costs !== 0 ? other_costs : other_expenses;

  const spCents = toCents(selling_price);
  const pcCents = toCents(product_cost);
  const scCents = toCents(shipping_cost);
  const pfCents = toCents(platform_fees);
  const acCents = toCents(advertising_cost);
  const ocCents = toCents(otherCostInput);

  if (spCents <= 0) {
    throw new Error('Selling price must be greater than zero to calculate profitability');
  }

  // Business Logic Formulas
  const totalCostCents = pcCents + scCents + pfCents + acCents + ocCents;
  const estimatedProfitCents = spCents - totalCostCents;

  const totalCost = fromCents(totalCostCents);
  const estimatedProfit = fromCents(estimatedProfitCents);

  // Margin calculation: (Estimated Profit / Selling Price) * 100
  const profitMargin = ((estimatedProfitCents / spCents) * 100).toFixed(2);

  return {
    selling_price: fromCents(spCents),
    product_cost: fromCents(pcCents),
    shipping_cost: fromCents(scCents),
    platform_fees: fromCents(pfCents),
    advertising_cost: fromCents(acCents),
    other_costs: fromCents(ocCents),
    total_cost: totalCost,
    estimated_profit: estimatedProfit,
    profit_margin: profitMargin,
    currency: String(currency).trim().toUpperCase()
  };
}

