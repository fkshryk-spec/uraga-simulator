import {westMarks as inventory} from '#area-data';
import {project} from './coordinates.js';
import {kudakoTower} from './kudako-terrain.js';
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

// JCG 6th district, Kurushima west entrance. Chart references only, no physical buoys.
// https://www.kaiho.mlit.go.jp/06kanku/safety/kurushima-keiroshitei.html
export const westVirtual=[['A',132+53/60+55/3600,34+9/60+24/3600],['B',132+55/60+5/3600,34+9/60+37/3600]]
  .map(([id,lon,lat])=>({lon,lat,...project(lon,lat),type:'virtual',name:'来島海峡航路西口'+id+'（仮想AIS）',
      ais:'V/KURUSHIMA-WEST-'+id,en:'V/KURUSHIMA-WEST-'+id}));
export const westernMarks=[];
export function prepareWesternMarks(){
  if(inventory.length&&!westernMarks.length)westernMarks.push(
    ...inventory.map(m=>projectMark(kudakoTower(localiseOndoTower(m)))),
    ...mizushimaBuoys.map(projectMark),...ondoBuoys.map(projectMark),...westVirtual);
}
prepareWesternMarks();
