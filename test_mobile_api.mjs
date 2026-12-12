/**
 * Automated Verification Suite for WAMD-TP5-Mobile API Connectivity & Auth Flow
 * Tests all endpoints consumed by the React Native mobile client using the host LAN IP.
 */

import axios from 'axios';
import { normalizeApiUrl } from './src/utils/url.js';
import { executeWithTimeout, isRequestCanceled } from './src/utils/requestGuard.js';

const TARGET_API_URL = normalizeApiUrl(
  process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:3000/api'
);

const client = axios.create({
  baseURL: TARGET_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  validateStatus: () => true,
});

async function runChecks() {
  console.log('====================================================================');
  console.log('  PageTurner Mobile API Integration Verification (WAMD TP5)');
  console.log(`  Target Endpoint: ${TARGET_API_URL}`);
  console.log('====================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, label, info = '') {
    if (condition) {
      console.log(`  [PASS] ${label}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${label}${info ? ` -> ${info}` : ''}`);
      failed++;
    }
  }

  try {
    // 0A. URL normalization checks (bare IP, missing /api, trailing slash, localhost)
    assert(
      normalizeApiUrl('127.0.0.1') === 'http://127.0.0.1:3000/api' &&
        normalizeApiUrl('http://127.0.0.1:3000') === 'http://127.0.0.1:3000/api' &&
        normalizeApiUrl('http://127.0.0.1:3000/') === 'http://127.0.0.1:3000/api' &&
        normalizeApiUrl('http://localhost:3000/api') === 'http://localhost:3000/api' &&
        normalizeApiUrl('ftp://127.0.0.1:3000') === '',
      '0A. normalizeApiUrl handles bare 127.0.0.1, missing /api, and invalid schemes'
    );

    // 0B. Hard JS timeout & loading-state cleanup when a request stalls indefinitely
    let loadingState = true;
    let capturedTimeoutError = null;
    try {
      await executeWithTimeout(
        () => new Promise(() => {}),
        { timeoutMs: 80, timeoutMessage: 'Simulated stalled socket timeout' }
      );
    } catch (err) {
      capturedTimeoutError = err;
    } finally {
      loadingState = false;
    }
    assert(
      loadingState === false &&
        capturedTimeoutError?.code === 'ECONNABORTED' &&
        capturedTimeoutError?.isTimeout === true,
      '0B. executeWithTimeout settles hanging requests and always clears loading state'
    );

    // 0C. AbortController cancellation settles cleanly
    const externalController = new AbortController();
    let cancelErr = null;
    setTimeout(() => externalController.abort(), 30);
    try {
      await executeWithTimeout(() => new Promise(() => {}), {
        timeoutMs: 2000,
        signal: externalController.signal,
      });
    } catch (err) {
      cancelErr = err;
    }
    assert(
      isRequestCanceled(cancelErr),
      '0C. executeWithTimeout honors AbortSignal cancellation cleanly'
    );

    // 0D. Verify root /api responds 404 (not valid endpoint) while /api/health & /api/products succeed
    const apiRoot = await client.get('');
    assert(
      apiRoot.status === 404,
      '0D. GET /api itself returns 404 as expected (endpoints live under /api/*)'
    );
    // 1. Health Check
    const health = await client.get('/health');
    assert(
      health.status === 200 && health.data?.success === true,
      `1. GET /api/health reachable at ${TARGET_API_URL}`
    );

    // 2. Public Catalog Listing
    const catalog = await client.get('/products');
    assert(
      catalog.status === 200 &&
        catalog.data?.success === true &&
        Array.isArray(catalog.data.products) &&
        catalog.data.products.length > 0,
      `2. GET /api/products retrieves ${catalog.data?.products?.length || 0} live MongoDB products`
    );

    const sampleProduct = catalog.data.products[0];

    // 3. Category Query Filter
    const byCategory = await client.get('/products', {
      params: { category: sampleProduct.category },
    });
    assert(
      byCategory.status === 200 &&
        byCategory.data?.products?.every(
          (p) => p.category.toLowerCase() === sampleProduct.category.toLowerCase()
        ),
      `3. GET /api/products?category=${sampleProduct.category} filters catalog accurately`
    );

    // 4. Search Query Filter
    const searchTerm = sampleProduct.name.split(' ')[0];
    const bySearch = await client.get('/products', { params: { search: searchTerm } });
    assert(
      bySearch.status === 200 && bySearch.data?.products?.length > 0,
      `4. GET /api/products?search=${searchTerm} returns matching books`
    );

    // 5. Product Details by ID
    const detail = await client.get(`/products/${sampleProduct._id}`);
    assert(
      detail.status === 200 &&
        detail.data?.success === true &&
        detail.data?.product?._id === sampleProduct._id,
      `5. GET /api/products/${sampleProduct._id} returns single product details`
    );

    // 6. Invalid ObjectId error handling
    const badId = await client.get('/products/not-a-valid-id');
    assert(
      badId.status === 400 && badId.data?.success === false,
      '6. GET /api/products/:id returns 400 with structured JSON error for invalid ID'
    );

    // 7. User Registration
    const email = `mobile.tester.${Date.now()}@pageturner.com`;
    const password = 'MobilePassword123!';
    const reg = await client.post('/auth/register', {
      name: 'Mobile Tester',
      email,
      password,
    });
    assert(
      reg.status === 201 &&
        reg.data?.success === true &&
        reg.data?.user?.email === email &&
        reg.data?.user?.passwordHash === undefined,
      '7. POST /api/auth/register creates account and excludes passwordHash'
    );

    // 8. Duplicate Registration rejection
    const dup = await client.post('/auth/register', {
      name: 'Mobile Tester',
      email,
      password,
    });
    assert(
      dup.status === 409 && dup.data?.success === false,
      '8. POST /api/auth/register rejects duplicate email with 409'
    );

    // 9. Wrong Password rejection
    const wrongLogin = await client.post('/auth/login', {
      email,
      password: 'WrongPassword!',
    });
    assert(
      wrongLogin.status === 401 && wrongLogin.data?.success === false,
      '9. POST /api/auth/login rejects wrong password with 401'
    );

    // 10. Valid Login & JWT issuance
    const login = await client.post('/auth/login', { email, password });
    const token = login.data?.token;
    assert(
      login.status === 200 &&
        login.data?.success === true &&
        typeof token === 'string' &&
        token.length > 20,
      '10. POST /api/auth/login returns 200 and valid JWT'
    );

    // 11. Protected GET /api/auth/me without JWT rejected
    const unauthMe = await client.get('/auth/me');
    assert(
      unauthMe.status === 401,
      '11. GET /api/auth/me without Bearer token rejected with 401'
    );

    // 12. Protected GET /api/auth/me with JWT succeeds
    const authHeaders = { Authorization: `Bearer ${token}` };
    const me = await client.get('/auth/me', { headers: authHeaders });
    assert(
      me.status === 200 && me.data?.user?.email === email,
      '12. GET /api/auth/me with Bearer JWT returns authenticated profile'
    );

    // 13. Protected Product Create without JWT rejected
    const unauthCreate = await client.post('/products', {
      name: 'Unauth Mobile Book',
      description: 'Should be rejected without JWT',
      price: 1500,
      category: 'Fiction',
      stock: 5,
    });
    assert(
      unauthCreate.status === 401,
      '13. POST /api/products without Bearer token rejected with 401'
    );

    // 14. Protected Product Create -> Update -> Delete with JWT
    const created = await client.post(
      '/products',
      {
        name: 'Expo Mobile Verified Book',
        description: 'Created from automated TP5 LAN API verification script.',
        price: 2450,
        category: 'Technology',
        stock: 14,
      },
      { headers: authHeaders }
    );
    const createdId = created.data?.product?._id;
    assert(
      created.status === 201 && Boolean(createdId),
      `14. POST /api/products with Bearer JWT creates product (${createdId})`
    );

    const updated = await client.put(
      `/products/${createdId}`,
      { price: 2750, stock: 10 },
      { headers: authHeaders }
    );
    assert(
      updated.status === 200 && updated.data?.product?.price === 2750,
      '15. PUT /api/products/:id with Bearer JWT updates book in MongoDB'
    );

    const deleted = await client.delete(`/products/${createdId}`, {
      headers: authHeaders,
    });
    assert(
      deleted.status === 200 && deleted.data?.success === true,
      '16. DELETE /api/products/:id with Bearer JWT deletes book from MongoDB'
    );

    console.log('\n====================================================================');
    console.log(`  Verification Summary: ${passed} Passed, ${failed} Failed`);
    console.log('====================================================================\n');
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal error running mobile API checks:', err.message);
    process.exit(1);
  }
}

runChecks();
