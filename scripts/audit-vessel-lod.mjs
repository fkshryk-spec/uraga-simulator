// Run after node scripts/vessel-lod.mjs. Optional argument is a local
// destination for the per-heading measurements. No production files changed.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {readModels,overlap} from './vessel-projection.mjs';
import {vesselLodPacks,vesselLodSources,vesselLodStyle} from '../src/vessel-lod.js';
import {packGeometry} from '../build-meshopt.mjs';

// Frozen mappings used by the former distance styles in boats/vessel-kind.
// Keep the original Y scaling: far traffic used a 100 by 16 metre frame.
// The 200 m domestic style shared the same far AIS class as the global hull.
const previous={
  shirahama:['traffic-ferry','traffic-ferry',79.1,18],
  coastal499:['coastal499Mid','traffic-cargo',75,12],
  box499:['box499Mid','traffic-container',77.5,12.5],
  oil499:['oil499Mid','traffic-tanker',63,10],
  cement499:['cement499Mid','traffic-cargo',75,12],
  cargo:['cargoFar','traffic-container',200,32],
  jpFeeder:['jpFeederFar','traffic-container',200,32],
  container364:['container364Far','traffic-container',364,51],
  container400:['container400Far','traffic-container',400,61.3]
};
const traffic=await readModels('assets/vehicles/traffic.glb');
function baseline(id){
  if(!previous[id])return [];
  const [mid,far,length,beam]=previous[id];
  return [mid,far].map(key=>{
    const g=traffic.get(key);
    if(!key.startsWith('traffic-'))return g;
    const scale=[beam/16,Math.sqrt(length*beam/1600),length/100];
    return {...g,position:g.position.map((v,i)=>v*scale[i%3])};
  });
}

const report={widthPerLength:1024,headingDegrees:[0,45,90,135,180,225,270,315],packs:{},models:{}};
let total=0;
for(const pack of vesselLodPacks){
  const path='assets/vehicles/'+pack+'.glb',bytes=readFileSync(path);
  const data=gzipSync(packGeometry(bytes),{level:9}).toString('base64');
  const wrapped=Buffer.byteLength('document.currentScript.areaData="'+data+'";');
  const lod=await readModels(path);
  const stats=report.packs[pack]={glb:bytes.length,js:wrapped,count:lod.size/2};
  total+=wrapped;
  for(const id of vesselLodSources[pack].split(' ')){
    const source=(await readModels('assets/fleet/'+id+'.glb')).values().next().value;
    const mid=lod.get(vesselLodStyle(id).key),far=lod.get(vesselLodStyle(id,true).key);
    const old=baseline(id);
    const scores=overlap(source,[mid,far,...old],report.widthPerLength);
    function measurement(mesh,values){
      let top=-Infinity;
      for(const n of mesh.indices)top=Math.max(top,mesh.position[n*3+1]);
      return {triangles:mesh.indices.length/3,top,headings:values,
        mean:values.reduce((a,b)=>a+b)/8,worst:Math.min(...values)};
    }
    report.models[id]={pack,source:{triangles:source.indices.length/3,top:source.max.y},
      mid:measurement(mid,scores[0]),far:measurement(far,scores[1])};
    if(old.length){
      report.models[id].oldMid=measurement(old[0],scores[2]);
      report.models[id].oldFar=measurement(old[1],scores[3]);
    }
  }
  console.log(pack,stats.count,wrapped);
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log('Delivered JS bytes if every group was requested',total);
for(const [stage,target] of [['mid',.954],['far',.896]]){
  const bad=Object.entries(report.models).filter(([,m])=>m[stage].mean<target);
  console.log(stage,'below mean target',bad.map(([name,m])=>[name,m[stage].mean.toFixed(3)]));
}
