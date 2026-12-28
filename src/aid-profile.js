// Lamp and tower heights use different datums. A focal plane above mean
// water is not a statement about the building's height above the island.
import {METRES_PER_NM} from './units.js';
const palette={red:0xd33a34,green:0x139568,black:0x25323a,white:0xfff9eb,yellow:0xe5bc49,
  orange:0xdf7635,gray:0x8b9295,grey:0x8b9295,brown:0x95604a};
export function towerPaint(m){
  const text=(typeof m.tower==='string'?m.tower:'').toLowerCase();
  const colors=text.match(/\b(red|green|black|white|yellow|orange|gray|grey|brown)\b/g)??[];
  const base=palette[colors[0]??m.color]??palette.white;
  const accent=colors[1]?palette[colors[1]]:base;
  const n=/square|rectangular|quadrangular/.test(text)?4:/octagonal/.test(text)?8:/triangular/.test(text)?3:16;
  const band=colors.length>1&&/band|horizontal|stripe/.test(text);
  const lattice=/lattice|skelet|framework|open.work/.test(text);
  return {n,base,accent,band,lattice};
}
export function towerDimensions(m,lampHeight=11.585,modelHeight=14.81){
  const focus=m.focusHeight??m.height;
  const scale=m.towerHeight>0?m.towerHeight/modelHeight:
    focus>0?Math.min(1,focus/lampHeight):1;
  const y=m.baseHeight??(focus>0?Math.max(0,focus-scale*lampHeight):0);
  return {scale,y,lightY:focus>0?focus:y+lampHeight*scale};
}

// A range check is performed per lamp. The model itself is much smaller
// and is culled separately, independent of whether the lamp is in phase.
export function aidVisible(light,distance,visualRange=Infinity){
  if(!light||!Number.isFinite(light.rangeNm)||light.rangeNm<=0)return false;
  return distance<=Math.min(light.rangeNm*METRES_PER_NM,visualRange);
}
