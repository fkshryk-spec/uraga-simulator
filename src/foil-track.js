// Synthetic simulator tracks only. No surveyed or operator track is implied.
// Give opposing runs separate offsets west of the three western vertices.
// Keep the two explicit gate / Line E scenarios on their original exercises.
import {uraga} from './zones.js';
import {unproject} from './coordinates.js';
function path(d){
  return [4,5,6].map(i=>({x:uraga[i].x-d,z:uraga[i].z}));
}
const north=path(460),south=path(740).reverse();
export function foilTrack(mode,model){
  if(model!=='jetfoil30')return null;
  return mode==='north'||mode==='auto'?north:mode==='south'?south:null;
}
export function foilStart(mode){
  const [a,b]=foilTrack(mode,'jetfoil30'),p=unproject(a);
  return [p.lon,p.lat,(360+Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI)%360,12];
}
