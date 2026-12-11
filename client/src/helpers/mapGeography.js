const ZIP_QUERY = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/PUMA_TAD_TAZ_UGA_ZCTA/MapServer/1/query';
const SCHOOL_QUERY = 'https://nces.ed.gov/opengis/rest/services/K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2425/MapServer/0/query';
const SCHOOL_FIELD = 'NCESSCH';
const BATCH_SIZE = 100;

// Keep request URLs short and limit simultaneous requests to the public services.
async function fetchFeatures(url, ids, field, options, signal) {
  const features = [];
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    const batch = ids.slice(start, start + BATCH_SIZE);
    const params = new URLSearchParams({
      where: `${field} IN (${batch.map(id => `'${id}'`).join(',')})`,
      outFields: field,
      outSR: '4326',
      f: 'geojson',
      ...options,
    });
    const response = await fetch(`${url}?${params}`, { signal });
    if (!response.ok) throw new Error(`Geography request failed (${response.status})`);
    const data = await response.json();
    if (data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('The geography service did not return map features.');
    }
    features.push(...data.features);
  }
  return features;
}

export function fetchZipAreas(rows, signal) {
  const ids = [...new Set(rows.map(row => row.zip_code).filter(id => /^\d{5}$/.test(id)))];
  return fetchFeatures(ZIP_QUERY, ids, 'ZCTA5', { maxAllowableOffset: '0.0004' }, signal);
}

export async function fetchSchoolLocations(rows, signal) {
  const ids = [...new Set(rows.map(row => row.nces_sch_id).filter(id => /^\d{12}$/.test(id)))];
  const features = await fetchFeatures(
    SCHOOL_QUERY, ids, SCHOOL_FIELD, {}, signal,
  );
  return features.flatMap(feature => {
    const coordinates = feature.geometry?.coordinates;
    const id = feature.properties?.[SCHOOL_FIELD];
    if (!id || feature.geometry?.type !== 'Point' || coordinates?.length !== 2 || !coordinates.every(Number.isFinite)) return [];
    const [longitude, latitude] = coordinates;
    return [{ id, latitude, longitude }];
  });
}
