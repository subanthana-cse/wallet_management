const knex = require('knex');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DB_FILENAME 
  ? path.resolve(__dirname, '../../..', process.env.DB_FILENAME)
  : path.resolve(__dirname, '../../wallet.sqlite');

const db = knex({
  client: 'sqlite3',
  connection: {
    filename: dbPath
  },
  useNullAsDefault: true,
  pool: {
    afterCreate: (conn, cb) => {
      conn.run('PRAGMA foreign_keys = ON;', (err) => {
        if (err) return cb(err);
        conn.run('PRAGMA journal_mode = WAL;', cb);
      });
    }
  }
});

async function autoSeed() {
  const defaultPassword = await bcrypt.hash('Password123!', 10);
  const adminPassword = await bcrypt.hash('AdminPass123!', 10);

  const existingAdmin = await db('users').where({ email: 'admin@wallet.com' }).first();
  if (!existingAdmin) {
    const [adminId] = await db('users').insert({
      name: 'System Administrator',
      email: 'admin@wallet.com',
      phone: '9999999999',
      password_hash: adminPassword,
      role: 'ADMIN',
      is_active: 1,
      is_verified: 1
    });

    await db('wallets').insert({
      user_id: adminId,
      wallet_number: 'WLT-0000-0000-0001',
      currency: 'INR',
      balance: 0.00,
      status: 'ACTIVE'
    });
  }

  const existingJohn = await db('users').where({ email: 'john@example.com' }).first();
  if (!existingJohn) {
    const [johnId] = await db('users').insert({
      name: 'John Doe',
      email: 'john@example.com',
      phone: '9876543210',
      password_hash: defaultPassword,
      role: 'USER',
      is_active: 1,
      is_verified: 1
    });

    await db('wallets').insert({
      user_id: johnId,
      wallet_number: 'WLT-1001-2002-3003',
      currency: 'INR',
      balance: 15450.00,
      status: 'ACTIVE'
    });
  }

  const existingAlice = await db('users').where({ email: 'alice@example.com' }).first();
  if (!existingAlice) {
    const [aliceId] = await db('users').insert({
      name: 'Alice Smith',
      email: 'alice@example.com',
      phone: '9876543211',
      password_hash: defaultPassword,
      role: 'USER',
      is_active: 1,
      is_verified: 1
    });

    await db('wallets').insert({
      user_id: aliceId,
      wallet_number: 'WLT-4004-5005-6006',
      currency: 'INR',
      balance: 8200.00,
      status: 'ACTIVE'
    });
  }

  const existingBob = await db('users').where({ email: 'bob@example.com' }).first();
  if (!existingBob) {
    const [bobId] = await db('users').insert({
      name: 'Bob Johnson',
      email: 'bob@example.com',
      phone: '9876543212',
      password_hash: defaultPassword,
      role: 'USER',
      is_active: 1,
      is_verified: 1
    });

    await db('wallets').insert({
      user_id: bobId,
      wallet_number: 'WLT-7007-8008-9009',
      currency: 'INR',
      balance: 62000.00,
      status: 'ACTIVE'
    });
  }

  console.log('✅ Auto-seeding initial demo accounts completed!');
}

async function initDb() {
  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  if (fs.existsSync(schemaPath)) {
    const sql = fs.readFileSync(schemaPath, 'utf8');
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);
    
    for (const statement of statements) {
      await db.raw(statement);
    }
  }

  try {
    await autoSeed();
  } catch (err) {
    console.error('Auto-seeding error:', err.message);
  }
}

module.exports = { db, initDb };
