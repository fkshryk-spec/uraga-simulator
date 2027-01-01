// Offline audit. Input is the four-point SMOC response described in
// STRAIT-ESTIMATES.md. No network or runtime data uploads. Run from bridge31.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const raw=JSON.parse(readFileSync(process.argv[2],'utf8'));
const names=['浦賀水道','伊良湖水道','早崎瀬戸','釣島水道'];
const epoch=Date.parse('2026-11-26T00:00+09:00'),hour=3600000,rad=Math.PI/180;
// NOAA NOS CS 24, Appendix C. Frequencies only; no US station amplitudes.
const frequency=[28.9841042,30,28.4397297,15.041069,13.9430351,13.398661];
const row=t=>[1,...frequency.flatMap(f=>[Math.cos(f*rad*t),Math.sin(f*rad*t)])];
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const sum=a=>a.reduce((s,x)=>s+x,0);
const rms=a=>Math.sqrt(dot(a,a)/a.length);
const rounded=n=>+n.toFixed(6);
const results={epoch,frequency,stations:{}};
function solve(samples){
  const size=row(0).length;
  const a=Array.from({length:size},()=>Array(size+2).fill(0));
  for(const {t,e,n} of samples){
    const x=row(t),y=[...x,e,n];
    for(let i=0;i<size;i++)for(let j=0;j<y.length;j++)a[i][j]+=x[i]*y[j];
  }
  // The constant and six independent cosine/sine pairs span 36 full days.
  for(let i=0;i<size;i++){
    const d=a[i][i];assert(d>10);
    a[i]=a[i].map(v=>v/d);
    for(let j=0;j<size;j++)if(j!==i){
      const k=a[j][i];a[j]=a[j].map((v,l)=>v-k*a[i][l]);
    }
  }
  return a.slice(1).map(r=>r.slice(-2)); // Discard the background current.
}
function fit(samples){
  const coefficients=solve(samples);
  const east=coefficients.map(v=>v[0]),north=coefficients.map(v=>v[1]);
  // Principal axis of the estimated oscillatory component; choose the
  // northward or westward half of the axis to match the chart convention.
  let angle=.5*Math.atan2(2*dot(east,north),dot(north,north)-dot(east,east));
  if(angle>Math.PI/4)angle-=Math.PI;
  const e=Math.sin(angle),n=Math.cos(angle),project=(x,y)=>e*x+n*y;
  const axis=(angle/rad+360)%360;
  const coeff=coefficients.map(([x,y])=>project(x,y));
  return {axis,coeff,project};
}
function check(samples,model){
  const estimates=samples.map(p=>dot(row(p.t).slice(1),model.coeff));
  const raw=samples.map(p=>model.project(p.e,p.n));
  const center=sum(raw)/raw.length,obs=raw.map(v=>v-center);
  const residual=obs.map((v,i)=>v-estimates[i]);
  return {r:rounded(dot(obs,estimates)/Math.sqrt(dot(obs,obs)*dot(estimates,estimates))),
    residual:rounded(rms(residual)),signal:rounded(rms(estimates))};
}
for(const [index,name] of names.entries()){
  const {latitude:lat,longitude:lon,hourly:h,hourly_units:u}=raw[index];
  assert.equal(u.ocean_current_velocity,'m/s');assert.equal(u.ocean_current_direction,'°');
  assert.equal(h.time.length,43*24);
  const samples=h.time.map((when,t)=>{
    assert.equal(Date.parse(when+'+09:00'),epoch+t*hour);
    const v=h.ocean_current_velocity[t],a=h.ocean_current_direction[t];
    assert(Number.isFinite(a)&&Number.isFinite(v)&&v>=0);
    const kt=v*3600/1852;return {t,e:Math.sin(a*rad)*kt,n:Math.cos(a*rad)*kt};
  });
  const train=samples.slice(0,36*24),validation=samples.slice(36*24);
  const model=fit(train);
  console.log(name,lat,lon,model.axis,check(train,model),check(validation,model));
  results.stations[name]={lat,lon,axis:rounded(model.axis),coeff:model.coeff.map(rounded)};
}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(results)+'\n');
