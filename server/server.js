const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');

const app = express();
app.use(cors());

app.get('/home-values/:zipCode/history', routes.homeValueHistory);
app.get('/schools/search', routes.searchSchools);
app.get('/schools/best', routes.bestSchools);
app.get('/api/zipcodes', routes.zipcodes);
app.get('/api/schools/top-rated', routes.topRatedSchools);
app.get('/api/analytics/top-metros', routes.getTopMetroAreas);
app.get('/api/schools/:nces_sch_id/history', routes.getSchoolRatingHistory);
app.get('/api/leaderboards/best-zips-by-state', routes.getBestZipsByState);
app.get('/api/zips/outperforming-metro', routes.getZipsBeatingMetroAvg);
app.get('/api/leaderboards/top-schools-by-state', routes.getTopSchoolsByState);

app.use((req, res) => res.status(404).json({}));

if (require.main === module) {
  app.listen(config.server_port, config.server_host, () => {
    console.log(`Server running at http://${config.server_host}:${config.server_port}/`);
  });
}

module.exports = app;
