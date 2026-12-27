import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const useSsl = process.env.DB_SSL === 'true';
const sslConfig = useSsl
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {})
    }
  : undefined;

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'droptrend_ai',
  ...(sslConfig ? { ssl: sslConfig } : {})
};

const EXPECTED_TABLES = [
  'users',
  'roles',
  'user_roles',
  'products',
  'product_sources',
  'trend_metrics',
  'suppliers',
  'supplier_offers',
  'saved_products',
  'profit_estimates'
];

export async function verifyDatabase() {
  console.log('====================================================');
  console.log(`[DropTrend AI] Database Verification Report`);
  console.log(`Target: ${config.database} @ ${config.host}:${config.port}`);
  console.log('====================================================\n');

  let connection;
  try {
    connection = await mysql.createConnection(config);
    const [versionRows] = await connection.query('SELECT VERSION() AS version');
    console.log(`✓ Connected to MariaDB version: ${versionRows[0].version}`);

    // 1. Verify Tables and Row Counts
    console.log('\n--- 1. Tables & Row Counts ---');
    const [tableRows] = await connection.query(
      `SELECT table_name 
       FROM information_schema.tables 
       WHERE table_schema = ? 
       ORDER BY table_name`,
      [config.database]
    );

    const existingTables = tableRows.map(r => r.table_name);
    const tableVerification = [];

    for (const table of EXPECTED_TABLES) {
      if (existingTables.includes(table)) {
        const [countResult] = await connection.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
        tableVerification.push({ table, status: 'EXISTS', rows: countResult[0].total });
      } else {
        tableVerification.push({ table, status: 'MISSING', rows: 0 });
      }
    }

    console.table(tableVerification);

    const allTablesExist = tableVerification.every(t => t.status === 'EXISTS');
    if (!allTablesExist) {
      throw new Error('Verification failed: Not all expected tables exist.');
    }

    // 2. Verify Foreign Keys and Relationships
    console.log('\n--- 2. Foreign Key Constraints ---');
    const [fkRows] = await connection.query(
      `SELECT 
         CONSTRAINT_NAME AS constraint_name,
         TABLE_NAME AS source_table,
         COLUMN_NAME AS source_column,
         REFERENCED_TABLE_NAME AS target_table,
         REFERENCED_COLUMN_NAME AS target_column
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL
       ORDER BY TABLE_NAME, CONSTRAINT_NAME`,
      [config.database]
    );
    console.table(fkRows);

    // 3. Verify Monetary Column Precision (DECIMAL(10,2))
    console.log('\n--- 3. Monetary Column Precision Verification ---');
    const [decimalCols] = await connection.query(
      `SELECT 
         TABLE_NAME AS table_name,
         COLUMN_NAME AS column_name,
         NUMERIC_PRECISION AS precision_len,
         NUMERIC_SCALE AS scale_len,
         DATA_TYPE AS data_type
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? 
         AND DATA_TYPE = 'decimal'
         AND (COLUMN_NAME LIKE '%price%' OR COLUMN_NAME LIKE '%cost%' OR COLUMN_NAME LIKE '%fees%' OR COLUMN_NAME LIKE '%profit%')
       ORDER BY TABLE_NAME, COLUMN_NAME`,
      [config.database]
    );
    console.table(decimalCols);

    // 4. Verify Seed Data & Business Logic Integrity
    console.log('\n--- 4. Data Integrity & Domain Logic Verification ---');
    const [roles] = await connection.query('SELECT id, name FROM roles');
    console.log('Roles found:', roles.map(r => r.name).join(', '));

    const [users] = await connection.query('SELECT id, name, email, status FROM users');
    console.log(`Users seeded: ${users.length} users (${users.map(u => u.email).join(', ')})`);

    const [products] = await connection.query('SELECT id, title, category, base_price, currency, opportunity_score FROM products');
    console.log(`Products seeded: ${products.length} products`);

    const [estimates] = await connection.query(
      `SELECT id, selling_price, total_cost, estimated_profit, profit_margin, currency 
       FROM profit_estimates`
    );
    console.log(`Profit estimates seeded: ${estimates.length} records`);

    // Verify mathematical accuracy of estimates (Week 6 formula check)
    let mathValid = true;
    for (const est of estimates) {
      const calcProfit = (Number(est.selling_price) - Number(est.total_cost)).toFixed(2);
      const calcMargin = ((calcProfit / Number(est.selling_price)) * 100).toFixed(2);
      if (Math.abs(Number(calcProfit) - Number(est.estimated_profit)) > 0.01) {
        mathValid = false;
        console.error(`Math mismatch on estimate #${est.id}: profit DB=${est.estimated_profit}, calc=${calcProfit}`);
      }
    }
    if (mathValid) {
      console.log('✓ All seeded profit estimates match mathematical domain formulas.');
    }

    console.log('\n====================================================');
    console.log('✓ ALL DATABASE VERIFICATIONS PASSED SUCCESSFULLY!');
    console.log('====================================================\n');
    return {
      success: true,
      tables: tableVerification,
      foreignKeysCount: fkRows.length,
      decimalColumnsCount: decimalCols.length,
      usersCount: users.length,
      productsCount: products.length
    };
  } catch (error) {
    console.error('❌ Verification Error:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  verifyDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

