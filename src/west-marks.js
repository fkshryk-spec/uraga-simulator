import {westMarks as inventory} from '#area-data';
import {project} from './coordinates.js';
import {mizushimaBuoys} from './bisan-ports.js';
import {localiseOndoTower,ondoBuoys} from './ondo-aids.js';

// Published colours, cycle and number of flashes. The widths, intra-group
// spacing and graphical cutoff are modelling choices, not luminous ranges.
function projectMark(m){
  if(m.light)return {...m,...project(m.lon,m.lat)};
  if(m.unverifiedLight)return {...m,...project(m.lon,m.lat),light:{intervals:[],period:1,rangeNm:0}};
  const {period,flashes,lightColor:tint}=m;
  const intervals=m.rhythm.startsWith('Iso')?[[0,period/2]]:
    m.rhythm.startsWith('Mo(A)')?[[0,.5],[1,2.5]]:
    m.alternate?[[0,.5,tint],[period/2,period/2+.5,m.alternate]]:
    Array.from({length:flashes},(_,i)=>[i*1.5,i*1.5+.5]);
  const light={tint,period,intervals,rangeNm:m.type==='lighthouse'?16:5};
  return {...m,...project(m.lon,m.lat),light,rangeEstimate:true,baseHeight:m.height?m.height-11.585:0};
}

export const westernMarks=[];
export function prepareWesternMarks(){
  if(inventory.length&&!westernMarks.length)westernMarks.push(
    ...inventory.map(m=>projectMark(localiseOndoTower(m))),
    ...mizushimaBuoys.map(projectMark),...ondoBuoys.map(projectMark));
}
prepareWesternMarks();
