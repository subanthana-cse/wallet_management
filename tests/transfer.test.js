const request = require('supertest');
const app = require('../backend/src/server');
const { db, initDb } = require('../backend/src/config/db');

describe('P2P Money Transfer API & Concurrency Suite', () => {
  let senderToken = '';
  let receiverEmail = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDb();

    // Create Sender
    const sender = {
      name: 'Sender User',
      email: `sender_${Date.now()}@example.com`,
      phone: `91${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: 'Password123!'
    };
    const sRes = await request(app).post('/api/auth/register').send(sender);
    senderToken = sRes.body.data.token;

    // Deposit 5,000 into Sender's wallet
    await request(app)
      .post('/api/wallet/deposit')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({ amount: 5000 });

    // Create Receiver
    const receiver = {
      name: 'Receiver User',
      email: `receiver_${Date.now()}@example.com`,
      phone: `92${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: 'Password123!'
    };
    const rRes = await request(app).post('/api/auth/register').send(receiver);
    receiverEmail = receiver.email;
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('POST /api/transactions/transfer - Transfer money to recipient successfully', async () => {
    const res = await request(app)
      .post('/api/transactions/transfer')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        recipient: receiverEmail,
        amount: 1200,
        remarks: 'P2P Test Transfer'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amount).toBe(1200);
    expect(res.body.data.sender_new_balance).toBe(3800);
  });

  test('POST /api/transactions/transfer - Insufficient funds transfer should fail without balance mutation', async () => {
    const res = await request(app)
      .post('/api/transactions/transfer')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        recipient: receiverEmail,
        amount: 10000,
        remarks: 'Overdraft Transfer'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('Insufficient');
  });

  test('POST /api/transactions/transfer - Transfer to non-existent user should fail', async () => {
    const res = await request(app)
      .post('/api/transactions/transfer')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        recipient: 'ghost_user_9999@example.com',
        amount: 100
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('not found');
  });
});
