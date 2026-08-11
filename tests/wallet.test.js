const request = require('supertest');
const app = require('../backend/src/server');
const { db, initDb } = require('../backend/src/config/db');

describe('Wallet Balance & Transactions API Suite', () => {
  let userToken = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDb();

    // Register user for tests
    const user = {
      name: 'Wallet Tester',
      email: `wallet_test_${Date.now()}@example.com`,
      phone: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: 'Password123!'
    };

    const res = await request(app).post('/api/auth/register').send(user);
    userToken = res.body.data.token;
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('POST /api/wallet/deposit - Deposit funds successfully', async () => {
    const res = await request(app)
      .post('/api/wallet/deposit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 1500, remarks: 'Test Deposit' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.new_balance).toBe(1500);
  });

  test('POST /api/wallet/deposit - Negative or zero amount should fail', async () => {
    const res = await request(app)
      .post('/api/wallet/deposit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: -50 });

    expect(res.statusCode).toBe(400);
  });

  test('POST /api/wallet/withdraw - Withdraw funds successfully', async () => {
    const res = await request(app)
      .post('/api/wallet/withdraw')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 500, remarks: 'Bank withdrawal test' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.new_balance).toBe(1000);
  });

  test('POST /api/wallet/withdraw - Insufficient balance should fail', async () => {
    const res = await request(app)
      .post('/api/wallet/withdraw')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 99999 });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('Insufficient');
  });
});
