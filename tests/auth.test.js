const request = require('supertest');
const app = require('../backend/src/server');
const { db, initDb } = require('../backend/src/config/db');

describe('Authentication API Suite', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDb();
  });

  afterAll(async () => {
    await db.destroy();
  });

  const testUser = {
    name: 'Test Auth User',
    email: `test_auth_${Date.now()}@example.com`,
    phone: `99${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: 'Password123!'
  };

  let authToken = '';

  test('POST /api/auth/register - Should register new user and create wallet', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testUser.email);
    expect(res.body.data.wallet.wallet_number).toBeDefined();
    expect(res.body.data.token).toBeDefined();
  });

  test('POST /api/auth/register - Duplicate email should fail', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/login - Should authenticate valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    authToken = res.body.data.token;
  });

  test('GET /api/auth/me - Should return authenticated user profile & wallet', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.user.email).toBe(testUser.email);
    expect(res.body.data.wallet).toBeDefined();
  });

  test('GET /api/auth/me - Invalid token should return 403', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer INVALID_TOKEN_XYZ');

    expect(res.statusCode).toBe(403);
  });
});
