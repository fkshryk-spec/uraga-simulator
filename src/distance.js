import {METRES_PER_NM, METRES_PER_YARD, nauticalMiles, yards} from './units.js';

const key='uraga.distance.v1';
const valid=value=>['auto','nm','yd','m'].includes(value);
// Ship-specific units are opt-in. A fresh or storage-blocked session starts in NM.
let preference='nm',defaultUnit='nm';
try {
  const saved=localStorage.getItem(key);
  if(valid(saved))preference=saved;
} catch {} // Storage can be disabled in embedded browsers.

export const distancePreference=()=>preference;
export const distanceUnit=()=>preference==='auto'?defaultUnit:preference;
export function setDistancePreference(value){
  if(!valid(value))return false;
  preference=value;
  try {localStorage.setItem(key,value);return true;} catch {return false;}
}
export function useDistanceFor(spec){
  defaultUnit=spec?.model==='escort'||['historic132','historic263','kurofune'].includes(spec?.appearance)?'yd':'nm';
}

// The near-field changeover is a display choice, never a safety threshold.
const nearMetres=METRES_PER_NM/10;
const integer=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
export function formatDistance(metres,unit=distanceUnit()){
  if(!Number.isFinite(metres))return '—';
  if(unit==='nm'&&Math.abs(metres)>=nearMetres)return nauticalMiles(metres).toFixed(2)+' NM';
  return unit==='yd'?integer.format(yards(metres))+' yd':integer.format(metres)+' m';
}

// Scale length is derived from the displayed quantity, independent of zoom.
export function distanceScale(maxMetres){
  const unit=distanceUnit();
  const factor=unit==='yd'?METRES_PER_YARD:
    unit==='nm'&&maxMetres>=nearMetres?METRES_PER_NM:1;
  if(!(maxMetres>0&&Number.isFinite(maxMetres)))return {metres:0,label:'—'};
  const limit=maxMetres/factor, power=10**Math.floor(Math.log10(limit));
  const metres=Math.min(maxMetres,(limit>=5*power?5:limit>=2*power?2:1)*power*factor);
  return {metres,label:formatDistance(metres,unit)};
}
