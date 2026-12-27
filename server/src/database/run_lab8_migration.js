import pool from '../config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  console.log('Running Lab 8 Migration on droptrend_ai...');
  const sqlFile = path.join(__dirname, 'lab8_migration.sql');
  const rawSql = fs.readFileSync(sqlFile, 'utf8');

  // Strip line comments
  const cleanSql = rawSql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  // Split statements by semicolon
  const statements = cleanSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const connection = await pool.getConnection();
  try {
    for (const stmt of statements) {
      if (stmt.toLowerCase().startsWith('use ')) continue;
      await connection.query(stmt);
    }
    console.log(`✓ Lab 8 Migration successfully executed! (${statements.length} statements executed)`);
  } catch (err) {
    console.error('Migration failed:', err);
    throw err;
  } finally {
    connection.release();
    await pool.end();
  }
}

runMigration().catch(() => process.exit(1));
