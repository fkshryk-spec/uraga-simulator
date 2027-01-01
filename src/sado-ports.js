import crossings from '../data/sado-berths.json' with {type:'json'};
import {izuApproach} from './izu-ports.js';
export const sadoSites=crossings;
export const sadoStarts={};
const index=new Map();
for(const s of crossings){
  for(const [n,ja,en] of [[0,'',''],[20,'・入港',' · approach'],[40,'・係留',' · berth']]){
    index.set(s.part+n,s);
    sadoStarts[s.part+n]=[s.name+ja+(s.minutes===160?'（冬期休航・模擬）':''),s.en+en+(s.minutes===160?' (winter suspension · sim)':'')];
  }
}
export const sadoSite=(id,n)=>id==='sadoRun'?index.get(+n):undefined;
export const sadoFits=(p,s)=>!p||!!s&&s.length<=(p.preferred==='jetfoil30'?50:150)&&(s.draft??s.drafts?.loaded??3)<7.5;
export function sadoApproach(s,part,ship,projection){
  if(!sadoFits(s,ship))throw new RangeError('佐渡・模擬岸壁の対象船外');
  if(part===s.part+40)return izuApproach(s,s.part+20,ship,projection);
  return {site:s,quay:false,points:part===s.part?s.line:s.line.slice(-4),short:part!==s.part};
}
export function sadoNote(s,en){
  const t=Math.floor(s.minutes/60),m=String(s.minutes%60).padStart(2,'0');
  return (en?'Timetable ':'公表所要 ')+t+(en?'h ':'時間')+m+(en?'min':'分')+
    (s.minutes===160?(en?' · winter suspension, simulation only':'・冬期休航中も模擬航行可'):'');
}
