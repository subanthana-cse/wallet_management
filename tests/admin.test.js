const request = require('supertest');
const app = require('../backend/src/server');
const { db, initDb } = require('../backend/src/config/db');

describe('Admin Dashboard & Control API Suite', () => {
  let adminToken = '';
  let userToken = '';
  let standardUserId = null;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDb();

    // Register Admin User
    const admin = {
      name: 'Admin Tester',
      email: `admin_test_${Date.now()}@example.com`,
      phone: `93${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: 'AdminPass123!',
      role: 'ADMIN'
    };
    const aRes = await request(app).post('/api/auth/register').send(admin);
    adminToken = aRes.body.data.token;

    // Register Standard User
    const user = {
      name: 'Regular Tester',
      email: `user_test_${Date.now()}@example.com`,
      phone: `94${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: 'Password123!'
    };
    const uRes = await request(app).post('/api/auth/register').send(user);
    userToken = uRes.body.data.token;
    standardUserId = uRes.body.data.user.id;
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('GET /api/admin/dashboard - Regular user should be denied access (403)', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
  });

  test('GET /api/admin/dashboard - Admin user should get metric stats', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.metrics.totalWallets).toBeGreaterThanOrEqual(1);
  });

  test('PATCH /api/admin/users/:id/status - Admin can deactivate user account', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${standardUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ is_active: false });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify deactivated user cannot log in
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(meRes.statusCode).toBe(403);
  });
});
