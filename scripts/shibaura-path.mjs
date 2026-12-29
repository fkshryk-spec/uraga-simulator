// Reproduce the centreline, station separation and pier grid of ariake-rail.js.
// Blender uses local metres, east +X, north +Y and up +Z.
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import {yurikamome} from '../src/yurikamome-track.js';
import {yuriHeight} from '../src/yurikamome.js';

const base=project(139.7564,35.63735);
const knots=yurikamome.map(([lon,lat])=>{
  const p=project(lon,lat);
  return new T.Vector3(p.x-base.x,0,base.z-p.z);
});
const path=new T.CatmullRomCurve3(knots);
path.arcLengthDivisions=2048;
const length=path.getLength(),samples=path.getSpacedPoints(Math.ceil(length/2));
function nearest(lon,lat){
  const p=project(lon,lat);
  let distance=Infinity,i=0;
  for(const [j,o] of samples.entries()){
    const d=Math.hypot(o.x-p.x+base.x,o.z+p.z-base.z);
    if(d<distance){distance=d;i=j;}
  }
  return i*length/(samples.length-1);
}
const pole=nearest(139.78547,35.62706)-130,station=nearest(139.75787,35.64222);
const frame=s=>{
  const pos=path.getPointAt(s/length),v=path.getTangentAt(s/length);
  return [pos.x,pos.z,yuriHeight(s),Math.atan2(v.z,v.x),
    4.28-2.405*T.MathUtils.smoothstep(Math.abs(station-s),40,158)];
};
const first=3200,last=4560;
const frames=Array.from({length:last-first+1},(_,i)=>frame(i+first));
const supports=[];
for(let s=pole;s>=first;s-=32)if(s<=4480&&Math.abs(s-4430)>=18)supports.push(s);
console.log(JSON.stringify({base,first,last,frames,supports}));
