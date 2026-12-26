// One position snapshot per explicit request. All timestamps come from the
// receiver reports, never from the simulation clock or the download time.
import {unproject} from './coordinates.js';
const tokyo=[35,139.6,35.7,140];
export function boundsAt(origin){
  if(!origin)return tokyo;
  const {lon,lat}=unproject(origin);
  return lon<136?[Math.max(33.32,lat-.26),Math.max(130.78,lon-.32),Math.min(34.84,lat+.26),Math.min(135.65,lon+.32)]:tokyo;
}
const maxAge = 30 * 60 * 1000;

export function latestAIS(snapshot) {
  let latest = 0;
  for (const {properties} of snapshot.features) {
    if (properties?.kind !== 'vessel') continue;
    const seen = Date.parse(properties.seen);
    if (seen > latest) latest = seen;
  }
  return latest;
}

function validReport(feature, now,[s,w,n,e]) {
  const p = feature?.properties;
  if (feature?.type !== 'Feature' || p?.kind !== 'vessel' || String(p.source).toLowerCase() !== 'aishub' ||
      feature.geometry?.type !== 'Point' || !Array.isArray(feature.geometry.coordinates)) return false;
  const [lon, lat] = feature.geometry.coordinates;
  const seen = Date.parse(p.seen);
  return Number.isFinite(lon) && Number.isFinite(lat) &&
    lon >= w && lon <= e && lat >= s && lat <= n &&
    seen >= now - maxAge && seen <= now + 60_000 &&
    Number.isInteger(feature.id) && feature.id > 0 &&
    ['length', 'beam'].every(key => p[key] == null || (Number.isFinite(p[key]) && p[key] >= 0)) &&
    ['heading', 'cog', 'sog'].every(key => p[key] == null || Number.isFinite(p[key]));
}

export async function fetchAIS(origin) {

  const bounds=boundsAt(origin);
  const url=bounds===tokyo?'35.00,139.60,35.70,140.00':bounds.map(v=>v.toFixed(5)).join(',');
  const endpoint='https://ais.openwaters.io/v1/vessels?bbox='+url+'&kind=vessel&max_age=30m&max_age_moving=30m&limit=500';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(endpoint, {
      signal: controller.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
    });
    if (!response.ok) throw new Error('Open Waters AIS HTTP ' + response.status);
    const data = await response.json();
    if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Invalid AIS GeoJSON');
    }
    const now = Date.now();
    const features = data.features.filter(f => validReport(f, now,bounds));
    if (!features.length) throw new Error('No recent vessel reports in this area');
    const snapshot = {...data, features};
    return {snapshot, fetched:now, time: latestAIS(snapshot)};
  } finally {
    clearTimeout(timer);
  }
}
