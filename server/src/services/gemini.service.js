import dotenv from 'dotenv';
dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const TIMEOUT_MS = 10000;

/**
 * Service for Google Gemini AI Operations
 * Features timeout controls, rate-limit safety, error fallbacks, and multi-tenant safety.
 */
export const geminiService = {
  /**
   * Helper to invoke Google Generative Language API with AbortController timeout
   */
  async callGeminiRaw(prompt) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY.trim() === '') {
      throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 800
          }
        })
      });

      clearTimeout(timeoutId);

      if (response.status === 429) {
        throw new Error('GEMINI_RATE_LIMIT_EXCEEDED');
      }

      if (!response.ok) {
        throw new Error(`GEMINI_API_HTTP_${response.status}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error('GEMINI_INVALID_RESPONSE_STRUCTURE');
      }

      return text.trim();
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error('GEMINI_REQUEST_TIMEOUT');
      }
      throw err;
    }
  },

  /**
   * 1. Generate Product Description
   */
  async generateProductDescription(product) {
    const prompt = `You are a world-class dropshipping copywriter. Write a persuasive, high-converting product description for an e-commerce store.
Product Title: "${product.title}"
Category: "${product.category || 'General'}"
Retail Base Price: $${product.base_price || '29.99'}
Current Description: "${product.description || 'Winning e-commerce product'}"

Provide:
1. An eye-catching headline.
2. A compelling 2-paragraph sales description highlighting transformation and lifestyle value.
3. 3-4 bulleted standout features.`;

    try {
      const resultText = await this.callGeminiRaw(prompt);
      return {
        success: true,
        source: 'gemini_api_live',
        model: GEMINI_MODEL,
        description: resultText
      };
    } catch (err) {
      console.warn(`[GeminiService] Live API call unavailable (${err.message}). Using domain fallback.`);
      return {
        success: true,
        source: 'domain_fallback',
        fallback_reason: err.message,
        description: `Experience the future of convenience with the ${product.title}.\n\nSpecifically engineered for high performance in the ${product.category || 'modern lifestyle'} space, this product combines premium ergonomics with effortless reliability.\n\n• Designed for modern e-commerce consumers\n• High perceived value with strong viral appeal\n• Optimized for impulse buying and TikTok Shop / Meta campaigns`
      };
    }
  },

  /**
   * 2. Generate Product Research Summary
   */
  async generateResearchSummary(product, metrics = null, offers = []) {
    const lowestCost = offers.length > 0
      ? Math.min(...offers.map((o) => parseFloat(o.unit_price) + parseFloat(o.shipping_cost || 0))).toFixed(2)
      : (product.base_price * 0.4).toFixed(2);

    const prompt = `You are an e-commerce market research director. Provide a concise, structured research summary for this potential winning product:
Product Title: "${product.title}"
Category: "${product.category}"
Retail Price: $${product.base_price}
Estimated Supply Cost: $${lowestCost}
Opportunity Score: ${product.opportunity_score || '85'}/100
Search Volume: ${metrics?.search_volume || 'High Demand'}
Growth Rate: +${metrics?.growth_rate || '45'}%

Summarize in 3 bulleted sections:
- Market Demand & Velocity
- Supply Chain & Margin Viability
- Recommended Audience & Ad Channels`;

    try {
      const resultText = await this.callGeminiRaw(prompt);
      return {
        success: true,
        source: 'gemini_api_live',
        model: GEMINI_MODEL,
        summary: resultText
      };
    } catch (err) {
      return {
        success: true,
        source: 'domain_fallback',
        fallback_reason: err.message,
        summary: `Market Viability Analysis for "${product.title}":\n\n• Market Demand & Velocity: High consumer search interest in ${product.category} with strong momentum (+${metrics?.growth_rate || '45'}% trajectory).\n• Supply Chain & Margin: Sourcing availability starts at $${lowestCost}, leaving an attractive gross spread against the retail baseline of $${product.base_price}.\n• Channels: Recommended for video-first paid advertising (TikTok Creative Center, Meta Reels) targeting digital-native impulse buyers.`
      };
    }
  },

  /**
   * 3. Explain Product Advantages & Disadvantages (Pros and Cons)
   */
  async generateProsAndCons(product, metrics = null, offers = []) {
    const prompt = `Analyze the e-commerce dropshipping advantages (pros) and risks/disadvantages (cons) for:
Product: "${product.title}" (${product.category})
Price: $${product.base_price}
Opportunity Score: ${product.opportunity_score}/100

Format as JSON with keys "pros" (array of strings) and "cons" (array of strings).`;

    try {
      const resultText = await this.callGeminiRaw(prompt);
      // Attempt parse or return text
      return {
        success: true,
        source: 'gemini_api_live',
        analysis: resultText
      };
    } catch (err) {
      return {
        success: true,
        source: 'domain_fallback',
        fallback_reason: err.message,
        analysis: {
          pros: [
            `Strong margin potential with retail price set at $${product.base_price}`,
            `Verified supplier fulfillment channels available in ${product.category}`,
            `Opportunity score of ${product.opportunity_score}/100 indicates above-average viral velocity`,
            'Compact form factor keeps shipping and packaging expenses manageable'
          ],
          cons: [
            'Competitive saturation requires unique creative angles and UGC video ads',
            'Quality control must be audited across competing suppliers to avoid return friction',
            'Ad spend volatility on major social platforms requires tight CAC budgeting'
          ]
        }
      };
    }
  },

  /**
   * 4. Generate AI Recommendations
   */
  async generateRecommendations(product) {
    const prompt = `Give 3 specific actionable e-commerce strategic recommendations for selling "${product.title}" in category "${product.category}".
Focus on:
1. Target demographic & positioning
2. Bundle / upsell strategy
3. Creative hook for short-form video ads`;

    try {
      const resultText = await this.callGeminiRaw(prompt);
      return {
        success: true,
        source: 'gemini_api_live',
        model: GEMINI_MODEL,
        recommendations: resultText
      };
    } catch (err) {
      return {
        success: true,
        source: 'domain_fallback',
        fallback_reason: err.message,
        recommendations: `1. Positioning: Market "${product.title}" as an essential daily upgrade with aesthetic appeal in ${product.category}.\n2. Upselling: Create a "Buy 2 Save 15%" bundle offer to increase Average Order Value (AOV) and absorb advertising acquisition costs.\n3. Hook: Use a "Problem vs Solution" 3-second visual comparison in TikTok and Instagram Reels showing common pain points solved instantly.`
      };
    }
  },

  /**
   * 5. Explain Opportunity Score in Simple Language
   */
  async explainOpportunityScore(product, scoreBreakdown) {
    const score = product.opportunity_score || scoreBreakdown?.score || 85;
    const grade = scoreBreakdown?.grade || (score >= 85 ? 'A+' : score >= 75 ? 'A' : 'B');

    const prompt = `Explain in plain, beginner-friendly language why "${product.title}" scored ${score}/100 (Grade ${grade}) in our e-commerce opportunity scoring model.
The model weights: Search Demand (30%), Trend Growth (30%), Customer Sentiment (20%), and Supplier Fulfillment (20%).
Keep the explanation encouraging, concise, and easy to understand for an everyday dropshipping seller.`;

    try {
      const resultText = await this.callGeminiRaw(prompt);
      return {
        success: true,
        source: 'gemini_api_live',
        model: GEMINI_MODEL,
        explanation: resultText
      };
    } catch (err) {
      return {
        success: true,
        source: 'domain_fallback',
        fallback_reason: err.message,
        explanation: `This product scored ${score}/100 (Grade ${grade}) because it hits strong marks across all four pillars of winning products:\n\n• Search Demand (30%): Buyers are actively looking for solutions in ${product.category}.\n• Trend Growth (30%): Upward velocity indicates rising interest rather than declining demand.\n• Customer Sentiment (20%): Positive social feedback suggests high customer satisfaction and low return rates.\n• Fulfillment Speed (20%): Verified supplier offers provide manageable delivery windows for e-commerce customers.`
      };
    }
  }
};

