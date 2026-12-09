const { Pool, types } = require('pg');
const config = require('./config');

// PostgreSQL returns BIGINT and NUMERIC values as strings by default.
types.setTypeParser(20, value => parseInt(value, 10));
types.setTypeParser(1700, value => parseFloat(value));

const connection = new Pool({
  host: config.rds_host,
  port: config.rds_port,
  user: config.rds_user,
  password: config.rds_password,
  database: config.rds_db,
  ssl: { rejectUnauthorized: false },
});

connection.on('error', err => console.error('Database error:', err));

const isValidZipCode = value => typeof value === 'string' && /^\d{5}$/.test(value);

const normalizeStateCode = value => (
  typeof value === 'string' && /^[A-Za-z]{2}$/.test(value)
    ? value.toUpperCase()
    : null
);

const parseNonNegativeNumber = value => {
  if (value === undefined || value === null || value === '' || Array.isArray(value)) {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const isValidNcesSchoolId = value => (
  typeof value === 'string' && /^\d{12}$/.test(value)
);

const areDistinctZipCodes = (firstZip, secondZip) => (
  isValidZipCode(firstZip)
  && isValidZipCode(secondZip)
  && firstZip !== secondZip
);

const sendBadRequest = res => res.status(400).json({});

const sendServerError = (res, err) => {
  console.error(err);
  return res.status(500).json({});
};

module.exports = {
  connection,
  isValidZipCode,
  normalizeStateCode,
  parseNonNegativeNumber,
  isValidNcesSchoolId,
  areDistinctZipCodes,
  sendBadRequest,
  sendServerError,
};
