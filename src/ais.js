// One position snapshot per explicit request. All timestamps come from the
// receiver reports, never from the simulation clock or the download time.
import {unproject} from './coordinates.js';
import {westCoast as west,world} from '#area-data';
import {withinDeadline} from './deadline.js';
import {splitNetReports} from './ais-net.js';
import {trafficFilter} from './merchant-port.js';
export {withinDeadline};
const tokyo=[35,139.6,35.7,140];
const [w,s,e,n]=west.bounds,western=[s,w,n,e];
const boxes=Object.fromEntries(Object.entries(world).map(([id,{bounds:[w,s,e,n]}])=>[id,[s,w,n,e]]));
// The expedition spans three oceans. It has no live feed and its bounding
// rectangle must never catch an unrelated Japanese/Asian AIS request.
const overseas=Object.values(boxes).filter(b=>b!==boxes.bay&&b!==boxes.syowa);
export function boundsAt(origin){
  if(!origin)return tokyo;
  if(origin.chartKey==='cubaLoop'){
    const {lon,lat}=unproject(origin),[s,w,n,e]=boxes.cubaLoop;
    return [Math.max(s,lat-.5),Math.max(w,lon-.5),Math.min(n,lat+.5),Math.min(e,lon+.5)];
  }
  // Keep the same cache key when the user leaves and reloads the port pack.
  if(origin.chartKey==='singaporeStrait'&&!boxes.singaporeStrait){
    const [w,s,e,n]=world.singapore.routes.singaporeStrait.bounds;
    boxes.singaporeStrait=[s,w,n,e];
  }
  if(boxes[origin.chartKey])return boxes[origin.chartKey];
  const {lon,lat}=unproject(origin);
  return overseas.find(([s,w,n,e])=>lon>=w&&lon<=e&&lat>=s&&lat<=n)??(lon<136?western:tokyo);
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
  const endpoint='https://ais.openwaters.io/v1/vessels?bbox='+url+'&kind=vessel&max_age=30m&max_age_moving=30m';
  return withinDeadline(5000,async signal=>{
    const response = await fetch(endpoint, {
      signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
    });
    if (!response.ok) throw new Error('Open Waters AIS HTTP ' + response.status);
    const data = await response.json();
    if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Invalid AIS GeoJSON');
    }
    const now = Date.now();
    const unique=new Map();
    for(const f of data.features){
      if(!validReport(f,now,bounds))continue;
      const previous=unique.get(f.id);
      if(!previous||Date.parse(f.properties.seen)>Date.parse(previous.properties.seen))unique.set(f.id,f);
    }
    const allow=trafficFilter(origin?.chartKey);
    const {snapshot:ships,netPositions}=splitNetReports({features:[...unique.values()]});
    const features=ships.features.filter(f=>!allow||allow(f.properties));
    if (!features.length&&!netPositions.length) throw new Error('No recent vessel reports in this area');
    const snapshot = {...data, features};
    return {snapshot,netPositions,fetched:now, time:latestAIS(snapshot),
      truncated:data.truncated===true||data.meta?.truncated===true||data.has_more===true};
  });
}
