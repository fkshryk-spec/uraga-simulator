// Compact source records live separately from the Uraga legal reference points.
// JCG, Tokyo Metropolitan Government and NGA references: TOKYO-BAY-LANDMARKS.md.
import entries from '../data/bay-aids.json' with {type:'json'};
import marks from '../data/marks.json' with {type:'json'};
import {project} from './coordinates.js';

const morse={A:'.-',B:'-...',C:'-.-.',D:'-..',K:'-.-',N:'-.',U:'..-'};
function pulses(pattern,period,colors){
  if(pattern==='F'||pattern==='Dir')return [[0,period]];
  if(pattern==='Iso')return [[0,period*.5]];
  if(pattern==='Oc')return [[0,period*.75]];
  if(pattern==='Al')return [[0,period/2,colors[0]],[period/2,period,colors[1]]];
  if(pattern==='Q(6)+LFl')return [...Array.from({length:6},(_,j)=>[j,j+.42]),[7,9]];
  if(pattern.startsWith('Mo')){
    let t=0;
    return Array.from(morse[pattern[3]],code=>{
      const stop=t+(code==='.'?.45:1.35);
      const slot=[t,stop];t=stop+.45;return slot;
    });
  }
  return pattern==='Fl(2)'?[[0,.45],[1.6,2.05]]:[[0,.45]];
}
const abbr={white:'W',green:'G',red:'R',yellow:'Y',orange:'Or'};
function make({period,pattern,signal,rangeNm,arc,fixedRangeNm,greenRangeNm,...m}){
  if(m.type==='virtual')return {...m,...project(m.lon,m.lat),bayAid:true};
  const colors=signal.split(';');
  const light={
    period,tint:colors[0],intervals:pulses(pattern,period,colors),arc,
    character:[pattern==='Dir'?'Dir F':pattern,colors.map(c=>abbr[c]).join(''),period===1?'':period+'s'].join(' ').trim(),
    rangeNm:rangeNm??(m.type==='buoy'?4:5)
  };
  // Keep the listed characteristic on the chart. The time-stamped notice
  // suppresses the emitted light, not its unlit structure or pick target.
  if(m.unlitSince)light.unlitSince=Date.parse(m.unlitSince);
  // The sector lights share a single lantern position. Bearings are true,
  // looking towards the lamp. The red sector has a shorter nominal range.
  if(pattern==='Dir')light.sectors=[[42,44.5,'red',7],[44.5,46.5,'white',8],[46.5,49,'green',8]];
  if(fixedRangeNm)light.fixedRangeNm=fixedRangeNm;
  if(greenRangeNm)light.greenRangeNm=greenRangeNm;
  if(!rangeNm)m.rangeEstimate=true;
  if(!m.focusHeight){
    m.focusEstimated=true;
    m.focusHeight=m.type==='buoy'?5.96:7;
  }
  if(m.type==='light')m.fixture=true;
  if(pattern==='Q(6)+LFl')m.southCardinal=true;
  return {...m,...project(m.lon,m.lat),light,bayAid:true};
}
export const newBayAids=entries.map(make);
export const timberLight=newBayAids.find(m=>m.source.endsWith('M 6427.80'));
export const bayMarks=[...marks.map(m=>({...m,...project(m.lon,m.lat)})),...newBayAids];

