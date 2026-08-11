require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, initDb } = require('./config/db');
const { generateTxRef } = require('./utils/helpers');

async function seed() {
  console.log('🌱 Starting Database Seeding...');
  await initDb();

  // Clear existing tables
  await db('transaction_logs').del();
  await db('notifications').del();
  await db('transactions').del();
  await db('wallets').del();
  await db('users').del();

  const defaultPassword = await bcrypt.hash('Password123!', 10);
  const adminPassword = await bcrypt.hash('AdminPass123!', 10);

  // 1. Create Admin
  const [adminId] = await db('users').insert({
    name: 'System Administrator',
    email: 'admin@wallet.com',
    phone: '9999999999',
    password_hash: adminPassword,
    role: 'ADMIN',
    is_active: 1,
    is_verified: 1,
    created_at: new Date('2026-01-01T00:00:00Z')
  });

  await db('wallets').insert({
    user_id: adminId,
    wallet_number: 'WLT-0000-0000-0001',
    currency: 'INR',
    balance: 0.00,
    status: 'ACTIVE',
    created_at: new Date('2026-01-01T00:00:00Z')
  });

  // 2. Create Standard Users
  const [johnId] = await db('users').insert({
    name: 'John Doe',
    email: 'john@example.com',
    phone: '9876543210',
    password_hash: defaultPassword,
    role: 'USER',
    is_active: 1,
    is_verified: 1,
    created_at: new Date('2026-01-10T00:00:00Z')
  });

  const [johnWalletId] = await db('wallets').insert({
    user_id: johnId,
    wallet_number: 'WLT-1001-2002-3003',
    currency: 'INR',
    balance: 15450.00,
    status: 'ACTIVE',
    created_at: new Date('2026-01-10T00:00:00Z')
  });

  const [aliceId] = await db('users').insert({
    name: 'Alice Smith',
    email: 'alice@example.com',
    phone: '9876543211',
    password_hash: defaultPassword,
    role: 'USER',
    is_active: 1,
    is_verified: 1,
    created_at: new Date('2026-01-15T00:00:00Z')
  });

  const [aliceWalletId] = await db('wallets').insert({
    user_id: aliceId,
    wallet_number: 'WLT-4004-5005-6006',
    currency: 'INR',
    balance: 8200.00,
    status: 'ACTIVE',
    created_at: new Date('2026-01-15T00:00:00Z')
  });

  const [bobId] = await db('users').insert({
    name: 'Bob Johnson',
    email: 'bob@example.com',
    phone: '9876543212',
    password_hash: defaultPassword,
    role: 'USER',
    is_active: 1,
    is_verified: 1,
    created_at: new Date('2026-02-01T00:00:00Z')
  });

  const [bobWalletId] = await db('wallets').insert({
    user_id: bobId,
    wallet_number: 'WLT-7007-8008-9009',
    currency: 'INR',
    balance: 62000.00,
    status: 'ACTIVE',
    created_at: new Date('2026-02-01T00:00:00Z')
  });

  // 3. Create Sample Transactions
  const txs = [
    {
      transaction_ref: generateTxRef(),
      sender_id: johnId,
      receiver_id: johnId,
      sender_wallet_id: johnWalletId,
      receiver_wallet_id: johnWalletId,
      amount: 20000.00,
      type: 'DEPOSIT',
      status: 'COMPLETED',
      description: 'Initial deposit via NetBanking',
      created_at: new Date('2026-02-02T10:00:00Z')
    },
    {
      transaction_ref: generateTxRef(),
      sender_id: johnId,
      receiver_id: aliceId,
      sender_wallet_id: johnWalletId,
      receiver_wallet_id: aliceWalletId,
      amount: 3500.00,
      type: 'TRANSFER',
      status: 'COMPLETED',
      description: 'Project Freelance Fee',
      created_at: new Date('2026-02-03T14:30:00Z')
    },
    {
      transaction_ref: generateTxRef(),
      sender_id: aliceId,
      receiver_id: aliceId,
      sender_wallet_id: aliceWalletId,
      receiver_wallet_id: aliceWalletId,
      amount: 5000.00,
      type: 'DEPOSIT',
      status: 'COMPLETED',
      description: 'UPI Deposit',
      created_at: new Date('2026-02-04T09:15:00Z')
    },
    {
      transaction_ref: generateTxRef(),
      sender_id: bobId,
      receiver_id: bobId,
      sender_wallet_id: bobWalletId,
      receiver_wallet_id: bobWalletId,
      amount: 75000.00,
      type: 'DEPOSIT',
      status: 'COMPLETED',
      description: 'Wire Transfer Topup (Large)',
      created_at: new Date('2026-02-05T11:20:00Z')
    },
    {
      transaction_ref: generateTxRef(),
      sender_id: bobId,
      receiver_id: johnId,
      sender_wallet_id: bobWalletId,
      receiver_wallet_id: johnWalletId,
      amount: 13000.00,
      type: 'TRANSFER',
      status: 'COMPLETED',
      description: 'Consulting Services Payment',
      created_at: new Date('2026-02-06T16:45:00Z')
    },
    {
      transaction_ref: generateTxRef(),
      sender_id: johnId,
      receiver_id: johnId,
      sender_wallet_id: johnWalletId,
      receiver_wallet_id: johnWalletId,
      amount: 1050.00,
      type: 'WITHDRAWAL',
      status: 'COMPLETED',
      description: 'ATM Cashout',
      created_at: new Date('2026-02-07T18:00:00Z')
    }
  ];

  for (const tx of txs) {
    const [txId] = await db('transactions').insert(tx);
    await db('transaction_logs').insert({
      transaction_id: txId,
      action: `${tx.type}_COMPLETED`,
      performed_by: tx.sender_id,
      details: `${tx.type} of INR ${tx.amount} executed successfully.`
    });
  }

  // 4. Sample Notifications
  await db('notifications').insert([
    {
      user_id: johnId,
      title: 'Money Received',
      message: 'You received INR 13,000.00 from Bob Johnson.',
      type: 'TRANSFER_RECEIVED',
      is_read: 0,
      created_at: new Date('2026-02-06T16:45:00Z')
    },
    {
      user_id: aliceId,
      title: 'Payment Received',
      message: 'You received INR 3,500.00 from John Doe.',
      type: 'TRANSFER_RECEIVED',
      is_read: 1,
      created_at: new Date('2026-02-03T14:30:00Z')
    }
  ]);

  console.log('✅ Seeding Completed Successfully!');
  console.log('------------------------------------------------');
  console.log('🔑 ADMIN Credentials:  admin@wallet.com / AdminPass123!');
  console.log('👤 USER Credentials:   john@example.com  / Password123!');
  console.log('👤 USER Credentials:   alice@example.com / Password123!');
  console.log('👤 USER Credentials:   bob@example.com   / Password123!');
  console.log('------------------------------------------------');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
