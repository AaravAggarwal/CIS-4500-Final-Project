const express = require('express');
const cors = require('cors');
const config = require('./config');

const app = express();
app.use(cors());

// The final-project API routes are registered here as they are implemented.

app.use((req, res) => res.status(404).json({}));

if (require.main === module) {
  app.listen(config.server_port, config.server_host, () => {
    console.log(`Server running at http://${config.server_host}:${config.server_port}/`);
  });
}

module.exports = app;
