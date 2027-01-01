import * as T from 'three';
import {woodMaterial} from './wooded-banks.js';
import samples from '../data/cape-relief.json' with {type:'json'};

// WorldCover 2021 v200 tree cover -> estimated plant sites, clear of the
// compiled buildings. Canopy height is a separate assumption, not a DEM
// shift or a point-cloud measurement. The visual ground supplies root Y.
export function capeStands(ground){
  const cells=new Map(),size=248;
  let seed=2030;
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<samples.stands.length;i+=2){
    const x=samples.stands[i],z=samples.stands[i+1],y=ground(x,z);
    if(y<3.4)continue;
    const a=Math.floor(x/size),b=Math.floor(z/size),key=a*1024+b;
    if(!cells.has(key))cells.set(key,{x:size*(a+.5),z:size*(b+.5),trees:[]});
    const open=Math.min(1,(y-3.4)/14),mix=.5+.25*Math.cos(.027*x+.011*z)+.25*Math.sin(.014*x-.036*z);
    const h=3+open*(2.7+3.4*mix+3.6*roll()),w=6.0+open*(3.6+3.2*roll());
    cells.get(key).trees.push({x,y,z,h,w,angle:roll()*Math.PI*2,k:.76+.32*roll(),kind:roll()});
  }
  return cells;
}

// Merge adjacent 248 m source cells for draw submission. Keep each local
// selection order, so lower detail retains exactly the same root positions.
export function mergeCapeCells(cells){
  const batches=new Map(),size=496;
  for(const c of cells.values()){
    const x=Math.floor(c.x/size),z=Math.floor(c.z/size),key=x*1024+z;
    if(!batches.has(key))batches.set(key,{x:size*(x+.5),z:size*(z+.5),cells:[]});
    batches.get(key).cells.push(c);
  }
  return [...batches.values()];
}

// Each stand shares a local origin at all distances. Use the existing
// authored models: single stems, compact groups and broader canopy banks.
export function capeLevels(cell,asset,material){
  const lod=new T.LOD(),matrix=new T.Matrix4(),tint=new T.Color();
  lod.position.set(cell.x,0,cell.z);
  // Equal projected canopy area per source sample at lower density.
  // Reuse every third middle root at far range to limit lateral popping.
  for(const [level,range,stride,width] of [['near',0,1,1],['middle',460,6,2.28],['far',1520,18,3.78]]){
    const sets=new Map(),group=new T.Group();group.name='Cape '+level;
    for(const local of cell.cells)for(let i=0;i<local.trees.length;i+=stride){
      const row=local.trees[i];
      const name=level!=='near'?'WoodGrove':row.h<5.7?'WoodBrush':row.kind<.47?'WoodLaurel':'WoodOak';
      if(!sets.has(name))sets.set(name,[]);
      sets.get(name).push(row);
    }
    for(const [name,rows] of sets){
      const geo=asset.getObjectByName(name).geometry;
      if(!geo.boundingBox)geo.computeBoundingBox();
      const top=geo.boundingBox.max.y;
      const mesh=new T.InstancedMesh(geo,material,rows.length);
      mesh.name=name;
      rows.forEach(({x,y,z,h,w,angle,k,kind},i)=>{
        const factor=w*width/10;
        matrix.makeRotationY(angle);
        matrix.scale(new T.Vector3(factor,(h+1.15)/top,factor*(.86+.27*kind)));
        matrix.setPosition(x-cell.x,y-1.15,z-cell.z);
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,tint.setRGB(k*(.79+.22*kind),k*1.06,k*(.97+.15*kind)));
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    lod.addLevel(group,range,.08);
  }
  return lod;
}

export function capeForest(scene,parent){
  if(!scene.userData.decodeLandmark||typeof WINTER_WOOD_GLB==='undefined')return null;
  const group=new T.Group();
  group.name='Cape woodland';
  group.visible=false;
  parent.add(group);
  let lastLow,loading,asset,material,waiting,failed=false;
  const ready={value:false};
  const update=(position,ground,on,low)=>{
    const wanted=on&&!failed&&Math.hypot(position.x+660,position.z+678)<(low?4100:8500);
    group.visible=wanted&&ready.value;
    if(!wanted)return;
    if(!loading){
      loading=scene.userData.decodeLandmark(WINTER_WOOD_GLB).then(a=>{
        asset=a;material=woodMaterial(T,scene);
      }).catch(()=>{failed=true;});
    }
    if(!asset)return true;
    if(!waiting)waiting=mergeCapeCells(capeStands(ground));
    for(let i=0;i<1&&waiting.length;i++)group.add(capeLevels(waiting.pop(),asset,material));
    ready.value=waiting.length===0;
    group.visible=ready.value;
    if(!ready.value)return true;
    if(lastLow===low)return false;
    lastLow=low;
    for(const lod of group.children){
      // Low detail keeps a thin forest skyline without individual stems.
      lod.autoUpdate=!low;
      if(low)lod.children.forEach((m,j)=>{m.visible=j===2;});
    }
  };
  update.ready=ready;
  return update;
}
