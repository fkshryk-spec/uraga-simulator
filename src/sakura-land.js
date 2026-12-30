// Sakurajima. Render only; no edits to the Ryukyu chart, shoreline or soundings.
import {extent} from './sakura-grid.js';

const {x0,z0,nx,nz,cell}=extent,endX=x0+(nx-1)*cell,endZ=z0+(nz-1)*cell;
const sat=x=>Math.max(0,Math.min(1,x));
const blend=x=>{const t=sat(x);return t*t*(3-2*t);};
const margin=(x,z)=>Math.min(x-x0,z-z0,endX-x,endZ-z);
const hash=(x,z)=>{const v=Math.sin(133.21*x+48.27*z)*43758.55;return v-Math.floor(v);};
function field(x,z,s){
  const i=Math.floor(x/s),j=Math.floor(z/s);
  const u=blend(x/s-i),v=blend(z/s-j);
  return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1));
}
export function sakuraRelief(h){
  if(h.length!==nx*nz)throw Error('Sakurajima elevation grid mismatch');
  // Regular points coincide with DEM samples. The existing ring cutter
  // inserts shore points between them. Only valid land samples contribute.
  function read(x,z){
    const a=(x-x0)/cell,b=(z-z0)/cell,i=Math.floor(a),j=Math.floor(b);
    if(i<0||j<0||i>=nx-1||j>=nz-1)return -1;
    const k=i+j*nx,u=a-i,v=b-j;
    const A=h[k],B=h[k+1],C=h[k+nx],D=h[k+nx+1];
    if(Math.min(A,B,C,D)<0)return h[Math.round(a)+nx*Math.round(b)];
    return (1-v)*((1-u)*A+u*B)+v*((1-u)*C+u*D);
  }
  function sample(base){
    return (x,z,edge)=>{
      const m=margin(x,z);
      if(m<=0)return base(x,z,edge);
      const dem=read(x,z);
      if(dem<0)return base(x,z,edge);
      const H=edge?2.1+Math.min(11,Math.max(0,dem-6)*.23):Math.max(2.1,dem);
      // Keep the ferry landing apron level (approximate footprint). Its
      // deck and building are separate meshes. The shoreline stays fixed.
      const pad=Math.max(Math.abs(x+887491.98)-88,Math.abs(z-1595302.74)-89);
      if(pad<64)return 2.1+(H-2.1)*blend(pad/64);
      if(m>=320)return H;
      const previous=base(x,z,edge);
      return previous+(H-previous)*blend(m/320);
    };
  }
  // Convexity computed from the surveyed ridges and drainage at 64/192m.
  // Volcanic rock, ash, young lava fields and irregular woodland are estimates.
  function tint(c,x,y,z,slope){
    const m=margin(x,z);
    if(m<=0)return;
    const X=x-x0,Z=z-z0;
    const k=Math.round(X/cell)+nx*Math.round(Z/cell);
    if(h[k]<0)return;
    const grain=hash(Math.round(X),Math.round(Z)),patch=field(X,Z,178),cover=field(X,Z,480);
    const fold=n=>h[k]-.25*(h[k-n]+h[k+n]+h[k-n*nx]+h[k+n*nx]);
    const ridge=m>195&&y>60?Math.tanh(.051*fold(2)+.024*fold(6)):0;
    const south=blend((Z-5200)/2000);
    const vegetation=1-blend((y-368+south*125-140*cover+115*patch+55*grain)/195);
    const ash=sat(.55*patch+.32*grain+.15*south-.22*ridge);
    const canopy=vegetation*blend((slope-.66)/.23)*blend((y-3)/14);
    const rock=sat(.45+ash*.62-.25*blend((y-180)/400));
    const relief=(.73+.27*grain+.28*cover)*(1+.38*ridge);
    const r=(.165+.19*rock)*(1-canopy)+(.046+.067*patch)*canopy;
    const g=(.137+.16*rock)*(1-canopy)+(.098+.085*cover)*canopy;
    const b=(.123+.14*rock)*(1-canopy)+(.037+.031*patch)*canopy;
    const mix=blend(m/340);
    const bright=relief*mix*(y<2.2?.60:1);
    c.setRGB(c.r*(1-mix)+r*bright,c.g*(1-mix)+g*bright,c.b*(1-mix)+b*bright);
  }
  return {sample,tint,read,
    intersects:(x,z,s)=>x<endX&&x+s>x0&&z<endZ&&z+s>z0,
    spacing:(x,z,w,d)=>x<endX&&x+w>x0&&z<endZ&&z+d>z0?cell:256};
}

async function elevation(pack,readPack){
  const bytes=Uint8Array.from(atob(await readPack(pack)),c=>c.charCodeAt(0));
  const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view=new DataView(raw);
  if(raw.byteLength!==2*nx*nz)throw Error('Bad elevation length');
  return sakuraRelief(Int16Array.from({length:nx*nz},(_,i)=>view.getInt16(2*i,true)));
}

function coastalGrove(T,model,detail,land,chart){
  const root=new T.Group(),part=new T.Object3D(),color=new T.Color();
  const pieces=new Map(),plots=new Map();
  root.name='Sakurajima • coastal vegetation and lava (estimated)';
  model.traverse(o=>{if(o.isMesh){pieces.set(o.name,o.geometry);plots.set(o.name,[]);}});
  const dock=chart.toLocal(130.599,31.592);
  let seed=3187;
  const pick=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<1180;i++){
    // More detail close to the western ferry crossing and southern lava shore.
    const x=x0+220+pick()*(i<940?5400:endX-x0-440);
    const z=z0+240+pick()*(endZ-z0-480);
    const h=detail.read(x,z);
    if(h<4||h>130||Math.hypot(dock.x-x,dock.z-z)<495)continue;
    const stone=h<26&&pick()<.4;
    if(!stone&&h<10)continue;
    const key=stone?(pick()<.55?'Lava':'Scoria'):['Pine','Laurel','Oak'][Math.floor(pick()*3)];
    for(let n=0;n<4;n++){
      const u=x+(pick()-.5)*42,v=z+(pick()-.5)*36;
      const h0=detail.read(u,v);
      if(h0<(stone?3:8))continue;
      const y=land.ground(u,v);
      if(y<=2.12||Math.abs(y-h0)>5)continue;
      const a=stone?.53+pick()*1.16:.66+pick()*.67;
      part.position.set(u,y-.35,v);part.scale.set(a*(.74+.51*pick()),a,a);
      part.rotation.y=pick()*Math.PI*2;part.updateMatrix();
      plots.get(key)?.push([part.matrix.clone(),(stone?1:2.45)*(.74+.5*pick())]);
    }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const [key,rows] of plots){
    if(!rows.length)continue;
    const mesh=new T.InstancedMesh(pieces.get(key),mat,rows.length);
    for(let i=0;i<rows.length;i++){
      mesh.setMatrixAt(i,rows[i][0]);mesh.setColorAt(i,color.setScalar(rows[i][1]));
    }
    mesh.name='Sakurajima '+key;mesh.layers.enable(12);root.add(mesh);
  }
  land.root.add(root);
  return ()=>{root.removeFromParent();root.children.forEach(m=>m.dispose());mat.dispose();};
}

export function sakuraLandscape(T,{scene,readPack,decode,packs}){
  let relief,nature,source,release,requested=false,closed=false,loading=false;
  const clear=m=>m?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  function drop(){
    release?.();release=null;
    if(source&&scene.userData.coastalLand===source)source.refine(null);
    source=null;
  }
  return {
    update(chart,camera){
      const land=scene.userData.coastalLand;
      const nearby=chart&&Math.hypot(camera.x-(x0+endX)*.5,camera.z-(z0+endZ)*.5)<24000;
      if(!nearby||!land?.tiles||land!==source&&source)drop();
      if(!nearby||!land?.tiles||closed)return false;
      if(!requested){
        requested=loading=true;
        Promise.all([
          elevation(packs.sakuraDem,readPack).then(g=>{if(!closed)relief=g;}).catch(e=>console.warn('Sakurajima DEM',e)),
          decode(packs.sakuraNature,readPack).then(g=>{if(closed)clear(g);else nature=g;}).catch(e=>console.warn('Sakurajima flora',e))
        ]).finally(()=>{loading=false;});
      }
      if(relief&&!source){source=land;source.refine(relief);}
      if(source&&nature&&!release)release=coastalGrove(T,nature,relief,source,chart);
      return loading;
    },
    dispose(){closed=true;drop();clear(nature);nature=relief=null;}
  };
}
