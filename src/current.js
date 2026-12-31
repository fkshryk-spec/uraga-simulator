import snapshot from '../data/current.json' with {type:'json'};
import {unproject,dateFmt} from './coordinates.js';

const HOUR = 3600000, RAD = Math.PI/180;
const [west,south,east,north] = snapshot.bounds;
// The saved SMOC file is half a mesh east and north of the current API
// lattice. Keep their origins independent; never move a saved sample.
const savedGrid={cols:5,rows:9,lon0:139+7.5/12,lat0:35+.5/12};
const apiGrid={cols:6,rows:9,lon0:139+7/12,lat0:35};
const count=apiGrid.cols*apiGrid.rows;
const gridLon=i=>apiGrid.lon0+i%apiGrid.cols/12;
const gridLat=i=>apiGrid.lat0+Math.floor(i/apiGrid.cols)/12;
const source = 'Copernicus SMOC / Open-Meteo';

function compile({start,hours,cells},live) {
  const first = Date.parse(start);
  const vectors = cells.map(c => {
    if (!c) return null;
    const vx = new Float64Array(hours), vz = new Float64Array(hours);
    for(let t=0;t<hours;t++) {
      const speed=c.speed[t], direction=c.angle[t];
      if(!Number.isFinite(speed) || speed<0 || !Number.isFinite(direction)) {
        vx[t]=vz[t]=NaN;
        continue;
      }
      // SMOC reports the direction of travel, clockwise from true north.
      vx[t] = speed*Math.sin(direction*RAD);
      vz[t] = -speed*Math.cos(direction*RAD);
    }
    return {station:{lat:c.lat,lon:c.lon},vx,vz};
  });
  return {first,last:first+(hours-1)*HOUR,vectors,live,grid:live?apiGrid:savedGrid};
}
const offline=compile(snapshot,false);

const covers = (d,t) => d && t>=d.first && t<=d.last;

// Query water positions in simulator metres. A missing nearest grid cell is
// left blank, even when a neighbouring offshore cell has a valid forecast.
export function getCurrent(ms,x,z) {return sample(offline,ms,x,z);}
function sample(d,ms,x,z) {
  if(!Number.isFinite(ms) || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  if(!covers(d,ms)) return null;
  const {lon,lat}=unproject({x,z});
  if(lon<west || lon>east || lat<south || lat>north) return null;
  const {cols,rows,lat0,lon0}=d.grid;
  const gx=(lon-lon0)*12,gy=(lat-lat0)*12;
  const validIndex=(i,j)=>i>=0&&i<cols&&j>=0&&j<rows;
  const i=Math.round(gx), j=Math.round(gy);
  if(!validIndex(i,j)) return null;
  const centre=d.vectors[j*cols+i];
  const h=(ms-d.first)/HOUR, a=Math.floor(h), b=Math.ceil(h), f=h-a;
  if(!centre || !Number.isFinite(centre.vx[a]+centre.vx[b])) return null;
  // Interpolate the vectors, never the bearings. This also handles the
  // discontinuity at 360° and opposing flows close to slack water.
  let vx=0, vz=0, total=0;
  const i0=Math.floor(gx), j0=Math.floor(gy);
  for(let y=j0;y<=j0+1;y++) for(let u=i0;u<=i0+1;u++) {
    if(!validIndex(u,y)) continue;
    const p=d.vectors[y*cols+u];
    if(!p || !Number.isFinite(p.vx[a]+p.vx[b])) continue;
    const weight=(1-Math.abs(gx-u))*(1-Math.abs(gy-y));
    vx+=weight*((1-f)*p.vx[a]+f*p.vx[b]);
    vz+=weight*((1-f)*p.vz[a]+f*p.vz[b]);
    total+=weight;
  }
  if(!total) return null;
  vx/=total;
  vz/=total;
  const speed=Math.hypot(vx,vz);
  const direction=speed>1e-9?(Math.atan2(vx,-vz)/RAD+360)%360:null;
  return {vx,vz,speed,direction,source,station:centre.station,time:ms,live:d.live};
}

async function loadForecast(epoch,signal) {
  const ids=Array.from({length:count},(_,i)=>i);
  const params=new URLSearchParams({
    latitude:ids.map(i=>gridLat(i).toFixed(5)).join(','),
    longitude:ids.map(i=>gridLon(i).toFixed(5)).join(','),
    hourly:'ocean_current_velocity,ocean_current_direction',
    timezone:'Asia/Tokyo',forecast_days:'2',wind_speed_unit:'ms',
    cell_selection:'nearest',models:snapshot.model
  });
  if(epoch!=null){
    params.delete('forecast_days');
    params.set('start_date',dateFmt.format(epoch));
    params.set('end_date',dateFmt.format(epoch+HOUR));
  }
  const response=await fetch('https://marine-api.open-meteo.com/v1/marine?'+params,{
    signal:signal??AbortSignal.timeout(12000),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'
  });
  if(!response.ok) return false;
  const data=await response.json();
  if(!Array.isArray(data) || data.length!==count) return false;
  const times=data[0].hourly.time, hours=times.length, start=times[0]+':00+09:00';
  if(hours<2 || times.some((t,i)=>Date.parse(t+':00+09:00')!==Date.parse(start)+i*HOUR)) return false;
  const cells=[];
  for(const [i,p] of data.entries()) {
    const {latitude:lat,longitude:lon,hourly,hourly_units:units}=p;
    if(!Number.isFinite(lat+lon) || Math.abs(lat-gridLat(i))>.0001 || Math.abs(lon-gridLon(i))>.0001 ||
       p.utc_offset_seconds!==32400 || units.ocean_current_velocity!=='m/s' || units.ocean_current_direction!=='°' ||
       hourly.time.length!==hours || hourly.time.some((t,k)=>t!==times[k])) return false;
    const speed=hourly.ocean_current_velocity, angle=hourly.ocean_current_direction;
    if(speed.length!==hours || angle.length!==hours) return false;
    cells.push(speed.some(Number.isFinite)?{lat,lon,speed,angle}:null);
  }
  if(!cells.some(Boolean)) return false;
  const next=compile({start,hours,cells},true);
  if(!covers(next,epoch??Date.now())) return false;
  return next;
}

// Each voyage owns its grid. Freeze the forecast epoch, but keep spatial
// interpolation and the original no-data mask as the ship changes position.
export async function captureCurrent(epoch,signal) {
  if(epoch!=null && covers(offline,epoch))return getCurrent;
  const data=await loadForecast(epoch,signal).catch(()=>null);
  return (ms,x,z)=>sample(covers(data,ms)?data:offline,ms,x,z);
}
