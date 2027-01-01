// Shared across the independent main / distant-seas bundles. Only immutable
// CPU templates are cached. Each owner keeps its usual geometry lifetime.
const key=Symbol.for('uraga.pier.v1');
const library=globalThis[key]??={parts:new Map(),waiting:[],sites:[]};
export function readParts(model){
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry.applyMatrix4(o.matrixWorld);
    g.name=o.name;g.userData.blender=o.name;
    library.parts.set(o.name,g);o.material.dispose();
  });
  for(const entry of library.waiting.splice(0)){
    const geometry=entry.ref.deref();
    if(geometry)fit(geometry,entry);
  }
  for(const item of library.sites.splice(0)){
    const root=item.ref.deref();
    if(root&&!root.userData.closed)installSites(root,item.rows,item.T);
  }
}
export function hasPortPart(name){return library.parts.has(name);}
export function loadParts(loader){
  if(!library.promise)library.promise=loader().then(readParts).catch(e=>{
    library.promise=null;console.warn('Pier models',e);
  });
  return library.promise;
}
function fit(g,entry){
  const {name,x,y,z,top}=entry,source=library.parts.get(name);
  if(!source)return;
  const phase=g.getAttribute('plantPhase');
  g.dispose();g.copy(source);
  if(phase)g.setAttribute('plantPhase',phase);
  g.userData={blender:name};
  const pos=g.attributes.position;
  if(top!=null){
    for(let i=0;i<pos.count;i++){
      const radius=z+(top-z)*(pos.getY(i)+.5);
      pos.setXYZ(i,pos.getX(i)*radius,pos.getY(i)*y,pos.getZ(i)*radius);
    }
    g.computeVertexNormals();
  }else g.scale(x,y,z);
  g.computeBoundingBox();g.computeBoundingSphere();
}
// The title card and offline/failed fetch keep the cheap original outline.
// Resolve late arrivals in place so hundreds of instances share one swap.
export function portForm(T,name,x=1,y=1,z=1,top){
  const entry={name,x,y,z,top};
  if(library.parts.has(name)){
    const g=new T.BufferGeometry();fit(g,entry);return g;
  }
  const g=top!=null?new T.CylinderGeometry(top,z,y,name==='Cable'?6:16):
    name==='Masonry'?new T.BoxGeometry(x,y,z,2,1,2):
    name==='Dome'||name==='Globe'||name==='Canopy'||name==='Grove'||name==='Basalt'||name==='Rock'?new T.SphereGeometry(x,14,10,0,Math.PI*2,0,name==='Dome'?Math.PI/2:Math.PI):
    new T.BoxGeometry(x,y,z);
  if(['Grove','Basalt','Revetment','WaveArmour'].includes(name)){
    const rgb=new Float32Array(g.attributes.position.count*3).fill(1);
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  }
  if(globalThis.document&&typeof WeakRef!=='undefined'&&!library.parts.size){
    if(library.waiting.length>2500)library.waiting=library.waiting.filter(item=>item.ref.deref());
    library.waiting.push({...entry,ref:new WeakRef(g)});
  }
  return g;
}
export const portRound=(T,name,top,bottom,h)=>portForm(T,name,1,h,bottom,top);
import {agedQuay} from './coast-finish.js';
export function installSites(root,rows,T){
  if(!rows.size)return;
  if(!library.parts.size){
    if(globalThis.document&&typeof WeakRef!=='undefined')library.sites.push({ref:new WeakRef(root),rows,T});
    return;
  }
  // Keep GPU memory local to one cell and preserve the original footprint,
  // material tint and collision-independent transforms even after restart.
  const material=agedQuay(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  root.userData.pierMaterial=material;
  for(const [name,entries] of rows){
    const geom=library.parts.get(name);
    if(!geom)continue;
    const mesh=new T.InstancedMesh(geom.clone(),material,entries.length);
    mesh.name='Pier · '+name;
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.layers.enable(12);
    entries.forEach(([matrix,first,last,post,end],i)=>{
      mesh.setMatrixAt(i,matrix);
      const below=new T.Matrix4().makeScale(.0001,.0001,.0001).setPosition(0,-100,0);
      for(let j=first;j<last;j++)root.userData.blocks.setMatrixAt(j,below);
      for(let j=post;j<end;j++)root.userData.drums.setMatrixAt(j,below);
    });
    root.add(mesh);
  }
  for(const m of [root.userData.blocks,root.userData.drums])if(m)m.instanceMatrix.needsUpdate=true;
}
