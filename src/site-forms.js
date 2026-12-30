import {installLandmark} from './landmark-model.js';

export function siteForms(group,area,parts){
  const pack=typeof SITE_FORM_GLB==='undefined'?null:SITE_FORM_GLB[area];
  return installLandmark(group,pack,parts);
}

// A leading light pivots about the optical centre. Keep the dayboard and
// deck at their original level. Only the shaft below it follows the DEM.
export async function leadingForm(group,mesh,index,nominal,actual){
  if(!await siteForms(group,'kanmon',[{mesh,key:'Lead'+index}]))return;
  if(Math.abs(nominal-actual)<.001)return;
  const g=mesh.geometry.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y>=-2.6)continue;
    const next=y<=-nominal?y+nominal-actual:-2.6+(y+2.6)*(actual-2.6)/(nominal-2.6);
    p.setY(i,next);
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  mesh.geometry=g;
}

// Replace only the static structures of an assembled site. Keep lamp points,
// procedural near detail, fitting positions and all chart transforms in place.
export function siteArea(type,row){
  const i=type==='stack'?1:2,lon=row[i],lat=row[i+1];
  return lon>=139.96?'chiba':lon<139.70&&lat>35.39?'yokohama':lat<35.49?'uraga':'tokyo';
}
export async function tokyoForm(T,group,area,key,material,shift=0){
  if(typeof SITE_FORM_GLB==='undefined')return;
  const fallback=group.children.filter(o=>o.isMesh);
  const mesh=new T.Mesh(new T.BufferGeometry(),material);
  if(!await siteForms(group,area,[{key,mesh}])||!group.parent)return;
  mesh.name=group.name;mesh.position.z=shift;
  mesh.layers.mask=fallback.at(-1)?.layers.mask??1;
  const removed=new Set();
  for(const old of fallback){
    old.removeFromParent();
    old.geometry.dispose();old.dispose?.();
    if(old.material!==material)removed.add(old.material);
  }
  for(const mat of removed)mat.dispose();
  group.add(mesh);
}

// Replace only rows that passed the live shore mask. Other cargo, signage,
// terminal lights and the additional close-range equipment stay in place.
export async function gantryForms(T,group,material,steel,cranes){
  if(!cranes.size||typeof SITE_FORM_GLB==='undefined')return;
  const parts=Array.from(cranes,([key,rows])=>{
    const mesh=new T.InstancedMesh(new T.BufferGeometry(),material,rows.length);
    mesh.name=key;mesh.layers.mask=steel.layers.mask;
    rows.forEach(([x,y],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,0)));
    return {key,mesh};
  });
  if(!await siteForms(group,'gantry',parts)||!group.parent)return;
  const slots=Array.from(cranes.values()).flat().sort((a,b)=>a[2]-b[2]);
  // Compact both arrays together, so the unused placeholders and their
  // shadows leave the draw calls without perturbing cargo paint or sockets.
  for(const attrib of [steel.instanceMatrix,steel.instanceColor]){
    let offset=0,last=0;
    const w=attrib.itemSize;
    for(const [,,first,end] of slots){
      attrib.array.copyWithin(offset*w,last*w,first*w);
      offset+=first-last;last=end;
    }
    attrib.array.copyWithin(offset*w,last*w,steel.count*w);
    attrib.needsUpdate=true;
  }
  for(const [,,first,last] of slots)steel.count-=last-first;
  steel.computeBoundingSphere();
  for(const {mesh} of parts){
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}
