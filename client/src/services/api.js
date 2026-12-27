const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

function getHeaders(token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// Health checks
export async function fetchHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) throw new Error(`Health check failed: ${response.status}`);
  return response.json();
}

export async function fetchDbHealth() {
  const response = await fetch(`${API_BASE_URL}/health/db`);
  if (!response.ok) throw new Error(`Database check failed: ${response.status}`);
  return response.json();
}

// Authentication API
export async function loginApi(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Login failed');
  }
  return data;
}

export async function registerApi(name, email, password, passwordConfirmation) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      name,
      email,
      password,
      password_confirmation: passwordConfirmation
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const errorDetails = data.error?.details ? Object.values(data.error.details).join(' ') : null;
    throw new Error(errorDetails || data.error?.message || 'Registration failed');
  }
  return data;
}

export async function getMeApi(token) {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: getHeaders(token),
    credentials: 'include'
  });

  if (!response.ok) {
    throw new Error('Session expired or unauthenticated');
  }
  return response.json();
}

export async function logoutApi(token) {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include'
  });

  return response.json();
}

// Product Discovery API
export async function fetchProductsApi({ q = '', category = '', minPrice = '', maxPrice = '', minScore = '', sort = 'score_desc', page = 1, limit = 12 } = {}) {
  const params = new URLSearchParams();
  if (q) params.append('q', q);
  if (category) params.append('category', category);
  if (minPrice) params.append('min_price', minPrice);
  if (maxPrice) params.append('max_price', maxPrice);
  if (minScore) params.append('min_score', minScore);
  if (sort) params.append('sort', sort);
  params.append('page', page);
  params.append('limit', limit);

  const response = await fetch(`${API_BASE_URL}/products?${params.toString()}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load products');
  return data;
}

export async function fetchProductByIdApi(id) {
  const response = await fetch(`${API_BASE_URL}/products/${id}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load product details');
  return data;
}

export async function fetchProductTrendsApi(id) {
  const response = await fetch(`${API_BASE_URL}/products/${id}/trends`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load product trends');
  return data;
}

export async function fetchSupplierComparisonApi(id, sort = 'cost_asc') {
  const response = await fetch(`${API_BASE_URL}/products/${id}/supplier-comparison?sort=${sort}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load supplier comparison');
  return data;
}

// Saved Products API
export async function fetchSavedProductsApi(token) {
  const response = await fetch(`${API_BASE_URL}/saved-products`, {
    headers: getHeaders(token),
    credentials: 'include'
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load saved products');
  return data;
}

export async function saveProductApi(productId, notes = '', token) {
  const response = await fetch(`${API_BASE_URL}/saved-products`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify({ product_id: productId, notes })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to bookmark product');
  return data;
}

export async function deleteSavedProductApi(id, token) {
  const response = await fetch(`${API_BASE_URL}/saved-products/${id}`, {
    method: 'DELETE',
    headers: getHeaders(token),
    credentials: 'include'
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to remove saved product');
  return data;
}

// Profit Estimates API
export async function fetchEstimatesApi(token, page = 1) {
  const response = await fetch(`${API_BASE_URL}/profit-estimates?page=${page}&limit=10`, {
    headers: getHeaders(token),
    credentials: 'include'
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to fetch estimates');
  return data;
}

export async function createEstimateApi(payload, token) {
  const response = await fetch(`${API_BASE_URL}/profit-estimates`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok) {
    const fieldErrors = data.error?.details ? Object.values(data.error.details).join(' ') : null;
    throw new Error(fieldErrors || data.error?.message || 'Calculation failed');
  }
  return data;
}

export async function deleteEstimateApi(id, token) {
  const response = await fetch(`${API_BASE_URL}/profit-estimates/${id}`, {
    method: 'DELETE',
    headers: getHeaders(token),
    credentials: 'include'
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to delete estimate');
  return data;
}

// Dashboard & Analytics API
export async function fetchDashboardStatsApi(token = null) {
  const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
    headers: getHeaders(token),
    credentials: 'include'
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load dashboard metrics');
  return data;
}

// Supplier Location & Map API (Lab 8)
export async function fetchSupplierLocationApi(supplierId) {
  const response = await fetch(`${API_BASE_URL}/suppliers/${supplierId}/location`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load supplier location');
  return data;
}

// Gemini AI Insights API (Lab 8)
export async function fetchAiDescriptionApi(productId, token) {
  const response = await fetch(`${API_BASE_URL}/ai/description`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ product_id: productId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to generate AI description');
  return data;
}

export async function fetchAiSummaryApi(productId, token) {
  const response = await fetch(`${API_BASE_URL}/ai/summary`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ product_id: productId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to generate AI summary');
  return data;
}

export async function fetchAiProsConsApi(productId, token) {
  const response = await fetch(`${API_BASE_URL}/ai/pros-cons`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ product_id: productId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to generate AI pros and cons');
  return data;
}

export async function fetchAiRecommendationsApi(productId, token) {
  const response = await fetch(`${API_BASE_URL}/ai/recommendations`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ product_id: productId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to generate AI recommendations');
  return data;
}

export async function fetchAiExplainScoreApi(productId, token) {
  const response = await fetch(`${API_BASE_URL}/ai/explain-score`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ product_id: productId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to explain opportunity score');
  return data;
}

// Notifications & Multi-Channel Messaging API (Lab 8)
export async function fetchNotificationsApi(token, { unreadOnly = false, page = 1 } = {}) {
  const params = new URLSearchParams();
  if (unreadOnly) params.append('unread_only', 'true');
  params.append('page', page);

  const response = await fetch(`${API_BASE_URL}/notifications?${params.toString()}`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load notifications');
  return data;
}

export async function markNotificationReadApi(id, token) {
  const response = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
    method: 'PATCH',
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to mark notification read');
  return data;
}

export async function markAllNotificationsReadApi(token) {
  const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
    method: 'PATCH',
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to mark all notifications read');
  return data;
}

// Payment & Subscriptions API (Lab 8)
export async function fetchPricingPlansApi() {
  const response = await fetch(`${API_BASE_URL}/payments/plans`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load pricing plans');
  return data;
}

export async function createCheckoutSessionApi(planCode, token) {
  const response = await fetch(`${API_BASE_URL}/payments/checkout`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify({ plan_code: planCode })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to initiate checkout');
  return data;
}

export async function fetchUserSubscriptionApi(token) {
  const response = await fetch(`${API_BASE_URL}/payments/subscription`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load subscription status');
  return data;
}

// Batch Operations API (Lab 8)
export async function batchSaveProductsApi(productIds, notes = '', token) {
  const response = await fetch(`${API_BASE_URL}/saved-products/batch`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify({ product_ids: productIds, notes })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to batch save products');
  return data;
}

export async function batchDeleteSavedProductsApi(savedIds, token) {
  const response = await fetch(`${API_BASE_URL}/saved-products/batch-delete`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify({ saved_ids: savedIds })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to batch delete bookmarks');
  return data;
}

// Background Job Queue API (Lab 8)
export async function enqueueJobApi(jobType, payload = {}, idempotencyKey = null, token) {
  const response = await fetch(`${API_BASE_URL}/jobs/enqueue`, {
    method: 'POST',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify({ job_type: jobType, payload, idempotency_key: idempotencyKey })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to enqueue background job');
  return data;
}

export async function fetchJobStatusApi(jobId, token) {
  const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/status`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load job status');
  return data;
}

// Admin Governance & Telemetry APIs (Lab 9)
export async function fetchAdminOverviewApi(token) {
  const response = await fetch(`${API_BASE_URL}/admin/overview`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load admin overview');
  return data;
}

export async function fetchAdminUsersApi(token, { page = 1, limit = 10, q = '', status = '' } = {}) {
  const params = new URLSearchParams();
  params.append('page', page);
  params.append('limit', limit);
  if (q) params.append('q', q);
  if (status) params.append('status', status);

  const response = await fetch(`${API_BASE_URL}/admin/users?${params.toString()}`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load user directory');
  return data;
}

export async function updateAdminUserStatusApi(userId, status, token) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers: getHeaders(token),
    credentials: 'include',
    body: JSON.stringify({ status })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to update user status');
  return data;
}

export async function fetchAdminJobTelemetryApi(token) {
  const response = await fetch(`${API_BASE_URL}/admin/jobs/telemetry`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load job telemetry');
  return data;
}

export async function fetchAdminFinancialsApi(token) {
  const response = await fetch(`${API_BASE_URL}/admin/financials`, {
    headers: getHeaders(token),
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Failed to load financial analytics');
  return data;
}
