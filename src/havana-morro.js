// Seaward silhouette of the historic Castillo de los Tres Reyes del Morro.
// The footprint is simplified from OpenStreetMap ways 23918434 and 242669481
// (© OpenStreetMap contributors, ODbL). Layout, masonry, terraces, rock strata
// and vegetation are scenic estimates. No facility interiors are modelled.
// https://whc.unesco.org/en/list/204/
const lightAt=[-82.357202,23.150228];
const tau=2*Math.PI;
const {sin,cos,hypot}=Math;

function limestone(T,cliff=false){
  // Neutral linear reflectance, tiled over 16 × 8 m. The joints are baked
  // into the maps so the mip chain can filter them on offshore approaches.
  if(typeof document==='undefined')return null;
  let state=cliff?1759:1863;
  const rand=()=>((state=state*16807%2147483647)/2147483647);
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const image=ctx.createImageData(w,h),pixels=image.data;
  const grains=new Uint8Array(w*h);
  if(cliff){
    // Coral limestone crops out in bands. Low-frequency displacements of the
    // faults, dark pockets and broken fine seams keep the stone off-grid.
    for(let x=0;x<w;x++){
      const a=x*tau/w;
      const warp=15*cos(2*a)+4*sin(9*a)+1.4*sin(35*a);
      for(let y=0;y<h;y++){
        const t=y+warp+4*cos(tau*y/64+a)+2*rand();
        const grain=2*rand()-1;
        const crack=Math.abs(sin(.19635*t))<.18;
        const pores=cos(a*46+sin(.19*y))*sin(.37*y)+.55*grain;
        grains[y*w+x]=180+26*cos(.09817*t)+17*cos(.3927*t)+16*grain-
          (crack?69:0)-(pores>.95?60:0);
      }
    }
  }else for(let y=0;y<h;y+=16){
    let x=-Math.floor(rand()*36);
    while(x<w){
      const width=22+Math.floor(rand()*32),tint=155+68*rand();
      for(let u=Math.max(x,0);u<Math.min(w,x+width);u++){
        for(let v=0;v<16;v++){
          const joint=u===x||!v;
          grains[(y+v)*w+u]=joint?tint*.58:v===1?tint*1.1:tint;
        }
      }
      x+=width;
    }
  }
  for(let x=0;x<w;x++){
    const stain=sin(x*tau/64)+cos(x*tau/32)+sin(x*tau/16);
    for(let y=0;y<h;y++){
      const i=y*w+x;
      const patina=13*sin(tau*(x+y)/128)+10*cos(x*tau/256-y*tau/64)+
        10*sin(x*tau/16+sin(y*tau/32))*cos(y*tau/16);
      const value=grains[i]+patina+stain*10*(.5+.5*cos(y*tau/256))+rand()*54-27;
      pixels[4*i]=pixels[4*i+1]=pixels[4*i+2]=value;
      pixels[4*i+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=2;
  return map;
}

// One local buffer per material/detail tier, even for hundreds of rocks and
// window reveals. Avoid projecting short segments into the large chart offset.
function batch(T,root,base,name,options={}){
  const vertices=[],colors=[],uv=[],indices=[],color=new T.Color();
  function point(p,strength,u,v){
    vertices.push(...p);colors.push(color.r*strength,color.g*strength,color.b*strength);
    if(options.userData?.cliff)uv.push((p[0]-.71*p[2])/14,(p[1]+p[0]*.044+p[2]*.12)/6);
    else uv.push(u,v);
  }
  function face(a,b,c,d,hex,lower=1,upper=1,offset=0){
    const i=vertices.length/3;
    const end=offset+hypot(a[0]-b[0],a[2]-b[2])/16;
    color.set(hex);
    point(a,lower,offset,a[1]/8);point(b,lower,end,b[1]/8);point(c,upper,end,c[1]/8);
    indices.push(i,i+1,i+2);
    if(d){point(d,upper,offset,d[1]/8);indices.push(i,i+2,i+3);}
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(options.map)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...options});
    const mesh=new T.Mesh(geo,material);
    mesh.name='El Morro · '+name+'（景観推定）';
    mesh.position.set(base.x,0,base.z);
    mesh.layers.enable(12);mesh.receiveShadow=true;
    root.add(mesh);return mesh;
  }
  return {face,finish};
}

export function havanaMorro({T,root,project,ground,inland}){
  const base=project(...lightAt);
  let seed=1845;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const map=limestone(T),weathering=limestone(T,true);
  const stone=batch(T,root,base,'石積み',{map}),mass=batch(T,root,base,'岩礁・城壁');
  const rock=batch(T,root,base,'石灰岩',{map:weathering,userData:{cliff:true}});
  const trim=batch(T,root,base,'手すり・植生'),light=batch(T,root,base,'灯室',{emissive:0xffefbd});
  const coping=0xe6cfaa,dark=0x453f36,iron=0x283238,wall=0xd4b58e;
  const edge=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const at=([x,z],y)=>[x,y,z];
  const delta=([x,z],dx,dz)=>[x+dx,z+dz];
  function slab(layer,a,b,y0,y1,width,col,taper=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=hypot(dx,dz);
    const p=(v,off,y)=>at(delta(v,-dz*off/length,dx*off/length),y);
    const ring=(amount,y)=>{
      return [p(a,amount,y),p(b,amount,y),p(b,-amount,y),p(a,-amount,y)];
    };
    const lower=ring(width/2+taper,y0),upper=ring(width/2,y1);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      layer.face(lower[i],lower[j],upper[j],upper[i],col,.74,1);
    }
    mass.face(...upper,col);
  }
  function pole(a,b,radius,col=iron){
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    const scale=radius/hypot(dx,dy,dz),axis=hypot(dx,dz)||1;
    const u=dx||dz?[dz/axis*radius,0,-dx/axis*radius]:[radius,0,0];
    const v=dx||dz?[dx*dy*scale/axis,-axis*scale,dz*dy*scale/axis]:[0,0,radius];
    for(const d of [u,v]){
      const shift=(p,k)=>p.map((q,i)=>q+k*d[i]);
      trim.face(shift(a,-1),shift(b,-1),shift(b,1),shift(a,1),col);
    }
  }
  function round(layer,x,z,y1,y2,r1,r2,tint,n=20){
    const p=(i,y,r)=>[x+r*cos(i*tau/n),y,z+r*sin(i*tau/n)];
    for(let i=0;i<n;i++){
      layer.face(p(i,y1,r1),p(i+1,y1,r1),p(i+1,y2,r2),p(i,y2,r2),
        tint,.79,1,tau*r1*i/(16*n));
      if(r2>0)mass.face([x,y2,z],p(i,y2,r2),p(i+1,y2,r2),null,tint);
    }
  }
  function roof(points,y,inside,tint){
    for(let i=0;i<points.length;i++)mass.face(at(points[i],y),at(points[(i+1)%points.length],y),at(inside,y),null,tint);
  }

  // Stepped, battered curtains, with a cordon, alternating parapet blocks,
  // stained reveals, corner sentry turrets and a lower waterside terrace.
  function rampart(loop,centre,y,baseY,hue,notches){
    roof(loop,y,centre,0xb6a07c);
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);
      const out=(u,v)=>delta(edge(a,b,u/l),dz*v/l,-dx*v/l);
      const bottom=baseY-1;
      const offset=rand();
      const profile=[[bottom,2.1,.44],[y-6,1,.77],[y-.38,.1,.97],[y,0,.73]];
      for(let n=1;n<profile.length;n++){
        const [y1,k1,g1]=profile[n-1],[y2,k2,g2]=profile[n];
        stone.face(at(out(-.35,k1),y1),at(out(l+.35,k1),y1),
          at(out(l+.35,k2),y2),at(out(-.35,k2),y2),hue,g1,g2,offset);
      }
      // Seal the corner where the outer faces diverge below the top line.
      const prev=loop[(i+loop.length-1)%loop.length],s=2.1/hypot(a[0]-prev[0],a[1]-prev[1]);
      const corner=delta(a,(a[1]-prev[1])*s,-(a[0]-prev[0])*s);
      stone.face(at(corner,bottom),at(out(0,2.1),bottom),at(a,y),null,hue,.4,.95);
      slab(mass,out(0,-.55),out(l,-.55),y-.35,y+.13,1.8,coping);
      slab(mass,out(0,-.7),out(l,-.7),y+.13,y+.65,1.53,hue);
      const count=notches?Math.max(1,Math.round(l/6.8)):1;
      for(let j=0;j<count;j++){
        const m=j*l/count,w=l/count-(count===1?0:1.3);
        slab(stone,out(m,-.61),out(m+w,-.61),y+.65,y+1.42,1.3,hue);
        slab(trim,out(m-.04,-.61),out(m+w+.04,-.61),y+1.42,y+1.58,1.47,coping);
      }
      if(l>=15)for(let u=4;u<l-1;u+=8.7){
        const left=out(u,.54),right=out(u+.59,.54);
        trim.face(at(left,y-3.6),at(right,y-3.6),at(right,y-2.45),at(left,y-2.45),dark);
      }
    }
  }
  // Rounded projected metres follow the mapped outline with setbacks from
  // the limestone foot. The apron and roofs have their own lower profiles.
  const apron=[[-18,1],[-5,-10],[45,-8],[68,1],[71,14],[63,23],[34,21],[12,11],[-9,6]];
  const west=[[-14,.1],[-4,-5],[-10,-17],[-3,-29],[-3,-43],[11,-53],
              [11,-64],[45,-77],[72,-77],[79,-26],[62,-8],[41,1],[7,5],[-13,3]];
  const east=[[51,-42],[74,-70],[104,-57],[95,-28],[111,-32],[147,6],
              [96,8],[75,15],[73,25],[46,20],[43,1]];
  rampart(apron,[24,4],12.6,-1,0xc4a078,true);
  rampart(west,[32,-32],20,5,wall,true);
  rampart(east,[79,-14],22.2,2,0xcbae85,false);
  for(const [x,z,y] of [[-9,-17,20],[45,-76,20],[72,24,22.2],[144,5,22.2]]){
    round(stone,x,z,y-2.3,y+.4,.46,1.46,wall,9);
    round(stone,x,z,y+.4,y+3.3,1.3,1.23,0xe3ceb0,9);
    round(mass,x,z,y+3.25,y+3.65,1.46,1.5,coping,9);
    round(mass,x,z,y+3.65,y+4.68,1.42,.18,0xad8768,9);
    round(trim,x,z,y+4.65,y+5.03,.14,.21,dark,7);
    for(const sign of [-1,1])slab(trim,[x-.18,z+1.24*sign],[x+.18,z+1.24*sign],y+1.81,y+2.65,.19,iron);
  }
  // Original lighthouse proportions (25 m, tapered masonry shaft and iron gallery).
  // https://www.losfarosdelmundo.com/faro-del-castillo-de-los-tres-reyes-magos-del-morro-1a-parte/
  const shaft=0xe8cc9f;
  round(stone,0,0,18.6,20.6,5.4,5.2,wall);
  round(mass,0,0,20.6,21,5.18,5.34,coping);
  round(stone,0,0,21,23.7,3.9,3.75,shaft);
  round(mass,0,0,23.65,24,3.83,3.52,coping);
  round(stone,0,0,24,38.1,3.4,2.61,shaft,32);
  for(let k=0;k<4;k++){
    const y=25+k*3.62,r=3.36-.2*k;
    for(let n=0;n<4;n++){
      const a=n*tau/4+.42;
      const inset=(u,o)=>[cos(a)*(r+o)-sin(a)*u,sin(a)*(r+o)+cos(a)*u];
      slab(trim,inset(-.34,.02),inset(.34,.02),y,y+1.25,.2,iron);
      slab(trim,inset(-.53,.07),inset(.53,.07),y-.17,y,.38,coping);
    }
  }
  for(const [y,h,r,r2,col] of [[38,.35,2.68,2.85,wall],[38.35,.32,2.86,2.89,coping],
    [38.67,.34,2.91,3.29,wall],[39.01,.27,3.32,3.36,coping],[39.28,.43,3.3,3.75,wall],
    [39.71,.28,3.83,3.85,coping],[40,1.06,2.31,2.28,iron],[41.05,.2,2.43,2.44,0x394448],
    [43.23,.22,2.4,2.4,iron],[43.45,.61,2.22,1.87,0x344245],[44.06,.57,1.87,.96,0x273940],
    [44.63,.25,.96,.29,iron],[44.82,.45,.38,.38,dark],[45.24,1.27,.09,.045,iron]]){
    round(mass,0,0,y,y+h,r,r2,col,24);
  }
  round(light,0,0,41.23,43.24,2.13,2.13,0x699196,24);
  for(let i=0;i<24;i++){
    const ring=(n,r,y)=>[r*cos(n*tau/24),y,r*sin(n*tau/24)];
    pole(ring(i,3.67,40),ring(i,3.67,41.23),.065);
    for(const y of [40.54,41.21])pole(ring(i,3.67,y),ring(i+1,3.67,y),.05);
    if(i%2) pole(ring(i,2.16,41.2),ring(i,2.16,43.3),.12);
  }

  // Semáforo: the 1888 hut was lost to a hurricane. The interview describes
  // its site about 50 m east of the tower and a replacement built in 1944.
  // https://margencero.es/margencero/semaforista-de-la-habana/
  // The roof, external gallery and spars below are an artist's approximation.
  function lodge(x,z,w,d,y,h){
    slab(stone,[x-w/2,z],[x+w/2,z],y,y+h,d,0xe6c390);
    slab(mass,[x-w/2-.45,z],[x+w/2+.45,z],y+h-.12,y+h+.24,d+.84,coping);
    const high=y+h+2.23,low=y+h+.24,tile=0xb45f3f;
    for(const sign of [-1,1]){
      const s=d*.5*sign;
      for(let u=-w*.5+2;u<w*.5;u+=3.4){
        slab(trim,[x+u-.69,z+s],[x+u+.69,z+s],y+.92,y+h-.55,.35,0x3d4941);
        slab(trim,[x+u-.91,z+s],[x+u+.91,z+s],y+.77,y+.92,.7,coping);
      }
      mass.face([x-w/2-.4,low,z+s],[x+w/2+.4,low,z+s],[x+w/2-3,high,z],[x-w/2+3,high,z],tile);
      mass.face([x+w/2*sign+.4*sign,low,z+s],[x+w/2*sign+.4*sign,low,z-s],
                [x+(w/2-3)*sign,high,z],null,0xc3754f);
    }
  }
  lodge(27,-43,39,14,19.95,4.3);
  lodge(80,-22,30,12,22.1,3.8);
  slab(stone,[38,-10],[59,-10],19.8,25.3,10,0xf2dfbe);
  slab(mass,[37,-10],[60,-10],25.25,25.85,11.6,coping);
  slab(mass,[42,-10],[55,-10],25.85,29.2,7,0xefe7ce);
  for(let i=0;i<7;i++){
    const x=42.3+1.8*i;
    slab(trim,[x,-6.5],[x+1.53,-6.5],26.62,28.89,.19,0x304953);
  }
  slab(mass,[41.1,-10],[56,-10],29.22,29.78,8.3,0xf0e6ce);
  for(let k=0;k<2;k++){
    const x=35+k*28,z=-6,y=k?42:39;
    pole([x,20,z],[x,y,z],.2);
    for(const level of [y-5.1,y-8.7]){
      pole([x-5,level,z],[x+5,level,z],.11);
      for(const sign of [-1,1]){
        pole([x,level+3,z],[x+sign*5,level,z],.044);
        pole([x+sign*5,level,z],[x+sign*2.2,22,z+1],.037);
      }
    }
    for(const sign of [-1,1])pole([x,y-4,z],[x+4,21,z+10*sign],.047);
  }
  // Small folded cloth on a historical signal mast. No operational signals.
  const fly=(u,v)=>[63-u,41.7-v-.13*u+.12*sin(u*2),-6+.24*sin(u*1.9)];
  for(let j=0;j<5;j++){
    const strip=(i,k)=>fly(i*.5,k*.48);
    for(let i=0;i<8;i++)trim.face(strip(i,j),strip(i+1,j),strip(i+1,j+1),
      strip(i,j+1),j%2?0xf4ede6:0x183e93);
  }
  trim.face([63,41.7,-5.73],[63,39.3,-5.73],[60.95,40.16,-5.73],null,0xc93936);
  const star=(a,r)=>[62.32+r*sin(a),40.42+r*cos(a),-5.68];
  for(let i=0;i<10;i++){
    const tip=k=>star(k*tau/10,k%2 ? .15 : .39);
    trim.face(tip(i),tip(i+1),star(0,0),null,0xfff9ed);
  }

  // Irregular shelves of folded rock around the visible shoreline. The
  // upper ledge slopes beneath the ramparts while the dark wet toe is
  // tied to the coast polygon. Keep roughness small near the waterline.
  function clump(x,y,z,w,h,d,tint,buffer,detail,crags=false){
    const n=detail,centre=[x,y+h,z],offset=rand();
    const ring=(k,r,dy)=>{
      const angle=k*tau/n+offset,m=r*(.82+.33*rand());
      return [x+w*cos(angle)*m,y+dy*h+h*(rand()-.5)*.31,z+d*sin(angle)*m];
    };
    const low=[],high=[];
    for(let i=0;i<n;i++){low.push(ring(i,1,-.52));high.push(ring(i,.82,.57));}
    for(let i=0;i<n;i++){
      const j=(i+1)%n,factor=.78+rand()*.23;
      buffer.face(low[i],low[j],high[j],high[i],tint,crags ? .34 : .46,factor);
      buffer.face(high[i],high[j],centre,null,tint,factor,1);
      if(!crags)buffer.face(low[j],low[i],[x,y-.84*h,z],null,tint,.5,.33);
    }
  }
  const shore=[[146,132],[110,112],[102,94],[30,25],[16,16],[5,16],[-7,9],[-25,5],
    [-19,-7],[-14,-2],[-8,-6],[-14,-20],[-6,-30],[-6,-48],[7,-56],[7,-66],[43,-82],
    [45,-79],[55,-84],[53,-93],[40,-93],[39,-109],[59,-120],[82,-126],[87,-136]];
  const cliffs=[0x9e8d7e,0x948875,0xb3a58a,0xb7aa91,0x928472];
  const foliage=[0x566630,0x6c7c3b,0x465d2b,0x607436,0x798948,0x7d8646];
  let last;
  for(let i=1;i<shore.length;i++){
    const a=shore[i-1],b=shore[i],l=hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(l/3.1);
    const dx=(b[1]-a[1])/l,dz=(a[0]-b[0])/l;
    for(let k=i===1?0:1;k<=n;k++){
      const [x,z]=edge(a,b,k/n),h=9+2.4*sin(x*.13+z*.11)+rand()*1.9;
      const p=(s,y)=>[x+s*dx,y,z+s*dz];
      const ridge=[p(1.2+rand(),-2),p(1.1+rand(),.5+rand()*.9),p(rand(),3+rand()*1.6),
        p(-1-rand()*2,h*.82),p(-4-rand()*3,h),p(-14,h*.85),p(-13,0)];
      if(last){
        for(let band=1;band<ridge.length;band++){
          const tint=band===1?0x504d47:cliffs[Math.floor(rand()*cliffs.length)];
          rock.face(last[band-1],ridge[band-1],ridge[band],last[band],tint,.56,1);
        }
      }
      last=ridge;
      const boulder=cliffs[Math.floor(rand()*cliffs.length)];
      for(let level=0;level<3;level++){
        const width=1.6+rand()*3.7,depth=1.4+rand()*2.1,s=level===0?1:-rand()*2;
        clump(x+dx*s,level*h*.29+rand()*.77,z+dz*s,width,.65+rand()*1.55,depth,
          level===0?0x625e56:boulder,rock,5,true);
      }
      if(rand()>.54){
        const [u,y,v]=ridge[4];
        clump(u,y,v,rand()*3+1,1+rand(),1+rand()*1.6,foliage[i%6],trim,6);
      }
    }
  }
  // Keep scrub beyond the walls on dry ground; it visually ties the
  // terraces to the wooded ridge above the channel.
  for(let i=0;i<140;i++){
    const x=42+rand()*142,z=Math.max(25,x-16)*rand()+9;
    if(z<33&&x<142)continue;
    const u=x+base.x,v=z+base.z;
    if(!inland(u,v))continue;
    const y=ground(u,v),r=1.8+rand()*3;
    clump(x,y+.21*r,z,r,.65*r,r*.9,foliage[i%6],mass,6);
    clump(x+r*.65,y+.4*r,z+.49*r,r*.71,.53*r,r*.6,foliage[(i+2)%6],mass,5);
  }
  const core=mass.finish(),masonry=stone.finish(),details=trim.finish(),lamp=light.finish(),crag=rock.finish();
  const parts=[core,masonry,details,lamp,crag];
  return {
    update(pos,low,plan,time=0){
      const d=hypot(pos.x-base.x,pos.z-base.z);
      core.visible=masonry.visible=lamp.visible=d<(low?8000:12000);
      crag.visible=d<(low?2400:4400);
      details.visible=!plan&&d<(low?1250:2800);
      // Fl(2) W 15s. Pulse widths estimated, period retained from OSM.
      const t=time%15;
      lamp.material.emissiveIntensity=t<.45||t>2.25&&t<2.7?3:0;
    },
    dispose(){
      for(const mesh of parts){
        mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
      }
      map?.dispose();weathering?.dispose();
    }
  };
}

