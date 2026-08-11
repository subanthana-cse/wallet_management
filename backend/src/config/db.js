const knex = require('knex');
const path = require('path');
const fs = require('fs');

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
}

module.exports = { db, initDb };
