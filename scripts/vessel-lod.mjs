// Build static distance meshes from the matching single-mesh Blender GLBs.
// node scripts/vessel-lod.mjs [lodCore lodBox ...]
// Keep the original painted vertices. Simplify small fittings and combine
// stack panels. No propulsion, manoeuvring or navigation data are changed.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {vesselLodPacks,vesselLodSources,vesselLodStyle} from '../src/vessel-lod.js';
import {readModels,visibility,projection} from './vessel-projection.mjs';

function surfaces(g) {
  const {position:p,indices:t,min,max}=g, {hit,edge}=visibility(g);
  const k=360/(max.z-min.z);
  // Blender has already split vertices at sharp edges. Score complete flat
  // surfaces together rather than leaving a missing triangle in a quad.
  const links=new Int32Array(p.length/3).fill(-1);
  function root(i){
    while(links[i]>=0)i=links[i];
    return i;
  }
  for(let j=0;j<t.length;j+=3){
    const base=root(t[j]);
    for(let i=1;i<=2;i++){
      const other=root(t[j+i]);
      if(base!==other)links[other]=base;
    }
  }
  const map=new Map();
  for(let j=0;j<t.length;j+=3){
    const id=root(t[j]);
    if(!map.has(id))map.set(id,{tri:[],hit:0,edge:0,area:0,y:-Infinity,tip:0});
    const f=map.get(id);
    f.tri.push(j);
    const a=t[j]*3,b=t[j+1]*3,c=t[j+2]*3;
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    f.area+=Math.sqrt((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2)*k*k*.5;
    f.hit+=hit[j/3];
    f.edge+=edge[j/3];
    for(const i of [a,b,c]){
      f.y=Math.max(f.y,p[i+1]);
      if(p[i+1]===max.y)f.tip|=1;
      if(p[i+2]===max.z)f.tip|=2;
      if(p[i+2]===min.z)f.tip|=4;
      if(p[i]===min.x)f.tip|=8;
      if(p[i]===max.x)f.tip|=16;
    }
  }
  const faces=[],panels=[];
  for(const f of map.values()){
    if(!f.tip&&f.y<0)continue;
    // Protect hull plates even where fittings occlude the paint. A thin
    // skyline feature can be cheap in area but important at every distance.
    f.score=(f.hit+f.edge*8+f.area*2)/f.tri.length;
    const panel=g.max.z>90&&stackPanel(g,f);
    if(panel)panels.push(panel);else faces.push(f);
  }
  // Keep the most visible surface supporting each dimension. Keeping all
  // vertices at the widest hull station can starve the rest of the vessel.
  let tips=0;
  for(const f of faces.sort((a,b)=>b.score-a.score)){
    const mask=f.tip;
    f.tip=!!(mask&~tips);
    if(f.tip)f.score=Infinity;
    tips|=mask;
  }
  return {faces:faces.sort((a,b)=>b.score-a.score),panels};
}

function simplify(g,{faces,panels},budget,far,feeder){
  const keep=new Uint8Array(g.indices.length/3);
  let n=0;
  for(const f of faces){
    if(n>=budget&&!f.tip)break;
    for(const j of f.tri)keep[j/3]=1;
    n+=f.tri.length;
  }
  if(feeder&&!far){
    for(const f of faces)if(feederDetail(g,f))for(const j of f.tri)keep[j/3]=1;
  }
  const selected=g.indices.filter((_,i)=>keep[Math.floor(i/3)]);
  return {...g,indices:Uint32Array.from([...selected,...panelIndices(g,panels,far)])};
}

export function reduceModel(g,id){
  const faces=surfaces(g);
  const count=g.indices.length/3;
  const feeder=id==='cargo'||id==='jpFeeder';
  // Long flight decks and historic cruisers have a high proportion of
  // thin superstructure. Leave more triangles for their mid-range mesh.
  const fine=/^(carrier|light)/.test(id);
  const mid=faces.panels.length?1150:Math.min(fine?2400:1800,Math.round(count*.34));
  const far=faces.panels.length?490:Math.min(900,Math.round(count*.19));
  return [false,true].map(level=>{
    const reduced=simplify(g,faces,level?far:mid,level,feeder);
    if(feeder)reduced.shade=tierShadows(g,faces.panels);
    if(id==='lng')reduced.indices=Uint32Array.from([...reduced.indices,...covers(g,level)]);
    return faces.panels.length?reduced:fillCoverage(g,faces,reduced,level);
  });
}

// Find the three faces of the 40-foot stacks by their actual dimensions
// in the Blender source. Unlike the ribbing and tiny lock fittings, these
// carry whole tier colours and must not disappear at a distance.
function stackPanel(g,f){
  if(f.tri.length!==2)return;
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const j of f.tri)for(let k=j;k<j+3;k++){
    for(let r=0;r<3;r++){
      const v=g.position[3*g.indices[k]+r];
      lo[r]=Math.min(lo[r],v);hi[r]=Math.max(hi[r],v);
    }
  }
  const [x,y,z]=hi.map((v,r)=>v-lo[r]);
  const close=(a,b)=>Math.abs(a-b)<.01;
  const width=close(x,2.434),height=close(y,2.591),length=close(z,12.192);
  if(!((width&&height&&!z)||(width&&length&&!y)||(height&&length&&!x)))return;
  const axis=x?0:1;
  return {lo,hi,axis,key:[axis,...lo.filter((v,i)=>i!==axis),...hi.filter((v,i)=>i!==axis)].join(','),f};
}

// Coalesce contiguous rectangles on a single plane at one height, never
// across a step, deck gap or change of tier. Preserve the original corner
// positions and colour samples at both ends of each contiguous span.
function panelIndices(g,panels,far){
  const out=[],groups=new Map();
  for(const panel of panels){
    const {key,axis,lo,hi,f}=panel;
    if(!far&&(g.max.z<150||hi[2]>lo[2])){
      for(const j of f.tri)out.push(g.indices[j],g.indices[j+1],g.indices[j+2]);
    }else{
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(panel);
    }
  }
  for(const group of groups.values()){
    const axis=group[0].axis;
    group.sort((a,b)=>a.lo[axis]-b.lo[axis]);
    for(let i=0;i<group.length;){
      const first=group[i++];
      let last=first;
      // Preserve bands on vertical container stacks. A change of colour
      // every two tiers still reads at low projected pixel heights.
      let count=1;
      while(i<group.length&&group[i].lo[axis]-last.hi[axis]<.09&&(!axis||count<2)){
        last=group[i++];count++;
      }
      const corners=[];
      for(const j of last.f.tri)for(let k=j;k<j+3;k++)corners.push(g.indices[k]);
      for(const j of first.f.tri)for(let k=j;k<j+3;k++){
        const n=g.indices[k],p=g.position;
        if(first===last||p[n*3+axis]===first.lo[axis])out.push(n);
        else{
          const q=corners.find(v=>[0,1,2].every(r=>p[3*v+r]===(r===axis?last.hi[r]:p[n*3+r])));
          if(q===undefined)throw new Error('Missing stack corner');
          out.push(q);
        }
      }
    }
  }
  return out;
}

// If gear and railings have displaced a broad sheet, recover that surface
// by filling in regions with no coverage, from independent angled views.
function fillCoverage(g,group,reduced,far){
  const d=g.max.z-g.min.z,k=660/d,width=740,height=Math.ceil((g.max.y+.024*d)*k)+4;
  const votes=new Uint32Array(g.indices.length/3);
  let missing=0,total=0;
  const frame={width,height,k,floor:0};
  for(let i=0;i<9;i++){
    const az=i*40+3, tilt=.15+i*.05;
    const src=projection(g,az,tilt,frame,true),dst=projection(reduced,az,tilt,frame,false);
    for(let j=0;j<src.length;j++){
      const face=src[j]-1;
      if(face<0)continue;
      total++;
      if(!dst[j]){
        votes[face]++;
        missing++;
      }
    }
  }
  let deficit=missing-total*(far ? .057 : .022);
  if(deficit<0)return reduced;
  const candidates=[];
  for(const f of group.faces){
    let n=0;
    for(const j of f.tri)n+=votes[j/3];
    if(n)candidates.push([n/f.tri.length,n,f]);
  }
  const idx=Array.from(reduced.indices);
  for(const [,n,f] of candidates.sort((a,b)=>b[0]-a[0])){
    for(const j of f.tri)idx.push(g.indices[j],g.indices[j+1],g.indices[j+2]);
    deficit-=n;
    if(deficit<=0||idx.length>=3*(far?2250:4500))break;
  }
  return {...reduced,indices:Uint32Array.from(idx)};
}

// Recover the four large spherical tank covers from the actual painted
// vertices. The station offsets and ring angles identify the surface in
// src/lng-carrier.js. Thin ribs use a larger radius; omit those at distance.
function covers(g,far){
  const out=[],p=g.position;
  for(const z of [-79,-34.5,10,54.5]){
    const ring=Array.from({length:13},()=>Array(40));
    const start=Math.asin(4.97/21.1),top=Math.acos(2.12/21.1);
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1]-11.55,d=p[i+2]-z;
      const r=Math.hypot(x,y,d);
      if(Math.abs(r-21.1)>.04)continue;
      const h=Math.asin(y/21.1);
      const row=Math.round(12*(h-start)/(top-start));
      if(!(row>=0&&row<=12)||Math.abs(h-start-row*(top-start)/12)>.0001)continue;
      const angle=Math.atan2(x,d)*20/Math.PI;
      if(Math.abs(angle-Math.round(angle))>.014)continue;
      const col=(Math.round(angle)+40)%40;
      const color=g.color.getX(i/3);
      if(ring[row][col]===undefined||color>g.color.getX(ring[row][col]))ring[row][col]=i/3;
    }
    const step=far?4:2;
    for(let i=0;i<12;i+=3)for(let j=0;j<40;j+=step){
      const n=(j+step)%40;
      const a=ring[i][j],b=ring[i][n],c=ring[i+3][n],d=ring[i+3][j];
      if([a,b,c,d].some(v=>v===undefined))throw new Error('Tank surface changed');
      out.push(a,b,c,a,c,d);
    }
  }
  return out;
}

// At 1 px/m the 5 cm gap between tiers is much smaller than a pixel.
// Bake gentle occlusion into the bottom of the outermost painted side
// panels. Keep their positions, span, tops, and the paint's RGB ratios.
function tierShadows(g,panels){
  const shade=new Map();
  for(const {axis,lo,f} of panels){
    if(axis!==1)continue;
    for(const j of f.tri)for(let k=j;k<j+3;k++){
      const n=g.indices[k];
      if(g.position[n*3+1]===lo[1])shade.set(n,.46);
    }
  }
  return shade;
}

// Keep the outward faces of all six deckhouse window rows, bridge band,
// signal mast, radar, and foremast at the stations in src/container.js.
function feederDetail(g,f){
  const p=g.position;
  let x=0,y=0,z=0;
  for(const j of f.tri)for(let k=j;k<j+3;k++){
    const n=g.indices[k]*3;
    x+=p[n];y+=p[n+1];z+=p[n+2];
  }
  const count=f.tri.length*3;
  x=Math.abs(x/count);y/=count;z/=count;
  if(y>12&&z< -85)return true;
  if(z<=54||z>=71)return false;
  if(y>31.65)return true;
  if(y>28.5)return f.hit>0||f.area>2;
  if(y<10.7)return false;
  return Math.abs(x-9.985)<.003||Math.abs(z-55.515)<.003||Math.abs(z-68.885)<.003;
}

// A small GLB writer for one indexed, vertex-painted mesh per LOD.
// Both levels share original positions and paint; the indices select
// their detail. Sharp edges are split by Blender. mountFleet computes
// face normals at decode, avoiding a second copy in the asset.
export function encodePack(models){
  const nodes=[],meshes=[],accessors=[],bufferViews=[],parts=[];
  let byteLength=0;
  function append(data,target,info){
    const size=data.byteLength;
    const padding=(4-size%4)%4;
    parts.push(Buffer.from(data.buffer,data.byteOffset,size),Buffer.alloc(padding));
    const bufferView=bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:size,target})-1;
    byteLength+=size+padding;
    return accessors.push({...info,bufferView})-1;
  }
  for(const [name,g] of models){
    if(!name.startsWith('mid-'))continue;
    const far='far-'+name.slice(4);
    const levels=[[name,g],[far,models.get(far)]];
    if(levels[1][1]?.position!==g.position)throw new Error('Missing companion '+far);
    const map=new Map(),pos=[],rgb=[];
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    const indices=levels.map(([,mesh])=>mesh.indices.map(n=>{
      if(!map.has(n)){
        map.set(n,map.size);
        for(let i=0;i<3;i++){
          const v=g.position[n*3+i];
          min[i]=Math.min(min[i],v);
          max[i]=Math.max(max[i],v);
          pos.push(v);
          rgb.push(Math.round(Math.max(0,Math.min(1,g.color.getComponent(n,i)*(g.shade?.get(n)??1)))*65535));
        }
        rgb.push(65535);
      }
      return map.get(n);
    }));
    const count=map.size;
    if(!count||count>=65535)throw new Error('Unexpected vertex count in '+name);
    const attributes={
      POSITION:append(new Float32Array(pos),34962,{componentType:5126,count,type:'VEC3',min,max}),
      COLOR_0:append(new Uint16Array(rgb),34962,{componentType:5123,normalized:true,count,type:'VEC4'})
    };
    levels.forEach(([key],i)=>{
      const idx=indices[i];
      const index=append(new Uint16Array(idx),34963,{componentType:5123,count:idx.length,type:'SCALAR'});
      const mesh=meshes.push({name:key,primitives:[{attributes,indices:index}]})-1;
      nodes.push({name:key,mesh});
    });
  }
  const doc={asset:{version:'2.0',generator:'Uraga vessel-lod.mjs (derived from onboard Blender fleet)'},
    scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,accessors,bufferViews,buffers:[{byteLength}]};
  const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32);
  const jsonSize=json.length+pad.length;
  const header=Buffer.alloc(20),bin=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+jsonSize+byteLength,8);
  header.writeUInt32LE(jsonSize,12);header.write('JSON',16);
  bin.writeUInt32LE(byteLength,0);bin.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([header,json,pad,bin,...parts]);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const pack of process.argv.length>2?process.argv.slice(2):vesselLodPacks){
    if(!vesselLodPacks.includes(pack))throw new Error('Unknown ship pack '+pack);
    const models=new Map();
    for(const id of vesselLodSources[pack].split(' ')){
      const source=await readModels('assets/fleet/'+id+'.glb');
      if(source.size!==1)throw new Error('Expected static hull '+id);
      const [mid,far]=reduceModel(source.values().next().value,id);
      models.set(vesselLodStyle(id).key,mid);
      models.set(vesselLodStyle(id,true).key,far);
    }
    const glb=encodePack(models);
    writeFileSync('assets/vehicles/'+pack+'.glb',glb);
    console.log(pack,models.size+' meshes',glb.length+' bytes');
  }
}
