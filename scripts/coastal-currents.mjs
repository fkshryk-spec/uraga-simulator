// Offline preparation only. See STRAIT-ESTIMATES.md for attribution.
// node scripts/coastal-currents.mjs                 prints the source URL
// node scripts/coastal-currents.mjs response.json   verifies and packs vectors
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const coords=[[140.75,41.33],[140.7,41.46],[140.69,41.56],[105.674,-6.067],[105.7815,-5.9567],[105.85,-5.86],[56.38,26.52],[56.55,26.56],[56.73,26.28],[103.73,1.14],[103.87,1.19],[104.05,1.23]];
const names=['tsugaru','sunda','hormuz','singaporeStrait'];
const source='https://marine-api.open-meteo.com/v1/marine?latitude=41.33,41.46,41.56,-6.067,-5.9567,-5.86,26.52,26.56,26.28,1.14,1.19,1.23&longitude=140.75,140.7,140.69,105.674,105.7815,105.85,56.38,56.55,56.73,103.73,103.87,104.05&hourly=ocean_current_velocity,ocean_current_direction&timezone=Asia%2FTokyo&start_date=2026-12-01&end_date=2027-01-07&wind_speed_unit=ms&cell_selection=sea&models=meteofrance_currents';
if(!process.argv[2]){console.log(source);process.exit(0);}
const points=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(points.length,coords.length);
const data={epoch:Date.parse('2026-12-01T00:00:00+09:00'),hours:912,groups:{}};
for(const [i,p] of points.entries()){
  assert.equal(p.hourly_units.ocean_current_velocity,'m/s');
  assert.equal(p.utc_offset_seconds,32400);
  const [x,y]=coords[i];
  assert.ok(Math.hypot(p.longitude-x,p.latitude-y)<.1);
  const h=p.hourly;
  assert.equal(h.time.length,data.hours);
  const vector=[];
  for(const [j,t] of h.time.entries()){
    assert.equal(Date.parse(t+'+09:00'),data.epoch+3600000*j);
    const u=h.ocean_current_velocity[j],a=h.ocean_current_direction[j];
    assert.ok(Number.isFinite(u)&&u>=0&&u<8&&Number.isFinite(a)&&a>=0&&a<=360);
    // Open-Meteo current directions are TO, unlike meteorological winds.
    vector.push(Math.round(100*u*Math.sin(a*Math.PI/180)),Math.round(100*u*Math.cos(a*Math.PI/180)));
  }
  (data.groups[names[Math.floor(i/3)]]??=[]).push([p.longitude,p.latitude,vector]);
}
writeFileSync('data/passage-currents.json',JSON.stringify(data)+'\n');
