const defaults = require('./config.json');

const firstConfiguredValue = (...values) => values.find((value) => (
  value !== undefined && value !== null && value !== ''
));

const parseInteger = (value, name, minimum, maximum = Number.MAX_SAFE_INTEGER) => {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new Error(`${name} must be an integer between ${minimum} and ${maximum}.`);
  }

  return parsed;
};

const parseBoolean = (value, name) => {
  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes'].includes(normalized)) {
    return true;
  }
  if (['false', '0', 'no'].includes(normalized)) {
    return false;
  }

  throw new Error(`${name} must be true or false.`);
};

const serverHost = firstConfiguredValue(process.env.SERVER_HOST, defaults.server_host);
const serverPort = parseInteger(
  firstConfiguredValue(process.env.SERVER_PORT, defaults.server_port),
  'SERVER_PORT',
  1,
  65535,
);
const corsOrigin = firstConfiguredValue(process.env.CORS_ORIGIN, defaults.cors_origin);

const sslEnabled = parseBoolean(
  firstConfiguredValue(process.env.RDS_SSL, defaults.rds_ssl),
  'RDS_SSL',
);
const rejectUnauthorized = parseBoolean(
  firstConfiguredValue(
    process.env.RDS_SSL_REJECT_UNAUTHORIZED,
    defaults.rds_ssl_reject_unauthorized,
  ),
  'RDS_SSL_REJECT_UNAUTHORIZED',
);

const database = Object.freeze({
  host: firstConfiguredValue(process.env.RDS_HOST, process.env.PGHOST),
  port: parseInteger(
    firstConfiguredValue(process.env.RDS_PORT, process.env.PGPORT, defaults.rds_port),
    'RDS_PORT',
    1,
    65535,
  ),
  user: firstConfiguredValue(process.env.RDS_USER, process.env.PGUSER),
  password: firstConfiguredValue(process.env.RDS_PASSWORD, process.env.PGPASSWORD),
  database: firstConfiguredValue(process.env.RDS_DB, process.env.PGDATABASE),
  ssl: sslEnabled ? { rejectUnauthorized } : false,
  max: parseInteger(
    firstConfiguredValue(process.env.RDS_POOL_MAX, defaults.rds_pool_max),
    'RDS_POOL_MAX',
    1,
  ),
  idleTimeoutMillis: parseInteger(
    firstConfiguredValue(process.env.RDS_IDLE_TIMEOUT_MS, defaults.rds_idle_timeout_ms),
    'RDS_IDLE_TIMEOUT_MS',
    0,
  ),
  connectionTimeoutMillis: parseInteger(
    firstConfiguredValue(
      process.env.RDS_CONNECTION_TIMEOUT_MS,
      defaults.rds_connection_timeout_ms,
    ),
    'RDS_CONNECTION_TIMEOUT_MS',
    0,
  ),
});

const validateDatabaseConfig = (databaseConfig = database) => {
  const requiredValues = [
    ['RDS_HOST or PGHOST', databaseConfig.host],
    ['RDS_USER or PGUSER', databaseConfig.user],
    ['RDS_PASSWORD or PGPASSWORD', databaseConfig.password],
    ['RDS_DB or PGDATABASE', databaseConfig.database],
  ];
  const missingVariables = requiredValues
    .filter(([, value]) => value === undefined || value === null || value === '')
    .map(([name]) => name);

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required database environment variables: ${missingVariables.join(', ')}`,
    );
  }

  return databaseConfig;
};

module.exports = Object.freeze({
  server_host: serverHost,
  server_port: serverPort,
  cors_origin: corsOrigin,
  database,
  validateDatabaseConfig,
});
