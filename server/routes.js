const { Pool, types } = require('pg');
const config = require('./config');

// Override the default parsing for BIGINT (PostgreSQL type ID 20)
types.setTypeParser(20, val => parseInt(val, 10)); //DO NOT DELETE THIS
// PostgreSQL returns NUMERIC values as strings by default. API consumers expect numbers.
types.setTypeParser(1700, val => parseFloat(val));
// Keep DATE values stable as YYYY-MM-DD strings instead of applying a local timezone.
types.setTypeParser(1082, val => val);

// Credentials are supplied through environment variables and never committed.
const connection = new Pool(config.database);

connection.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

const checkDatabaseConnection = async () => {
  await connection.query('SELECT 1');
};

const closeDatabaseConnection = async () => {
  await connection.end();
};

/************************
 * REQUEST VALIDATION   *
 ************************/

const ZIP_CODE_PATTERN = /^\d{5}$/;
const STATE_CODE_PATTERN = /^[A-Za-z]{2}$/;
const NCES_SCHOOL_ID_PATTERN = /^\d{12}$/;

const isValidZipCode = (value) => (
  typeof value === 'string' && ZIP_CODE_PATTERN.test(value)
);

const normalizeStateCode = (value) => (
  typeof value === 'string' && STATE_CODE_PATTERN.test(value)
    ? value.toUpperCase()
    : null
);

const parseNonNegativeNumber = (value) => {
  if (
    (typeof value !== 'string' && typeof value !== 'number')
    || (typeof value === 'string' && value.trim() === '')
  ) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

const isValidNcesSchoolId = (value) => (
  typeof value === 'string' && NCES_SCHOOL_ID_PATTERN.test(value)
);

const areDistinctZipCodes = (firstZip, secondZip) => (
  isValidZipCode(firstZip)
  && isValidZipCode(secondZip)
  && firstZip !== secondZip
);

const sendBadRequest = (res) => res.status(400).json({});

const validation = Object.freeze({
  isValidZipCode,
  normalizeStateCode,
  parseNonNegativeNumber,
  isValidNcesSchoolId,
  areDistinctZipCodes,
});

/******************
 * WARM UP ROUTES *
 ******************/

// Route 1: GET /author/:type
const author = async function(req, res) {
  // TODO (TASK 1): replace the values of name and pennkey with your own
  const name = 'John Doe';
  const pennkey = 'jdoe';

  // checks the value of type in the request parameters
  // note that parameters are required and are specified in server.js in the endpoint by a colon (e.g. /author/:type)
  if (req.params.type === 'name') {
    // res.json returns data back to the requester via an HTTP response
    res.json({ data: name });
  } else if (null) {
    // TODO (TASK 2): edit the else if condition to check if the request parameter is 'pennkey' and if so, send back a JSON response with the pennkey
  } else {
    res.status(400).json({});
  }
}

// Route 2: GET /random
const random = async function(req, res) {
  // you can use a ternary operator to check the value of request query values
  // which can be particularly useful for setting the default value of queries
  // note if users do not provide a value for the query it will be undefined, which is falsey
  const explicit = req.query.explicit === 'true' ? 1 : 0;

  // Here is a complete example of how to query the database in JavaScript.
  // Only a small change (unrelated to querying) is required for TASK 3 in this route.
  // connection.query returns a Promise, so we `await` it inside a try/catch block:
  // if the query succeeds we continue in the try block, otherwise we jump to the catch block.
  //
  // Notice that we do NOT paste explicit into the SQL string. Instead, the query contains the placeholder $1,
  // and the values for the placeholders ($1, $2, ...) are passed in order as an array in the second argument.
  // The database receives the values separately from the SQL, so a malicious value (e.g. a song_id of ' OR '1'='1)
  // can never change the meaning of the query. This prevents SQL injection attacks: always use placeholders
  // for values that come from the request in the routes you write, as they are tested for.
  try {
    const data = await connection.query(`
      SELECT *
      FROM Songs
      WHERE explicit <= $1
      ORDER BY RANDOM()
      LIMIT 1
    `, [explicit]);
    // Here, we return results of the query as an object, keeping only relevant data
    // being song_id and title which you will add. In this case, there is only one song
    // so we just directly access the first element of the query results array (data.rows[0])
    // TODO (TASK 3): also return the song title in the response
    res.json({
      song_id: data.rows[0].song_id,
    });
  } catch (err) {
    // If there is an error for some reason, print the error message and
    // return an empty object instead
    console.log(err);
    // Be cognizant of the fact we return an empty object {}. For future routes, depending on the
    // return type you may need to return an empty array [] instead.
    res.json({});
  }
}

/********************************
 * BASIC SONG/ALBUM INFO ROUTES *
 ********************************/

// Route 3: GET /song/:song_id
const song = async function(req, res) {
  // TODO (TASK 4): implement a route that given a song_id, returns all information about the song
  // Hint: unlike route 2, you can directly SELECT * and just return data.rows[0]
  // Most of the code is already written for you, you just need to fill in the query and its parameters
  // (use a $1 placeholder for the song_id, as in Route 2)
  try {
    const data = await connection.query(``, []);
    res.json(data.rows[0]);
  } catch (err) {
    console.log(err);
    res.json({});
  }
}

// Route 4: GET /album/:album_id
const album = async function(req, res) {
  // TODO (TASK 5): implement a route that given a album_id, returns all information about the album
  res.json({}); // replace this with your implementation
}

// Route 5: GET /albums
const albums = async function(req, res) {
  // TODO (TASK 6): implement a route that returns all albums ordered by release date (descending)
  // Note that in this case you will need to return multiple albums, so you will need to return an array of objects
  res.json([]); // replace this with your implementation
}

// Route 6: GET /album_songs/:album_id
const album_songs = async function(req, res) {
  // TODO (TASK 7): implement a route that given an album_id, returns all songs on that album ordered by track number (ascending)
  res.json([]); // replace this with your implementation
}

/************************
 * ADVANCED INFO ROUTES *
 ************************/

// Route 7: GET /top_songs
const top_songs = async function(req, res) {
  const page = req.query.page;
  // TODO (TASK 8): use the ternary (or nullish) operator to set the pageSize based on the query or default to 10
  const pageSize = undefined;

  if (!page) {
    // TODO (TASK 9)): query the database and return all songs ordered by number of plays (descending)
    // Hint: you will need to use a JOIN to get the album title as well
    res.json([]); // replace this with your implementation
  } else {
    // TODO (TASK 10): reimplement TASK 9 with pagination
    // Hint: use LIMIT and OFFSET (see https://www.w3schools.com/php/php_mysql_select_limit.asp)
    // The LIMIT and OFFSET values can be placeholders too
    res.json([]); // replace this with your implementation
  }
}

// Route 8: GET /top_albums
const top_albums = async function(req, res) {
  // TODO (TASK 11): return the top albums ordered by aggregate number of plays of all songs on the album (descending), with optional pagination (as in route 7)
  // Hint: you will need to use a JOIN and aggregation to get the total plays of songs in an album
  res.json([]); // replace this with your implementation
}

// Route 9: GET /search_songs
const search_songs = async function(req, res) {
  // TODO (TASK 12): return all songs that match the given search query with parameters defaulted to those specified in API spec ordered by title (ascending)
  // Some default parameters have been provided for you, but you will need to fill in the rest
  // Hint: a placeholder must stand for an entire value, so the % wildcards for LIKE go in the value you pass, not the SQL
  const title = req.query.title ?? '';
  const durationLow = req.query.duration_low ?? 60;
  const durationHigh = req.query.duration_high ?? 660;

  res.json([]); // replace this with your implementation
}

/**
 * Route 10: GET /playlist/entrance_songs - Wedding entrance playlist
 *
 * Let's celebrate the wedding of Travis and Taylor!
 *
 * Travis Kelce is cooking up some slow danceable songs with Taylors before the
 * highly anticipated Wedding entrance. Travis decides that a slow danceable
 * song is one with: maximum energy of 0.5 and a minimum danceability of at least 0.73
 * Let's design a wedding entrance playlist for Travis to pass to the DJ
 */
const entrance_songs = async function(req, res) {
  // TODO (TASK 13): return a selection of songs that meet the criteria above
  // You should allow the user to specify how many songs they want (limit) with a default of 10
  const limit = req.query.limit || 10;
  const maxEnergy = req.query.max_energy || 0.5;
  const minDanceability = req.query.min_danceability || 0.73;

  res.json([]);
}

module.exports = {
  checkDatabaseConnection,
  closeDatabaseConnection,
  validation,
  sendBadRequest,
  author,
  random,
  song,
  album,
  albums,
  album_songs,
  top_songs,
  top_albums,
  search_songs,
  entrance_songs
}
