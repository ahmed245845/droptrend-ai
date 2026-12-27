import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const useSsl = process.env.DB_SSL === 'true';

const sslConfig = useSsl
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {})
    }
  : undefined;

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'droptrend_ai',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ...(sslConfig ? { ssl: sslConfig } : {})
};

// Create main connection pool
export const pool = mysql.createPool(dbConfig);

/**
 * Verifies connection to XAMPP MariaDB server without modifying existing databases
 */
export async function testDbConnection() {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.query('SELECT 1 + 1 AS solution, VERSION() AS version');
    connection.release();
    return {
      connected: true,
      database: process.env.DB_NAME || null,
      serverVersion: rows[0]?.version || 'Unknown',
      message: `Successfully connected to MariaDB server (version: ${rows[0]?.version})`
    };
  } catch (error) {
    // If the error is ER_BAD_DB_ERROR (database does not exist yet), test connection to the server itself
    if (error.code === 'ER_BAD_DB_ERROR') {
      try {
        const directConn = await mysql.createConnection({
          host: dbConfig.host,
          port: dbConfig.port,
          user: dbConfig.user,
          password: dbConfig.password,
          ...(sslConfig ? { ssl: sslConfig } : {})
        });
        const [rows] = await directConn.query('SELECT 1 + 1 AS solution, VERSION() AS version');
        await directConn.end();
        return {
          connected: true,
          database: null,
          serverVersion: rows[0]?.version || 'Unknown',
          message: `Connected to MariaDB server (${rows[0]?.version}). Target database '${process.env.DB_NAME}' is not yet created in phpMyAdmin.`
        };
      } catch (serverError) {
        throw serverError;
      }
    }
    throw error;
  }
}

export default pool;
