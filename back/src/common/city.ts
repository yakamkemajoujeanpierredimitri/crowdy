/**
 * The city the app covers: Trieste. Map centre, default search point and the
 * area OpenStreetMap discovery and venue search are limited to.
 */
export const CITY = {
  name: 'Trieste',
  // Piazza Unità d'Italia
  lat: 45.6505,
  lon: 13.77,
  // Venues further than this from the centre are left out of search results
  radiusMeters: 15000,
  // Nominatim viewbox: west, north, east, south
  viewbox: '13.68,45.73,13.88,45.58',
};
