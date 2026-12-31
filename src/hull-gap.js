import {profiles} from './hull-sections.js';
// Distances in metres. Positive is clear, negative is model overlap.
// Coordinate convention: local -Z is forward and +X is starboard.
// The stations are deliberately inboard of the ends of a tapered hull.
const shapes=new WeakMap();
// While manoeuvring, show auxiliary clearance once the hardware is visible.
// Anchored winch slots are measured independently of the renderer.
export const renderedFenders=new WeakMap();
const stations=400;
const contactHeight=1;
// The line solver has no dependency on the camera, quality setting, active
// LOD or timing of a GLB download. Unpack just the selected ship's section.
const sections=new Map();
function unpack(points){
  const row=new Float32Array(stations+1);
  for(let j=2;j<points.length;j+=2){
    const a=points[j-2],b=points[j],l=points[j-1],r=points[j+1];
    for(let i=a;i<=b;i++)row[i]=(l+(r-l)*(i-a)/(b-a))/1e5;
  }
  return row;
}
export function contactSection({length,beam,appearance,model}){
  const key=(appearance??model)+'_'+length;
  const p=profiles[key];
  if(!p||length!==p[0]||beam!==p[1])return null;
  if(!sections.has(key)){
    const left=unpack(p[2]);
    sections.set(key,{left,right:p[3]?unpack(p[3]):left});
  }
  return sections.get(key);
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function fenderLayout(e,L){
  const span=Math.hypot(e.u-e.x,e.v-e.z),target=clamp(.17*L,5,20);
  const count=Math.max(1,Math.round(span/target),Math.ceil(span/clamp(.20*L,5,20)));
  const form=span<95?'cylinder':span>=225?'cell':'V';
  return {form,count,spacing:span/count};
}
// Width along the wall, and reach from its reference line at the section
// height. Cell wear strips are spaced apart on the same backing plate.
export const fixedPads={
  cylinder:[[0,.94,.44+.94/2]],
  V:[[0,.84,.77+.24/2]],
  cell:[[-.68,.57,.80+.11/2],[0,.57,.80+.11/2],[.68,.57,.80+.11/2]]
};

// Hang two portable fenders in clear bays between the fixed rubber pads.
// Nominal sizes are game estimates for four verified meshes. Measure the
// unsupported span along the quay normal at the same 1 m section as the HUD.
export function portableFenders(sim){
  const f=sim.mooring??sim.berthFace,w=f?.work,b=sim.own;
  const ferry=b.spec.appearance==='ferry145'||b.spec.appearance==='ferry144';
  const alongside=ferry&&(sim.mooring||b.docking&&f?.parallel&&f.gap<20);
  if((!alongside&&!(w?.stations&&(w.manual||w.finished)))||w?.release!=null||sim.departure||
      sim.automatic||f.edge.raftId!=null||sim.ended)return [];
  if(!shapes.get(b)?.slice)return [];
  return airPads(b,f);
}
export function airPads(b,f){
  const {length:L,appearance,model}=b.spec;
  const diameter=appearance==='ferry144'?2.5:appearance==='ferry145'?1.8:appearance==='ferry199'?2:
    model==='escort'&&L===151?1.5:0;
  const section=contactSection(b.spec);
  if(!diameter||!section)return [];
  const {edge:e,side}=f,{count,spacing}=fenderLayout(e,L);
  const tx=(e.u-e.x)/(count*spacing),tz=(e.v-e.z)/(count*spacing);
  const c=Math.cos(b.heading),s=Math.sin(b.heading),along=s*tx-c*tz;
  const across=side*(c*tx+s*tz),normal=side*(c*e.nx+s*e.nz);
  if(!(normal<-.97&&spacing>11))return [];
  const dx=b.x-e.x,dz=b.z-e.z,at=dx*tx+dz*tz,off=dx*e.nx+dz*e.nz;
  const rows=[];
  const slots=f.work?.padSlots;
  for(const j of slots??[-1,1].map(dir=>Math.round((at+dir*L*.14)/spacing))){
    if(j<1||j>=count)continue;
    // A ladder hangs in the after part of every fourth bay.
    const pos=j*spacing+(j%4===3?1.8:0);
    let room=Infinity,station;
    for(const shift of [-1.4,0,1.4]){
      let fore=(pos+shift-at)/along,width;
      for(let k=0;k<3;k++){
        width=halfWidth(b,'mesh',section,side,fore);
        if(width==null)break;
        fore=(pos+shift-at-width*across)/along;
      }
      if(width==null||Math.abs(fore)>L*.28){room=Infinity;break;}
      const value=off+fore*(s*e.nx-c*e.nz)+width*normal;
      if(value<room){room=value;station=fore;}
    }
    if(!Number.isFinite(room)||!slots&&room<diameter*.6)continue;
    const depth=Math.min(diameter,room);
    rows.push({x:e.x+pos*tx,z:e.z+pos*tz,diameter,depth,gap:room-depth,
      slot:j,station,room});
  }
  return rows;
}

// Unloaded fallback. This table samples the generic 75 m coaster's GLB
// one metre above its nominal waterline. Other types use an estimate.
// The collision solver can explicitly request the conservative full beam.
const coaster=[[-37.5,3.9],[-36,4.54],[-34,5.30],[-31,5.68],[-25,5.883],
  [20,5.883],[25,5.644],[31,4.178],[34,2.685],[36,0]];
function halfWidth(b,source,shape,side,fore){
  const {length:L,beam:B}=b.spec;
  if(source==='box')return B/2;
  if(shape){
    const row=side>0?shape.right:shape.left;
    const x=clamp((fore/L+.5)*stations,0,stations),i=Math.floor(x);
    const a=row[i],d=row[Math.min(i+1,stations)];
    if(a>0&&d>0)return a+(d-a)*(x-i);
    if(a||d)return Math.max(a,d);
    return null;
  }
  if(source==='profile'){
    const u=fore*75/L;
    for(let i=1;i<coaster.length;i++){
      const [x0,y0]=coaster[i-1],[x1,y1]=coaster[i];
      if(u<=x1)return (y0+(y1-y0)*(u-x0)/(x1-x0))*B/12;
    }
    return null;
  }
  const f=fore/L;
  return B*.5*(1-.80*clamp((f-.26)/.24,0,1)**2-.35*clamp((-f-.33)/.17,0,1)**2);
}

// true preserves the rectangular approach guard. 'section' requests a
// deterministic baked section (or the same guard for an unsupported hull).
export function hullGap(boat,side,edges,mode=false,support=null){
  const {x,z,heading,spec:{length:L,beam:B}}=boat;
  const physical=mode==='section';
  const shape=physical?contactSection(boat.spec):!mode&&shapes.get(boat)?.slice;
  const box=mode===true||physical&&!shape;
  const source=box?'box':shape?'mesh':boat.spec.appearance==='coastal499'?'profile':'estimate';
  const c=Math.cos(heading),s=Math.sin(heading);
  const out={side,bow:null,mid:null,stern:null,fender:null,source};
  if(!(L>0&&B>0)||Math.abs(side)!==1)return out;
  const fore=[.42*L,0,-.42*L],keys=['bow','mid','stern'];
  const widths=fore.map(f=>halfWidth(boat,source,shape,side,f));
  const update=(key,d)=>{if(d<=300&&(out[key]==null||d<out[key]))out[key]=d;};
  for(const e of edges){
    const dx=e.u-e.x,dz=e.v-e.z,span=Math.hypot(dx,dz),along=dx*s-dz*c;
    if(!span||Math.abs(along)<.7*span)continue;
    const rx=e.x-x,rz=e.z-z,f0=rx*s-rz*c,d0=side*(rx*c+rz*s),cross=side*(dx*c+dz*s);
    const direction=side*Math.sign(along),nx=e.nx??direction*dz/span,nz=e.nz??-direction*dx/span;
    if(side*(c*nx+s*nz)>=0)continue;
    const off=-(rx*nx+rz*nz);
    if(off<0||off>302+Math.hypot(L,B)*.5)continue;
    for(let i=0;i<fore.length;i++){
      const t=(fore[i]-f0)/along;
      if(t< -1e-8||t>1+1e-8||widths[i]==null)continue;
      update(keys[i],d0+cross*t-widths[i]);
    }
    const {count,form,spacing}=fenderLayout(e,L);
    const middle=-f0/along*count-.5,reach=(L*.5+2)*count/Math.abs(along);
    const first=Math.max(0,Math.ceil(middle-reach)),last=Math.min(count-1,Math.floor(middle+reach));
    for(let j=first;j<=last;j++){
      for(const [offset,width,projection] of fixedPads[form]){
        const ft=(j+.5)/count+offset/span;
        const centre=f0+ft*along+projection*(nx*s-nz*c);
        const radius=width*.5*Math.abs(along)/span;
        const start=Math.max(-L*.5,centre-radius),end=Math.min(L*.5,centre+radius);
        if(start>end)continue;
        for(const f of [start,(start+end)*.5,end]){
          const extent=halfWidth(boat,source,shape,side,f);
          if(extent==null)continue;
          const gap=d0+cross*(ft+(f-centre)/along)+side*projection*(c*nx+s*nz)-extent;
          update('fender',gap);
          // A tapered shoulder may touch a pad in the middle of the face.
          if(support) support(f,gap);
        }
      }
    }
  }
  return out;
}

// Sample a mesh once per geometry swap. A horizontal plane cuts each
// triangle in a line segment. Keep the outer envelope on each side.
// Work in the unheeled hull frame so that waves do not jitter the display.
export function waterline(mesh,L){
  const g=mesh.geometry,p=g.attributes?.position,ix=g.index;
  if(!p||!(L>0))return null;
  mesh.updateMatrix?.();
  const m=mesh.matrix.elements,n=p.count;
  const X=new Float64Array(n),Y=new Float64Array(n),F=new Float64Array(n);
  const left=new Float32Array(stations+1),right=new Float32Array(stations+1);
  for(let i=0;i<n;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    X[i]=m[0]*x+m[4]*y+m[8]*z+m[12];
    Y[i]=m[1]*x+m[5]*y+m[9]*z+m[13]-contactHeight;
    F[i]=(.5-(m[2]*x+m[6]*y+m[10]*z+m[14])/L)*stations;
  }
  for(let i=0;i<(ix?.count??n);i+=3){
    let a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
    const u=Y[a]>=0,v=Y[b]>=0,w=Y[c]>=0;
    if(u===v&&v===w)continue;
    if(u===v)[a,c]=[c,a];
    else if(u===w)[a,b]=[b,a];
    const t=Y[a]/(Y[a]-Y[b]),q=Y[a]/(Y[a]-Y[c]);
    const f=F[a]+(F[b]-F[a])*t,h=F[a]+(F[c]-F[a])*q;
    const x=X[a]+(X[b]-X[a])*t,d=X[a]+(X[c]-X[a])*q;
    const lo=Math.max(0,Math.ceil(Math.min(f,h))),hi=Math.min(stations,Math.floor(Math.max(f,h)));
    for(let j=lo;j<=hi;j++){
      const pos=h===f?x:x+(d-x)*(j-f)/(h-f);
      if(pos>right[j])right[j]=pos;
      if(-pos>left[j])left[j]=-pos;
    }
  }
  return left[stations/2]&&right[stations/2]?{left,right}:null;
}
export function bindHullSection(boat,body){
  const mesh=body?.children?.[0];
  if(!mesh?.isMesh||!mesh.geometry||mesh.isInstancedMesh){shapes.delete(boat);return;}
  const previous=shapes.get(boat);
  if(previous?.mesh===mesh&&previous.geometry===mesh.geometry&&previous.spec===boat.spec)return;
  shapes.set(boat,{mesh,geometry:mesh.geometry,spec:boat.spec,slice:waterline(mesh,boat.spec.length)});
}
