/**
 * DropTrend AI — Product Query Parameter & Input Validator
 */

const ALLOWED_SORT_OPTIONS = [
  'price_asc',
  'price_desc',
  'score_desc',
  'growth_desc',
  'title_asc',
  'newest'
];

/**
 * Validates and sanitizes catalog query parameters
 * @param {Object} query 
 * @returns {{ isValid: boolean, errors: Object, clean: Object }}
 */
export function validateProductQueryParams(query = {}) {
  const errors = {};
  const clean = {};

  // 1. Page
  if (query.page !== undefined && query.page !== '') {
    const pageNum = Number(query.page);
    if (!Number.isInteger(pageNum) || pageNum <= 0) {
      errors.page = 'Page must be a positive integer greater than or equal to 1.';
    } else {
      clean.page = pageNum;
    }
  } else {
    clean.page = 1;
  }

  // 2. Limit / Per Page
  const rawLimit = query.limit || query.per_page;
  if (rawLimit !== undefined && rawLimit !== '') {
    const limitNum = Number(rawLimit);
    if (!Number.isInteger(limitNum) || limitNum <= 0) {
      errors.limit = 'Limit must be a positive integer.';
    } else if (limitNum > 100) {
      errors.limit = 'Limit cannot exceed 100 items per request.';
    } else {
      clean.limit = limitNum;
    }
  } else {
    clean.limit = 12;
  }

  // 3. Search Query (q or search)
  const searchQuery = query.q || query.search;
  if (searchQuery !== undefined && searchQuery !== null && searchQuery !== '') {
    if (typeof searchQuery !== 'string') {
      errors.q = 'Search query must be a string.';
    } else if (searchQuery.trim().length > 200) {
      errors.q = 'Search query cannot exceed 200 characters.';
    } else {
      clean.search = searchQuery.trim();
    }
  } else {
    clean.search = null;
  }

  // 4. Category
  if (query.category !== undefined && query.category !== null && query.category !== '') {
    if (typeof query.category !== 'string') {
      errors.category = 'Category must be a string.';
    } else if (query.category.trim().length > 100) {
      errors.category = 'Category cannot exceed 100 characters.';
    } else {
      clean.category = query.category.trim();
    }
  } else {
    clean.category = null;
  }

  // 5. Min Price
  if (query.min_price !== undefined && query.min_price !== null && query.min_price !== '') {
    const minP = Number(query.min_price);
    if (isNaN(minP) || minP < 0) {
      errors.min_price = 'min_price must be a non-negative number.';
    } else if (minP > 9999999.99) {
      errors.min_price = 'min_price exceeds maximum supported value.';
    } else {
      clean.min_price = minP;
    }
  }

  // 6. Max Price
  if (query.max_price !== undefined && query.max_price !== null && query.max_price !== '') {
    const maxP = Number(query.max_price);
    if (isNaN(maxP) || maxP < 0) {
      errors.max_price = 'max_price must be a non-negative number.';
    } else if (maxP > 9999999.99) {
      errors.max_price = 'max_price exceeds maximum supported value.';
    } else {
      clean.max_price = maxP;
    }
  }

  // Cross-field price check
  if (clean.min_price !== undefined && clean.max_price !== undefined && clean.max_price < clean.min_price) {
    errors.max_price = 'max_price cannot be less than min_price.';
  }

  // 7. Min Score
  if (query.min_score !== undefined && query.min_score !== null && query.min_score !== '') {
    const score = Number(query.min_score);
    if (isNaN(score) || score < 0 || score > 100) {
      errors.min_score = 'min_score must be a number between 0 and 100.';
    } else {
      clean.min_score = score;
    }
  }

  // 8. Sorting
  if (query.sort !== undefined && query.sort !== null && query.sort !== '') {
    if (!ALLOWED_SORT_OPTIONS.includes(query.sort)) {
      errors.sort = `Invalid sort option. Supported options: [${ALLOWED_SORT_OPTIONS.join(', ')}].`;
    } else {
      clean.sort = query.sort;
    }
  } else {
    clean.sort = 'score_desc';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean
  };
}

/**
 * Escapes SQL LIKE special wildcard characters (% and _)
 * to prevent user input from injecting accidental wildcards into queries.
 * @param {string} str 
 * @returns {string}
 */
export function escapeLikeString(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/([%_\\])/g, '\\$1');
}
