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
  // Resolve the narrow upper ravines at the DEM pitch. Elsewhere retain the
  // previous 32 m mesh. Collapse odd samples onto the coarser edges at seams.
  const west=x0+256*10,east=x0+256*37,north=z0+256*9,south=z0+256*34;
  const fold=(k,n)=>h[k]-.25*(h[k-n]+h[k+n]+h[k-n*nx]+h[k+n*nx]);
  function relief(x,z,dem){
    const a=(x-x0)/cell,b=(z-z0)/cell;
    const boundary=Math.min(x-west,east-x,z-north,south-z);
    if(boundary<-.1||dem<48||dem>=1000)return dem;
    if(boundary<.1){
      if(Math.round(a)%2)return .5*(read(x-cell,z)+read(x+cell,z));
      if(Math.round(b)%2)return .5*(read(x,z-cell)+read(x,z+cell));
      return dem;
    }
    // Limited local contrast only. No changes to summit, shore, port or soundings.
    const k=Math.round(a)+Math.round(b)*nx;
    const scale=blend(boundary/256)*blend((dem-48)/80)*blend((1000-dem)/100);
    return dem+scale*5*Math.tanh(.09*fold(k,2)+.02*fold(k,5));
  }
  function sample(base){
    return (x,z,edge)=>{
      const m=margin(x,z);
      if(m<=0)return base(x,z,edge);
      const dem=read(x,z);
      if(dem<0)return base(x,z,edge);
      const H=edge?2.1+Math.min(11,Math.max(0,dem-6)*.23):Math.max(2.1,relief(x,z,dem));
      // Keep the ferry landing apron level (approximate footprint). Its
      // deck and building are separate meshes. The shoreline stays fixed.
      const pad=Math.max(Math.abs(x+887491.98)-88,Math.abs(z-1595302.74)-89);
      if(pad<64)return 2.1+(H-2.1)*blend(pad/64);
      if(m>=320)return H;
      const previous=base(x,z,edge);
      return previous+(H-previous)*blend(m/320);
    };
  }
  // Convexity at 16, 48 and 192 m. Preserve dark channels across the tree line.
  // Volcanic rock, ash, young lava fields and irregular woodland are estimates.
  function tint(c,x,y,z,slope){
    const m=margin(x,z);
    if(m<=0)return;
    const X=x-x0,Z=z-z0;
    const k=Math.round(X/cell)+nx*Math.round(Z/cell);
    if(h[k]<0)return;
    const grain=hash(Math.round(X),Math.round(Z)),patch=field(X,Z,178),cover=field(X,Z,480);
    const ridge=m>200&&y>32?Math.tanh(.105*fold(k,1)+.078*fold(k,3)+.02*fold(k,12)):0;
    const flank=blend((Z-5200)/2000);
    // Elongate rock patches downslope from the southern cone. These are
    // illustrative exposures, not a geological survey of individual flows.
    const fan=Z-7060+.19*(X-7400)+180*cover;
    const seam=field(X*.23,fan+38*patch,77);
    const channel=blend((.88*seam-.26*ridge+.14*patch-.51)/.32)
      *blend((y-25)/65)*blend((1050-y)/260)*blend((Z-4900)/1600);
    const vegetation=1-blend((y-398+flank*120-128*cover+92*patch+25*grain)/156);
    const ash=sat(.5*patch+.24*grain+.21*flank+.2*ridge);
    const canopy=vegetation*blend((slope-.64)/.26)*blend((y-3)/14)*(1-channel);
    const rock=sat(.39+ash*.73-.2*blend((y-180)/400)-.54*channel);
    const light=(.78+.21*grain+.24*cover)*(1+.52*ridge)*(1-.19*channel);
    const r=(.115+.28*rock)*(1-canopy)+(.042+.074*patch)*canopy;
    const g=(.102+.215*rock)*(1-canopy)+(.084+.104*cover)*canopy;
    const b=(.099+.174*rock)*(1-canopy)+(.031+.039*patch)*canopy;
    const mix=blend(m/340);
    const bright=light*mix*(y<2.2?.60:1);
    c.setRGB(c.r*(1-mix)+r*bright,c.g*(1-mix)+g*bright,c.b*(1-mix)+b*bright);
  }
  return {sample,tint,read,
    intersects:(x,z,s)=>x<endX&&x+s>x0&&z<endZ&&z+s>z0,
    spacing:(x,z,w,d)=>x<east&&x+w>west&&z<south&&z+d>north?cell:
      x<endX&&x+w>x0&&z<endZ&&z+d>z0?2*cell:256};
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
    if(source&&scene.userData.coastalLand===source)source.refine(null,relief);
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
