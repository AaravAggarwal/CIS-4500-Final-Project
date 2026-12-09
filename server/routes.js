const { Pool, types } = require('pg');
const config = require('./config');

// PostgreSQL returns BIGINT and NUMERIC values as strings by default.
types.setTypeParser(20, value => parseInt(value, 10));
types.setTypeParser(1700, value => parseFloat(value));
types.setTypeParser(1082, value => value);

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
  if (
    value === undefined
    || value === null
    || Array.isArray(value)
    || (typeof value === 'string' && value.trim() === '')
  ) {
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

// Route 2: Search for schools by state, housing budget, and minimum rating.
const searchSchools = async function(req, res) {
  const state = normalizeStateCode(req.query.state);
  const maxHomeValue = parseNonNegativeNumber(req.query.maxHomeValue);
  const minRating = parseNonNegativeNumber(req.query.minRating);

  if (state === null || maxHomeValue === null || minRating === null) {
    return sendBadRequest(res);
  }

  try {
    const data = await connection.query(`
      SELECT s.name, s.zip_code, z.state,
             h.zillow_home_value_index AS home_value,
             r.rating AS school_ratings
      FROM schools s
      JOIN zip_codes z ON z.zip_code = s.zip_code
      JOIN home_values h ON h.zip_code = s.zip_code
      JOIN school_ratings r ON r.nces_sch_id = s.nces_sch_id
      WHERE z.state = $1
        AND h.zillow_home_value_index <= $2
        AND r.rating >= $3
        AND h.observation_date = (SELECT MAX(observation_date) FROM home_values)
        AND r.school_year = (SELECT MAX(school_year) FROM school_ratings)
      ORDER BY r.rating DESC
    `, [state, maxHomeValue, minRating]);

    return res.json({ data: data.rows });
  } catch (err) {
    return sendServerError(res, err);
  }
};

// Route 4: Compare two ZIP codes using their latest home and school data.
const zipcodes = async function(req, res) {
  const { zip1, zip2 } = req.query;

  if (!areDistinctZipCodes(zip1, zip2)) {
    return sendBadRequest(res);
  }

  try {
    const data = await connection.query(`
      WITH school_summary AS (
        SELECT s.zip_code, COUNT(*) AS num_schools,
               ROUND(AVG(r.rating), 2) AS avg_rating
        FROM schools s
        LEFT JOIN school_ratings r ON r.nces_sch_id = s.nces_sch_id
          AND r.school_year = (SELECT MAX(school_year) FROM school_ratings)
        WHERE s.zip_code IN ($1, $2)
        GROUP BY s.zip_code
      )
      SELECT z.zip_code, z.state,
             h.zillow_home_value_index AS home_value,
             COALESCE(s.num_schools, 0) AS num_schools,
             s.avg_rating
      FROM zip_codes z
      LEFT JOIN home_values h ON h.zip_code = z.zip_code
        AND h.observation_date = (SELECT MAX(observation_date) FROM home_values)
      LEFT JOIN school_summary s ON s.zip_code = z.zip_code
      WHERE z.zip_code IN ($1, $2)
      ORDER BY CASE WHEN z.zip_code = $1 THEN 0 ELSE 1 END
    `, [zip1, zip2]);

    return res.json(data.rows);
  } catch (err) {
    return sendServerError(res, err);
  }
};

// Route 1: Home value history for one ZIP code.
const homeValueHistory = async function(req, res) {
  const { zipCode } = req.params;

  if (!isValidZipCode(zipCode)) {
    return sendBadRequest(res);
  }

  try {
    const zip = await connection.query(`
      SELECT 1
      FROM zip_codes
      WHERE zip_code = $1
    `, [zipCode]);

    if (zip.rows.length === 0) {
      return sendBadRequest(res);
    }

    const data = await connection.query(`
      SELECT observation_date, zillow_home_value_index
      FROM home_values
      WHERE zip_code = $1
      ORDER BY observation_date
    `, [zipCode]);

    return res.json({ data: data.rows });
  } catch (err) {
    return sendServerError(res, err);
  }
};

// Route 5: Schools and their latest ratings for one ZIP code.
const topRatedSchools = async function(req, res) {
  const { zipCode } = req.query;

  if (!isValidZipCode(zipCode)) {
    return sendBadRequest(res);
  }

  try {
    const data = await connection.query(`
      SELECT s.nces_sch_id, s.name, s.zip_code, r.rating, r.school_year
      FROM schools s
      LEFT JOIN school_ratings r ON r.nces_sch_id = s.nces_sch_id
        AND r.school_year = (SELECT MAX(school_year) FROM school_ratings)
      WHERE s.zip_code = $1
      ORDER BY r.rating DESC NULLS LAST, s.nces_sch_id
    `, [zipCode]);

    return res.json(data.rows);
  } catch (err) {
    return sendServerError(res, err);
  }
};

// Route 7: Rating and proficiency history for one school.
const getSchoolRatingHistory = async function(req, res) {
  const { nces_sch_id: schoolId } = req.params;

  if (!isValidNcesSchoolId(schoolId)) {
    return sendBadRequest(res);
  }

  try {
    const data = await connection.query(`
      WITH zip_school_history AS (
        SELECT s.nces_sch_id, r.school_year, r.rating,
               r.math_proficiency, r.reading_proficiency,
               CASE WHEN r.rating IS NOT NULL THEN
                 RANK() OVER (
                   PARTITION BY r.school_year
                   ORDER BY r.rating DESC NULLS LAST
                 )
               END AS rank_in_zip
        FROM school_ratings r
        JOIN schools s ON s.nces_sch_id = r.nces_sch_id
        WHERE s.zip_code = (
          SELECT zip_code
          FROM schools
          WHERE nces_sch_id = $1
        )
      )
      SELECT school_year, rating, math_proficiency,
             reading_proficiency, rank_in_zip
      FROM zip_school_history
      WHERE nces_sch_id = $1
      ORDER BY school_year
    `, [schoolId]);

    return res.json(data.rows);
  } catch (err) {
    return sendServerError(res, err);
  }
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
  searchSchools,
  zipcodes,
  homeValueHistory,
  topRatedSchools,
  getSchoolRatingHistory,
};
