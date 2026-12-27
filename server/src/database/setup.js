import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server environment variables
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
  multipleStatements: true,
  ...(sslConfig ? { ssl: sslConfig } : {})
};

const TARGET_DB = process.env.DB_NAME || 'droptrend_ai';

/**
 * Splits SQL script safely into executable chunks
 */
function parseSqlStatements(sqlContent) {
  return sqlContent
    .split(/;\s*$/m)
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
}

export async function runDatabaseSetup() {
  console.log('----------------------------------------------------');
  console.log(`[DropTrend AI] Starting Database Setup`);
  console.log(`[DropTrend AI] Target Server: ${config.host}:${config.port}`);
  console.log(`[DropTrend AI] Target Database: ${TARGET_DB}`);
  console.log('----------------------------------------------------');

  let connection;
  try {
    // 1. Initial connection without selecting database
    connection = await mysql.createConnection(config);
    console.log('✓ Successfully connected to MariaDB server.');

    // 2. Ensure target database exists (Safe: never drops existing databases)
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${TARGET_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    console.log(`✓ Database '${TARGET_DB}' verified / created safely.`);

    // 3. Switch to target database
    await connection.changeUser({ database: TARGET_DB });
    console.log(`✓ Switched session to '${TARGET_DB}'.`);

    // 4. Execute Schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    await connection.query(schemaSql);
    console.log('✓ Schema applied successfully (10 tables created/verified).');

    // 5. Execute Seeds
    const seedsPath = path.join(__dirname, 'seeds.sql');
    const seedsSql = fs.readFileSync(seedsPath, 'utf-8');
    await connection.query(seedsSql);
    console.log('✓ Seed data applied successfully.');

    console.log('----------------------------------------------------');
    console.log('✓ Database setup completed successfully!');
    console.log('----------------------------------------------------');
    return { success: true };
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Execute directly if run from CLI
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runDatabaseSetup()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

