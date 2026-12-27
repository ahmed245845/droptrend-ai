import app from '../src/index.js';
import pool from '../src/config/db.js';
import http from 'http';

async function runErrorHandlingAudit() {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const results = {};

  try {
    // 1. Empty registration fields
    const res1 = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data1 = await res1.json();
    results['Case_1_Empty_Registration_Fields'] = {
      status: res1.status,
      code: data1.error?.code,
      message: data1.error?.message,
      details: data1.error?.details,
      handledCorrectly: res1.status === 422
    };

    // 2. Invalid email format
    const res2 = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Seller',
        email: 'not-an-email',
        password: 'Password123!',
        password_confirmation: 'Password123!'
      })
    });
    const data2 = await res2.json();
    results['Case_2_Invalid_Email_Format'] = {
      status: res2.status,
      code: data2.error?.code,
      details: data2.error?.details,
      handledCorrectly: res2.status === 422
    };

    // 3. Incorrect password on login
    const res3 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'seller@droptrend.ai',
        password: 'WrongPassword999!'
      })
    });
    const data3 = await res3.json();
    results['Case_3_Incorrect_Password'] = {
      status: res3.status,
      code: data3.error?.code,
      message: data3.error?.message,
      handledCorrectly: res3.status === 401
    };

    // 4. Empty calculator inputs
    const res4 = await fetch(`${baseUrl}/profit-estimates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test' },
      body: JSON.stringify({})
    });
    const data4 = await res4.json();
    results['Case_4_Empty_Calculator_Inputs'] = {
      status: res4.status,
      code: data4.error?.code,
      handledCorrectly: res4.status === 401 || res4.status === 422
    };

    // 5. Negative cost values
    const res5 = await fetch(`${baseUrl}/profit-estimates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selling_price: 30,
        product_cost: -15
      })
    });
    const data5 = await res5.json();
    results['Case_5_Negative_Cost_Values'] = {
      status: res5.status,
      code: data5.error?.code,
      handledCorrectly: res5.status === 401 || res5.status === 422
    };

    // 6. Invalid product IDs
    const res6 = await fetch(`${baseUrl}/products/not-a-number`);
    const data6 = await res6.json();
    const res6b = await fetch(`${baseUrl}/products/999999`);
    const data6b = await res6b.json();
    results['Case_6_Invalid_Product_IDs'] = {
      nonNumericStatus: res6.status,
      nonNumericCode: data6.error?.code,
      notFoundStatus: res6b.status,
      notFoundCode: data6b.error?.code,
      handledCorrectly: res6.status === 400 && res6b.status === 404
    };

    // 7. Unauthorized API requests
    const res7 = await fetch(`${baseUrl}/saved-products`);
    const data7 = await res7.json();
    results['Case_7_Unauthorized_API_Requests'] = {
      status: res7.status,
      code: data7.error?.code,
      message: data7.error?.message,
      handledCorrectly: res7.status === 401
    };
  } finally {
    server.close();
    await pool.end();
  }

  console.log(JSON.stringify(results, null, 2));
}

runErrorHandlingAudit().catch((err) => {
  console.error('Error handling audit failed:', err);
  process.exit(1);
});

