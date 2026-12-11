import { useEffect, useMemo, useState } from 'react';
import { Alert, Box, FormControlLabel, Paper, Stack, Switch, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { geoJSON, icon, latLngBounds } from 'leaflet';
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

import { formatCurrency, formatNumber } from '../helpers/formatter';
import { fetchSchoolLocations, fetchZipAreas } from '../helpers/mapGeography';

const USA_CENTER = [39.8, -98.6];
const SCHOOL_ZOOM = 10;
const MAX_PINS_WITHOUT_ZOOM = 250;
const EMPTY = [];
const SCHOOL_ICON = icon({
  iconUrl, iconRetinaUrl, shadowUrl, iconSize: [25, 41], iconAnchor: [12, 41],
  popupAnchor: [1, -34], shadowSize: [41, 41],
});

const LAYERS = {
  value: [
    { color: '#bae6fd', label: 'Under $400k', matches: zip => zip.homeValue < 400000 },
    { color: '#38bdf8', label: '$400k–$599k', matches: zip => zip.homeValue < 600000 },
    { color: '#0369a1', label: '$600k and up', matches: () => true },
  ],
  rating: [
    { color: '#fde68a', label: 'Below 60', matches: zip => zip.averageRating < 60 },
    { color: '#5eead4', label: '60–79', matches: zip => zip.averageRating < 80 },
    { color: '#0f766e', label: '80 and up', matches: () => true },
  ],
  best: [
    { color: '#16a34a', label: 'Rating 80+ and home value below $425k', matches: zip => zip.averageRating >= 80 && zip.homeValue < 425000 },
    { color: '#94a3b8', label: 'Other matching ZIPs', matches: () => true },
  ],
};

function summarizeZips(rows) {
  const zips = new Map();
  for (const row of rows) {
    const zip = zips.get(row.zip_code) ?? { homeValue: row.home_value, ratings: [], count: 0 };
    if (Number.isFinite(row.rating)) zip.ratings.push(row.rating);
    zip.count += 1;
    zips.set(row.zip_code, zip);
  }
  for (const zip of zips.values()) {
    zip.averageRating = zip.ratings.length
      ? zip.ratings.reduce((sum, rating) => sum + rating, 0) / zip.ratings.length
      : null;
  }
  return zips;
}

function useGeography(rows, loadFeatures) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!rows.length) return;
    const controller = new AbortController();
    loadFeatures(rows, controller.signal).then(
      features => { if (!controller.signal.aborted) setResult({ rows, features }); },
      () => { if (!controller.signal.aborted) setResult({ rows, features: EMPTY, failed: true }); },
    );
    return () => controller.abort();
  }, [rows, loadFeatures]);

  if (result?.rows === rows) return result;
  return { features: EMPTY, pending: rows.length > 0 };
}

function FitSearchResults({ bounds }) {
  const map = useMap();
  useEffect(() => {
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12 });
  }, [map, bounds]);
  return null;
}

function SchoolPins({ points, schoolRows, visible }) {
  const map = useMap();
  const [viewport, setViewport] = useState(() => ({ zoom: map.getZoom(), bounds: map.getBounds() }));
  useMapEvents({ moveend: () => setViewport({ zoom: map.getZoom(), bounds: map.getBounds() }) });

  if (!visible || (points.length > MAX_PINS_WITHOUT_ZOOM && viewport.zoom < SCHOOL_ZOOM)) return null;
  return points.filter(({ latitude, longitude }) => viewport.bounds.contains([latitude, longitude]))
    .map(({ id, latitude, longitude }) => {
      const school = schoolRows.get(id);
      if (!school) return null;
      return (
        <Marker key={id} position={[latitude, longitude]} icon={SCHOOL_ICON} title={school.name} alt={school.name}>
          <Popup>
            <strong>{school.name}</strong><br />
            Rating: {formatNumber(school.rating)} / 100<br />
            ZIP {school.zip_code}<br />
            <Link to={`/school/${id}`} state={{ name: school.name, zip_code: school.zip_code }}>View school</Link>
          </Popup>
        </Marker>
      );
    });
}

export default function SchoolSearchMap({ rows, loading, searchFailed }) {
  const [layer, setLayer] = useState('value');
  const [showSchools, setShowSchools] = useState(true);
  const zips = useMemo(() => summarizeZips(rows), [rows]);
  const schoolRows = useMemo(() => new Map(rows.map(row => [row.nces_sch_id, row])), [rows]);
  const areas = useGeography(rows, fetchZipAreas);
  const schools = useGeography(rows, fetchSchoolLocations);
  const zipBounds = useMemo(() => geoJSON(areas.features).getBounds(), [areas.features]);
  const schoolBounds = useMemo(() => latLngBounds(schools.features.map(
    ({ latitude, longitude }) => [latitude, longitude],
  )), [schools.features]);
  const legend = LAYERS[layer];

  return (
    <Paper component="section" aria-labelledby="search-map-title" variant="outlined" sx={{ mb: 3, p: 2 }}>
      <Typography id="search-map-title" variant="h6" fontWeight={700}>ZIP areas and schools</Typography>
      <Typography variant="body2" color="text.secondary">
        Click a shaded ZIP area or school pin for details. Zoom in to separate nearby pins.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ my: 1.5, alignItems: { sm: 'center' } }}>
        <ToggleButtonGroup size="small" exclusive value={layer} onChange={(_, next) => next && setLayer(next)} aria-label="ZIP shading">
          <ToggleButton value="value">Home value</ToggleButton>
          <ToggleButton value="rating">School rating</ToggleButton>
          <ToggleButton value="best">Best value</ToggleButton>
        </ToggleButtonGroup>
        <FormControlLabel control={<Switch checked={showSchools} onChange={event => setShowSchools(event.target.checked)} />} label="School pins" />
      </Stack>
      {areas.failed && <Alert severity="warning" sx={{ mb: 1 }}>Census ZIP boundaries are temporarily unavailable.</Alert>}
      {schools.failed && <Alert severity="warning" sx={{ mb: 1 }}>NCES school locations are temporarily unavailable.</Alert>}
      <Box sx={{ height: { xs: 360, sm: 480 }, overflow: 'hidden', borderRadius: 1, isolation: 'isolate' }}>
        <MapContainer center={USA_CENTER} zoom={4} scrollWheelZoom={false} style={{ height: '100%' }}>
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
          <FitSearchResults bounds={zipBounds.isValid() ? zipBounds : schoolBounds} />
          {areas.features.map(feature => {
            const zipCode = feature.properties?.ZCTA5;
            const zip = zips.get(zipCode);
            if (!zip || !feature.geometry) return null;
            const fillColor = legend.find(entry => entry.matches(zip)).color;
            return (
              <GeoJSON key={zipCode} data={feature} style={{ color: '#155e75', weight: 1.25, fillColor, fillOpacity: 0.65 }}>
                <Popup>
                  <strong>ZIP {zipCode}</strong><br />
                  Zillow home value: {formatCurrency(zip.homeValue)}<br />
                  Average rating of matching schools: {formatNumber(zip.averageRating)} / 100<br />
                  Matching schools: {zip.count}<br />
                  <Link to={`/zip/${zipCode}`}>View ZIP</Link>
                </Popup>
              </GeoJSON>
            );
          })}
          <SchoolPins points={schools.features} schoolRows={schoolRows} visible={showSchools} />
        </MapContainer>
      </Box>
      <Stack direction="row" flexWrap="wrap" columnGap={2} rowGap={0.5} sx={{ mt: 1 }} aria-label="Map legend">
        {legend.map(({ color, label }) => (
          <Typography key={label} variant="caption">
            <Box component="span" aria-hidden sx={{ display: 'inline-block', bgcolor: color, width: 12, height: 12, mr: 0.5, verticalAlign: 'middle' }} />
            {label}
          </Typography>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" component="p" aria-live="polite">
        {loading || areas.pending || schools.pending
          ? 'Loading map results…'
          : rows.length > 0
            ? `${areas.features.length} of ${zips.size} ZIP areas and ${schools.features.length} of ${schoolRows.size} schools mapped. `
            : searchFailed ? 'School search could not load. Try Search again. ' : 'No schools match these filters. '}
        {showSchools && schools.features.length > MAX_PINS_WITHOUT_ZOOM && 'Zoom in to show school pins for this search. '}
        Boundaries: <a href="https://tigerweb.geo.census.gov/tigerweb/">Census ZCTAs</a> (approximate ZIP areas).
        {' '}School locations: <a href="https://nces.ed.gov/programs/edge/Geographic/SchoolLocations">NCES EDGE</a>.
      </Typography>
    </Paper>
  );
}
