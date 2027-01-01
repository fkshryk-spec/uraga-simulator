// Tanegashima, offshore appearance in the Ryukyu render plane. This overlay
// never writes to chart elevation, collision rings, routing or depth data.
const X=-852002.544428804,Z=1727520;
const layout=(ix,iz,w,h,pitch,offset)=>({
  x:91.478297+ix*256,z:74.370223+iz*256,w:w*256,h:h*256,
  cols:w*256/pitch+1,rows:h*256/pitch+1,pitch,offset
});
const rim=layout(-3340,6737,16,20,32,0);
const core=layout(-3332,6744,7,6,8,rim.rows*rim.cols);
const ridge=layout(-3354,6726,31,32,64,core.offset+core.rows*core.cols);
const margin=(g,x,z)=>Math.min(x-g.x,g.x+g.w-x,z-g.z,g.z+g.h-z);
const hits=(g,x,z,w,h)=>x<g.x+g.w&&x+w>g.x&&z<g.z+g.h&&z+h>g.z;
function ease(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);}
function annex(x,z){
  return Math.abs(x+318)<27&&Math.abs(z+438)<24||
    Math.abs(x-36)<22&&Math.abs(z+390)<22||
    Math.abs(x+458)<28&&Math.abs(z+216)<24;
}
function developed(x,z){
  const t=.83*x+.56*z,u=.83*z-.56*x;
  return Math.abs(u+244)<74&&t> -475&&t<180||
    x> -65&&x<310&&z< -60&&z> -174||x> -169&&x<55&&z> -379&&z< -110;
}

export function islandRelief(bytes){
  if(bytes.length!==ridge.offset+ridge.rows*ridge.cols)throw Error('Invalid coastal surface');
  function read(g,x,z){
    const a=(x-g.x)/g.pitch,b=(z-g.z)/g.pitch;
    const i=Math.min(g.cols-2,Math.max(0,Math.floor(a))),j=Math.min(g.rows-2,Math.max(0,Math.floor(b)));
    const n=g.offset+j*g.cols+i,u=a-i,v=b-j;
    const row=k=>bytes[k]+u*(bytes[k+1]-bytes[k]);
    const encoded=(1-v)*row(n)+v*row(n+g.cols);
    return encoded*(g===core ? .25 : g===rim ? .5 : 1)-4;
  }
  function sample(base){
    return (x,z,edge)=>{
      const d=margin(ridge,x,z);
      if(d<=0)return base(x,z,edge);
      const middle=margin(rim,x,z),inner=margin(core,x,z);
      let y=read(ridge,x,z);
      if(middle>0)y+=(read(rim,x,z)-y)*ease(middle/320);
      if(inner>0)y+=(read(core,x,z)-y)*ease(inner/80);
      if(edge)y=Math.min(y,Math.max(1.25,.48*y));
      if(d>=550)return y;
      const old=base(x,z,edge);
      return old+(y-old)*ease(d/550);
    };
  }
  function tint(color,x,y,z,slope){
    const d=margin(ridge,x,z);
    if(d<=0)return;
    const a=x-X,b=z-Z;
    const cliff=slope<.87||a>358&&y<26;
    const beach=y<4.8&&a<250&&b> -85;
    const lawn=developed(a,b)&&y>16&&y<20&&slope>.94;
    const pad=lawn&&(Math.abs((b+400)-.68*(a+154))<19||Math.abs(a-45)<17&&b> -300||b> -144||a< -127);
    const [r,g,k]=beach?[.56,.46,.325]:cliff?[.398,.27,.163]:y<4?[.22,.176,.121]:
      pad?[.52,.455,.37]:lawn?[.26,.30,.15]:[.064,.129,.049];
    const area=ease(d/550);
    const t=area*(.94+.14*Math.sin(.075*a+.035*b)+.09*Math.cos(.053*b-.063*a)+.1*Math.sin(.12*b+.09*a));
    color.setRGB(color.r*(1-area)+t*r,color.g*(1-area)+t*g,color.b*(1-area)+t*k);
  }
  return {sample,tint,occupied:(x,z)=>developed(x-X,z-Z)||annex(x-X,z-Z),intersects:(x,z,s)=>hits(ridge,x,z,s,s),
    spacing:(x,z,w,h)=>hits(core,x,z,w,h)?8:hits(rim,x,z,w,h)?32:hits(ridge,x,z,w,h)?64:256,
    // Interior cuts along changes of resolution must match the coarse face.
    boundary:(x,z)=>Math.abs(margin(core,x,z))<.01||Math.abs(margin(rim,x,z))<.01||Math.abs(margin(ridge,x,z))<.01};
}

async function surface(pack,readPack){
  const bytes=Uint8Array.from(atob(await readPack(pack)),c=>c.charCodeAt(0));
  const decoded=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return islandRelief(new Uint8Array(await new Response(decoded).arrayBuffer()));
}

// LP1's upper sections were gone in the 17 Dec 2026 report. The switch
// dates represent that observation and the contracted end of works (JST).
// Neither is an observation of the actual start or completion of removal.
export function padOneAt(epoch){
  if(epoch<Date.UTC(2026,11,16,15))return 'Pad1';
  return epoch>=Date.UTC(2027,2,31,15)?'Base1':'Strip1';
}

// Reuse two small Blender meshes. Ground the trees in the final triangles,
// retaining the exposed pale cliff ledges, sand and open working aprons.
function populate(T,model,land,material){
  const root=new T.Group();
  root.name='Yoshinobu';
  root.position.set(X,0,Z);
  const shapes=new Map(),cliffs=[],grove=[];
  model.traverse(m=>{
    if(!m.isMesh)return;
    if(m.name==='Pad1')shapes.set(m.name,m.geometry);
    if(['Canopy','Cliff','Strip1','Base1'].includes(m.name)){shapes.set(m.name,m.geometry);return;}
    const copy=m.clone();copy.material=material;copy.layers.enable(12);
    root.add(copy);
  });
  const part=new T.Object3D(),color=new T.Color();
  let seed=6744;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function put(list,x,y,z,w,h,d,angle,tone){
    if(list===grove&&(annex(x,z)||developed(x,z)))return;
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.y=angle;
    part.updateMatrix();list.push([part.matrix.clone(),tone]);
  }
  const ground=(x,z)=>land.ground(x+X,z+Z);
  for(let i=0;i<1560;i++){
    const x=rnd()*1920-1500,z=rnd()*2020-1390;
    if(developed(x,z)||(x> -280&&x<310&&z> -475&&z< -55)||x>320)continue;
    const y=ground(x,z);
    if(y<8||Math.abs(y-ground(x-12,z-8))>7)continue;
    const a=3.7+rnd()*5.8;
    put(grove,x,y-.5,z,a*1.77,a,a*1.29,rnd()*6,.49+.52*rnd());
    if(x< -600||z< -770)continue;
    for(let j=0;j<3;j++){
      const u=x+23*rnd()-11,v=z+20*rnd()-10,b=ground(u,v);
      if(b>8)put(grove,u,b,v,a*.88,a*(.56+.52*rnd()),a*.77,rnd()*6,.61+.55*rnd());
    }
  }
  // Broken marginal outcrops, tied to surveyed relief. Never populate open water.
  for(let i=0;i<1700;i++){
    const x=135+rnd()*568,z=-563+rnd()*935;
    if(developed(x,z))continue;
    const h=ground(x,z);
    if(h<2.25||h>10||Math.min(ground(x+14,z),ground(x,z+14))>2.5)continue;
    const n=.4+.6*rnd();
    put(cliffs,x,.22*h,z,4+5*n,Math.min(4.3,h*.67),5+2*n,.33+rnd()*.72,.71+.29*rnd());
  }
  for(const [key,rows] of [['Canopy',grove],['Cliff',cliffs]]){
    if(!rows.length||!shapes.has(key))continue;
    const mesh=new T.InstancedMesh(shapes.get(key),material,rows.length);
    rows.forEach(([m,a],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setScalar(a));});
    mesh.name=key;mesh.layers.enable(12);root.add(mesh);
  }
  land.root.add(root);
  const pad=root.getObjectByName('Pad1');
  return {
    date(epoch){pad.geometry=shapes.get(padOneAt(epoch))??shapes.get('Pad1');},
    dispose(){root.removeFromParent();root.children.forEach(m=>{if(m.isInstancedMesh)m.dispose();});}
  };
}

export function yoshinobu(T,{scene,readPack,decode,packs,material}){
  let active,layer,model,relief,pending=false,closed=false,retryAt=0;
  const free=g=>g?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  function detach(){
    layer?.dispose();layer=null;
    if(active&&scene.userData.coastalLand===active)active.refine(null,relief);
    active=null;
  }
  return {
    update(chart,camera,epoch){
      const land=scene.userData.coastalLand;
      const near=chart&&Math.hypot(camera.x-X,camera.z-Z)<(active?22600:20500);
      if(active&&(!near||active!==land||!land?.tiles))detach();
      if(closed||!near||!land?.tiles)return false;
      if(!pending&&(!model||!relief)&&performance.now()>=retryAt){
        pending=true;
        Promise.allSettled([
          model||decode(packs.yoshinobu,readPack),
          relief||surface(packs.yoshinobuDem,readPack)
        ]).then(([m,g])=>{
          pending=false;
          if(closed){if(!model)free(m.value);return;}
          model=m.value;relief=g.value;
          if(!model||!relief){retryAt=performance.now()+20000;console.warn('Tanegashima coast',m.reason??g.reason);}
        });
      }
      if(!active&&model&&relief){
        land.refine(relief);active=land;
        layer=populate(T,model,land,material);
      }
      layer?.date(epoch);
      return pending;
    },
    dispose(){closed=true;detach();free(model);}
  };
}
