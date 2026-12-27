/**
 * DropTrend AI — Opportunity Scoring Engine
 * 
 * Computes an algorithmic opportunity score (0 - 100) combining:
 * 1. Search Demand Volume (30% weight)
 * 2. Trend Growth Rate (30% weight)
 * 3. Market Sentiment & Social Buzz (20% weight)
 * 4. Supplier Competition & Fulfillment Latency (20% weight)
 * 
 * Non-destructive & transparent: Factors and assumptions are explicitly explained.
 */

export function calculateOpportunityScore({
  searchVolume = 0,
  growthRate = 0,
  sentimentScore = 0.5,
  supplierOfferCount = 0,
  averageRating = 4.5,
  minDeliveryDays = 7
}) {
  const sv = Math.max(0, Number(searchVolume) || 0);
  const gr = Number(growthRate) || 0;
  const ss = Math.max(0, Math.min(1, Number(sentimentScore) || 0.5));
  const offers = Math.max(0, Number(supplierOfferCount) || 0);
  const rating = Math.max(0, Math.min(5, Number(averageRating) || 4.5));
  const days = Math.max(1, Number(minDeliveryDays) || 7);

  // 1. Demand Score (0 - 100): Benchmarked against high-demand threshold (150,000 monthly searches)
  const demandScore = Math.min(100, Math.round((sv / 150000) * 100));

  // 2. Growth Score (0 - 100): Benchmarked against explosive growth threshold (150% YoY/MoM)
  const normalizedGrowth = Math.max(0, Math.min(150, gr));
  const growthScore = Math.round((normalizedGrowth / 150) * 100);

  // 3. Sentiment Score (0 - 100): Customer satisfaction & positive review ratio
  const sentimentScoreNorm = Math.round(ss * 100);

  // 4. Supplier & Fulfillment Score (0 - 100):
  // More verified supplier offers + higher ratings + faster shipping latency = higher score
  const offerFactor = Math.min(50, offers * 15);
  const ratingFactor = (rating / 5) * 30; // max 30
  const speedFactor = Math.max(0, Math.min(20, (15 - days) * 2)); // max 20 if <= 5 days
  const supplierScore = Math.min(100, Math.round(offerFactor + ratingFactor + speedFactor));

  // Weighted Composite Formula:
  // (Demand * 0.30) + (Growth * 0.30) + (Sentiment * 0.20) + (Supplier * 0.20)
  const rawComposite = (demandScore * 0.30) + (growthScore * 0.30) + (sentimentScoreNorm * 0.20) + (supplierScore * 0.20);
  const compositeScore = Math.min(100, Math.max(10, parseFloat(rawComposite.toFixed(2))));

  // Grade classification
  let grade = 'C';
  let potential = 'Moderate Opportunity';
  if (compositeScore >= 85) {
    grade = 'A+';
    potential = 'Top Winning Product Candidate';
  } else if (compositeScore >= 75) {
    grade = 'A';
    potential = 'High Potential Candidate';
  } else if (compositeScore >= 60) {
    grade = 'B';
    potential = 'Promising Niche Opportunity';
  }

  return {
    score: compositeScore,
    grade,
    potential,
    breakdown: {
      demandScore: { value: demandScore, weight: '30%', label: 'Search Demand' },
      growthScore: { value: growthScore, weight: '30%', label: 'Trend Growth Rate' },
      sentimentScore: { value: sentimentScoreNorm, weight: '20%', label: 'Customer Sentiment' },
      supplierScore: { value: supplierScore, weight: '20%', label: 'Supplier Availability & Speed' }
    },
    sampleDataNotice: 'Score is calculated from sample marketplace telemetry and documented factors. Not a guarantee of sales.'
  };
}

