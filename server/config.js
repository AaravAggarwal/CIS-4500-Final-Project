const config = require('./config.json');
const credentials = require('./credentials.json');

module.exports = { ...config, ...credentials };
