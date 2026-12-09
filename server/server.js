const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');
const ormRoutes = require('./orm_routes');

const app = express();
app.use(cors({
  origin: config.cors_origin,
}));

// We use express to define our various API endpoints and
// provide their handlers that we implemented in routes.js
app.get('/author/:type', routes.author);
app.get('/random', routes.random);
app.get('/song/:song_id', routes.song);
app.get('/album/:album_id', routes.album);
app.get('/albums', routes.albums);
app.get('/album_songs/:album_id', routes.album_songs);
app.get('/top_songs', routes.top_songs);
app.get('/top_albums', routes.top_albums);
app.get('/search_songs', routes.search_songs);
app.get('/playlist/entrance_songs', routes.entrance_songs);

// The same data served through the Drizzle ORM, implemented in orm_routes.js
app.get('/orm/top_albums', ormRoutes.orm_top_albums);

let httpServer;

const startServer = async () => {
  if (httpServer) {
    return httpServer;
  }

  config.validateDatabaseConfig();
  await routes.checkDatabaseConnection();

  return new Promise((resolve, reject) => {
    const handleStartupError = (err) => {
      httpServer = undefined;
      reject(err);
    };

    httpServer = app.listen(config.server_port, config.server_host, () => {
      httpServer.off('error', handleStartupError);
      console.log(
        `Server running at http://${config.server_host}:${config.server_port}/`,
      );
      resolve(httpServer);
    });
    httpServer.once('error', handleStartupError);
  });
};

const stopServer = async () => {
  if (httpServer) {
    const serverToClose = httpServer;
    httpServer = undefined;
    await new Promise((resolve, reject) => {
      serverToClose.close((err) => (err ? reject(err) : resolve()));
    });
  }

  await routes.closeDatabaseConnection();
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Unable to start server:', err.message);
    process.exitCode = 1;
  });
}

module.exports = app;
module.exports.startServer = startServer;
module.exports.stopServer = stopServer;
