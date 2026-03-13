const sql = require('mssql');

let pool;

function getConfig() {
  const user = process.env.MSSQL_USER || process.env.DB_USER;
  const password = process.env.MSSQL_PASSWORD || process.env.DB_PASSWORD;
  const server = process.env.MSSQL_SERVER || process.env.DB_SERVER || 'localhost';
  const database = process.env.MSSQL_DATABASE || process.env.DB_NAME || 'InstallerManager';
  const instanceName = process.env.MSSQL_INSTANCE || process.env.DB_INSTANCE || '';
  const port = Number(process.env.MSSQL_PORT || process.env.DB_PORT || 1433);

  const config = {
    user,
    password,
    server,
    database,
    options: {
      encrypt: String(process.env.MSSQL_ENCRYPT || 'false').toLowerCase() === 'true',
      trustServerCertificate: String(process.env.MSSQL_TRUST_CERT || 'true').toLowerCase() === 'true'
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  };

  if (instanceName) {
    config.options.instanceName = instanceName;
  } else {
    config.port = port;
  }

  return config;
}

async function getPool() {
  if (pool) return pool;
  pool = await sql.connect(getConfig());
  return pool;
}

module.exports = { sql, getPool };
