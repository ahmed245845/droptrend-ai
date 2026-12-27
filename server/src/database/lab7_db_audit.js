import pool from '../config/db.js';

async function auditDatabase() {
  try {
    const [dbInfo] = await pool.query('SELECT DATABASE() as db, VERSION() as version');
    const [tables] = await pool.query('SHOW TABLES');
    const tableNames = tables.map((t) => Object.values(t)[0]);

    const counts = {};
    for (const name of tableNames) {
      const [res] = await pool.query(`SELECT COUNT(*) as count FROM \`${name}\``);
      counts[name] = res[0].count;
    }

    const auditResult = {
      database: dbInfo[0].db,
      mariaDbVersion: dbInfo[0].version,
      totalTables: tableNames.length,
      tables: tableNames,
      counts
    };

    console.log(JSON.stringify(auditResult, null, 2));
    await pool.end();
  } catch (err) {
    console.error('Audit failed:', err);
    process.exit(1);
  }
}

auditDatabase();

