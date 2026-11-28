// Central place for environment-dependent settings.
// Set these in .env.local (and in Vercel's project settings for production).

export const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';

// City shown by the map: Trieste (centre around Piazza Unità d'Italia).
// Used as the map centre and for /venues/nearby.
export const CITY_NAME = 'Trieste';
export const DEFAULT_CENTER = { lat: 45.6505, lon: 13.77 };

// Where the draggable "YOU" pin starts (Piazza Unità d'Italia).
export const DEFAULT_USER_LOCATION = { lat: 45.6503, lon: 13.7685 };

// The map can't be panned outside the Trieste area: [[west, south], [east, north]].
export const CITY_BOUNDS = [
  [13.68, 45.58],
  [13.88, 45.73],
];
export const CITY_MIN_ZOOM = 11;

export const NEARBY_RADIUS_M = 2000;

// Reports from further away than this get the "remote" penalty.
export const ON_SITE_RADIUS_M = 250;
