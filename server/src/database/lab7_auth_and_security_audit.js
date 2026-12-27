import pool from '../config/db.js';
import app from '../index.js';
import http from 'http';

async function runAuthAndSecurityAudit() {
  process.env.NODE_ENV = 'test';

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const results = {};

  try {
    // -------------------------------------------------------------------------
    // 4.1 Registration Test
    // -------------------------------------------------------------------------
    const uniqueEmail = `seller.lab7.${Date.now()}@droptrend.ai`;
    const regPayload = {
      name: 'Lab 7 Demonstration Seller',
      email: uniqueEmail,
      password: 'Password123!',
      password_confirmation: 'Password123!'
    };

    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(regPayload)
    });
    const regData = await regRes.json();
    const newUserId = regData.data?.user?.id;

    // Check DB role assignment for new user
    const [roleRows] = await pool.query(
      `SELECT r.name FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ?`,
      [newUserId]
    );

    results['Test_4_1_Registration'] = {
      action: 'Register new seller account',
      httpStatus: regRes.status,
      assignedRoles: roleRows.map((r) => r.name),
      returnedUser: regData.data?.user,
      passwordHashExposed: Boolean(regData.data?.user?.password || regData.data?.user?.password_hash),
      status: regRes.status === 201 && roleRows.some((r) => r.name === 'seller') ? 'PASS' : 'FAIL'
    };

    // -------------------------------------------------------------------------
    // 4.2 Login Test
    // -------------------------------------------------------------------------
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'Password123!' })
    });
    const loginData = await loginRes.json();
    const tokenNewUser = loginData.data?.token;

    results['Test_4_2_Login'] = {
      action: 'Login with newly registered seller',
      httpStatus: loginRes.status,
      tokenIssued: Boolean(tokenNewUser),
      userEmail: loginData.data?.user?.email,
      roles: loginData.data?.user?.roles,
      status: loginRes.status === 200 && Boolean(tokenNewUser) ? 'PASS' : 'FAIL'
    };

    // -------------------------------------------------------------------------
    // 4.3 Logout and Revocation Test
    // -------------------------------------------------------------------------
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenNewUser}`
      }
    });
    const logoutData = await logoutRes.json();

    // Probe protected endpoint with revoked token
    const probeRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${tokenNewUser}` }
    });
    const probeData = await probeRes.json();

    results['Test_4_3_Logout'] = {
      action: 'Logout and verify token revocation',
      logoutStatus: logoutRes.status,
      probeProtectedEndpointStatus: probeRes.status,
      probeErrorCode: probeData.error?.code,
      status: logoutRes.status === 200 && probeRes.status === 401 && probeData.error?.code === 'TOKEN_REVOKED' ? 'PASS' : 'FAIL'
    };

    // -------------------------------------------------------------------------
    // 4.4 Invalid Credentials Test
    // -------------------------------------------------------------------------
    const badLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'WrongPassword999!' })
    });
    const badLoginData = await badLoginRes.json();

    results['Test_4_4_InvalidCredentials'] = {
      action: 'Login with incorrect password',
      httpStatus: badLoginRes.status,
      errorCode: badLoginData.error?.code,
      errorMessage: badLoginData.error?.message,
      status: badLoginRes.status === 401 && badLoginData.error?.code === 'INVALID_CREDENTIALS' ? 'PASS' : 'FAIL'
    };

    // -------------------------------------------------------------------------
    // Section 5: Multi-Tenant Security & Isolation
    // Seller A: seller@droptrend.ai (User 2)
    // Seller B: demo.merchant@droptrend.ai (User 3)
    // -------------------------------------------------------------------------
    const loginARes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seller@droptrend.ai', password: 'Password123!' })
    });
    const loginA = await loginARes.json();
    const tokenA = loginA.data?.token;

    const loginBRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo.merchant@droptrend.ai', password: 'Password123!' })
    });
    const loginB = await loginBRes.json();
    const tokenB = loginB.data?.token;

    // Seller A saves product #3
    const saveARes = await fetch(`${baseUrl}/saved-products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ product_id: 3, notes: 'Saved by Seller A' })
    });
    const saveAData = await saveARes.json();
    const bookmarkAId = saveAData.data?.id;

    // Seller A creates a profit estimate
    const estARes = await fetch(`${baseUrl}/profit-estimates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        product_id: 3,
        selling_price: 39.99,
        product_cost: 15.00,
        shipping_cost: 3.50,
        currency: 'USD'
      })
    });
    const estAData = await estARes.json();
    const estimateAId = estAData.data?.id;

    // Seller B lists saved products (must not include Seller A's bookmarks)
    const listBRes = await fetch(`${baseUrl}/saved-products`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const listBData = await listBRes.json();
    const bSeesBookmarkA = (listBData.data || []).some((b) => b.id === bookmarkAId);

    // Cross-Seller Access: Seller B attempts to DELETE Seller A's bookmark
    const crossDeleteRes = await fetch(`${baseUrl}/saved-products/${bookmarkAId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const crossDeleteData = await crossDeleteRes.json();

    // Cross-Seller Access: Seller B attempts to access Seller A's estimate
    const crossEstRes = await fetch(`${baseUrl}/profit-estimates/${estimateAId}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const crossEstData = await crossEstRes.json();

    // Cross-Seller Access: Seller B attempts to delete Seller A's estimate
    const crossEstDelRes = await fetch(`${baseUrl}/profit-estimates/${estimateAId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const crossEstDelData = await crossEstDelRes.json();

    // Dashboard Isolation: Compare dashboard stats for Seller A and Seller B
    const dashARes = await fetch(`${baseUrl}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const dashA = await dashARes.json();

    const dashBRes = await fetch(`${baseUrl}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const dashB = await dashBRes.json();

    // Unauthorized API Call (no token)
    const unauthRes = await fetch(`${baseUrl}/saved-products`);
    const unauthData = await unauthRes.json();

    results['Section_5_Multi_Tenant_Security'] = {
      sellerA_email: 'seller@droptrend.ai',
      sellerB_email: 'demo.merchant@droptrend.ai',
      bookmarkCreatedByA: bookmarkAId,
      estimateCreatedByA: estimateAId,
      sellerB_sees_sellerA_bookmark: bSeesBookmarkA,
      sellerB_cross_delete_bookmark_status: crossDeleteRes.status,
      sellerB_cross_delete_error: crossDeleteData.error?.code,
      sellerB_cross_view_estimate_status: crossEstRes.status,
      sellerB_cross_view_estimate_error: crossEstData.error?.code,
      sellerB_cross_delete_estimate_status: crossEstDelRes.status,
      sellerB_cross_delete_estimate_error: crossEstDelData.error?.code,
      unauthorized_call_status: unauthRes.status,
      unauthorized_call_error: unauthData.error?.code,
      dashboard_isolation_verified:
        dashA.data?.user?.id !== dashB.data?.user?.id &&
        dashA.data?.summary?.saved_products_count !== dashB.data?.summary?.saved_products_count,
      sellerA_dashboard_saved_count: dashA.data?.summary?.saved_products_count,
      sellerB_dashboard_saved_count: dashB.data?.summary?.saved_products_count,
      status:
        !bSeesBookmarkA &&
        crossDeleteRes.status === 403 &&
        crossEstRes.status === 403 &&
        crossEstDelRes.status === 403 &&
        unauthRes.status === 401
          ? 'PASS'
          : 'FAIL'
    };

    // Clean up created test items
    if (bookmarkAId) {
      await fetch(`${baseUrl}/saved-products/${bookmarkAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` }
      });
    }
    if (estimateAId) {
      await fetch(`${baseUrl}/profit-estimates/${estimateAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` }
      });
    }
    // Clean up test user
    if (newUserId) {
      await pool.query('DELETE FROM users WHERE id = ?', [newUserId]);
    }
  } finally {
    server.close();
    await pool.end();
  }

  console.log(JSON.stringify(results, null, 2));
}

runAuthAndSecurityAudit().catch((err) => {
  console.error('Audit script failed:', err);
  process.exit(1);
});

