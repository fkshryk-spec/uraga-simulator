
import {portPaint} from './paint.js';
// Decorative only. Coastline and land use select eligible straight edges.
// Dimensions, equipment, colours and locations along them are estimates.
// Coordinates in metres: along the berth (u), height (y), inland (v).
const iron=0x34434b, steel=0x566c77, cream=0xe1e0d2, amber=0xe6ab3c, concrete=0x938f86;
const cargo=[0x315c77,0x9d4832,0xbb583b,0x44605e,0xb7bdad,0x486b89,0x26504e,0x924635];

function quay({box},length,h,fine,tidal){
  const n=Math.max(2,Math.round(length/15)),step=length/n;
  const toe=tidal?11:2;
  box(0,(h-toe)/2,.16,length,h+toe,.63,concrete);
  if(tidal){
    // Weathered intertidal courses become exposed at low water.
    box(0,-2.55,-.17,length,5.15,.08,0x69675c);
    box(0,-7.85,-.17,length,5.5,.08,0x394a40);
  }
  box(0,h,.6,length,.27,1.72,0xb6b5ad);
  box(0,.03,-.2,length,1.25,.09,0x494c47);
  for(let k=0;k<n;k++){
    const u=(k+.5)*step-length/2;
    box(u,h-1.16,-.53,1.55,2,.71,0x20282b);
    if(k%2===0){
      box(u,h+.43,.8,.55,.67,.52,iron);
      box(u,h+.79,.8,1.09,.2,.7,amber);
    }
    if(!fine)continue;
    box(u,h-1.16,-.92,1.04,1.65,.09,0x384045);
    // A recessed apron joint and dark scuff marks above the tidal line.
    // No additional materials or calls: all parts share the quay batch.
    box(u+step*.47,h*.52,-.18,.12,h*.91,.08,0x59594e);
    if(k%3!==1)box(u-step*.24,.92,-.18,.56,.68,.08,0x6f7167);
    box(u,h*.48,-.18,.13,h,.07,steel);
    for(let i=0;i<4;i++)box(u+step*(i-1.5)/4,h+.09,-.12,step/4-.03,.2,.44,i%2?iron:amber);
    if(k%5===2){
      for(const a of [-.36,.36])box(u+4+a,h-1,-.38,.09,3.4,.09,amber);
      for(let i=0;i<9;i++)box(u+4,h+.42-i*.33,-.38,.77,.09,.08,amber);
    }
  }
}

// Twin rails, sills, portals, trolley deck, truss, backstay and a raised jib.
function gantry({box,beam},fine,seed){
  const coat=[0x965449,0x357186,0xb24b33,0x476885][seed%4];
  for(const r of [-12,12]){
    box(0,.12,r,39,.22,.38,iron);
    box(0,1.9,r,27,1.65,2.6,coat);
    for(const s of [-10,10]){
      box(s,.77,r,6,1.4,2.2,iron);
      box(s,20.9,r,2.31,37,2.45,coat);
      if(fine)box(s,31.7,r,2.42,2,2.55,cream);
    }
  }
  for(const s of [-10,10]){
    box(s,39.7,0,2.5,2.3,29,cream);
    beam(s,13,-12,39,12,1.13,coat);
    beam(s,13,12,39,-12,1.13,coat);
  }
  box(0,40,6,6,2.35,49,coat);
  box(0,42.8,23,9.3,5.4,12,cream);
  box(0,43.15,23,9.4,1.55,12.1,steel);
  box(0,37.3,-8,4.5,3.3,5,cream);
  box(0,37.3,-9,4.59,1.41,3.1,iron);
  const slope=seed%3===0?1.16:.055;
  const end=-18-49*Math.cos(slope),rise=40+49*Math.sin(slope);
  for(const r of [-3.2,3.2]){
    beam(r,41,-11,65,-8,1.41,coat);
    beam(r,41,11,65,-8,1.2,cream);
    beam(r,65,-8,42,29,.43,steel);
    beam(r,65,-8,rise+2,end,.28,iron);
    beam(r,40,-18,rise,end,1.4,coat);
    beam(r,42.6,-18,rise+2.6,end,.69,cream);
    if(fine)for(let i=0;i<13;i++){
      const v=k=>-18+(end+18)*k/13,y=k=>40+(rise-40)*k/13+(k%2)*2.6;
      beam(r,y(i),v(i),y(i+1),v(i+1),.33,cream);
    }
  }
  box(0,65,-8,8,1.65,3,coat);
  box(0,rise+.83,end,7.35,2.9,1.61,amber);
  box(0,39.82,-16,8.18,2.3,5,iron);
  if(fine){
    for(const side of [-1,1]){
      box(side*4.7,42.04,23,.76,.32,13.8,steel);
      box(side*4.9,43.15,23,.13,.14,13.65,cream);
      box(side*3.37,48.7,-10.12,.67,1.58,1.05,cream);
      // Triangular stay behind the cab and a suspended carriage.
      beam(side*1.5,37.9,-7.8,27,-9.5,.18,steel);
      box(side*2.17,27.05,-9.5,.7,1.05,2.5,iron);
    }
    box(0,45.66,23,5.6,.73,3.58,steel);
    box(0,35.12,-8,4.98,.39,5.49,iron);
    for(let i=0;i<9;i++)box(0,40+(rise-40)*i/9,-18+(end+18)*i/9,6.4,.43,.43,steel,slope);
    for(const s of [-2,2])box(s,31,-8,.12,9.4,.12,iron);
    box(0,26,-8,6.5,1.14,2.7,amber);
    for(let i=0;i<4;i++)box(-10,7+8*i,-12.8,4,.32,4,cream);
  }
}

function containers({box},fine,seed){
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const h=2+(seed+i+5*j)%3,s=(i-1.5)*12.47,t=(j-1.5)*3.05;
    for(let k=0;k<h;k++){
      box(s,k*2.64+1.30,t,12.16,2.59,2.45,cargo[(seed+i*3+j*6+k*5)%cargo.length]);
      if(fine&&!j){
        box(s,k*2.64+2.48,t-1.25,12,.09,.08,steel);
        box(s-5.94,k*2.64+1.3,t-1.25,.14,2.6,.08,iron);
      }
    }
  }
}

// Transfer lanes run inland, at right angles to the ship-to-shore rails.
// A slot spans several adjoining stacks. At a distance merge these into
// just three colour/height groups per bay. Keep an occasional empty slot.
function yard({box},fine,seed){
  const slots=fine?6:3,rows=fine?3:1,len=74/slots,w=17.7/rows;
  let hash=seed|0;
  const random=()=>((hash=Math.imul(hash^(hash>>>16),0x45d9f3b)+3719)>>>0);
  for(let i=0;i<slots;i++)for(let j=0;j<rows;j++){
    const o=random();
    if(o%14===0)continue;
    const v=(i+.5)*len-37,u=(j+.5)*w-12,h=2.62*(2+(o>>>4)%4);
    const split=fine&&(j===2||!i);
    const tint=cargo[(o>>>7)%cargo.length];
    box(u,(h-(split?2.62:0))*.5,v,w-.18,h-(split?2.62:0),len-.17,tint);
    if(split)box(u,h-1.3,v,w-.2,2.56,len-.21,cargo[(o>>>11)%cargo.length]);
  }
  if(!fine)return;
  box(9.5,.035,0,6.4,.045,79.8,0x4b555e);
  box(6.67,.079,0,.22,.05,79.6,amber);
  box(12.34,.079,0,.2,.05,79.6,cream);
  if(seed%5)return;
  // Rubber-tyred gantry over the stack and the exchange lane.
  const v=(random()%53)-26,coat=seed%3?0xe5a53c:0x6790a3;
  for(const u of [-13,13]){
    box(u,1,v,1.5,1.85,11.5,iron);
    for(const z of [-4,4])box(u,9.6,v+z,1,16.7,1.3,coat);
  }
  for(const z of [-4,4])box(0,18.4,v+z,28.4,1.45,1.45,coat);
  box(-1,19.97,v,5.5,2,10.2,cream);
  box(9,16,v,2.8,3,4,steel);
}

// Separate elongated yard footprints by their actual axes. A circle around
// a long stack would incorrectly reserve two or three neighbouring lanes.
function clashes(sites,x,z,tx,tz,a,b){
  for(const [u,v,s,t,w,d] of sites){
    const dx=u-x,dz=v-z;
    if(Math.max(Math.abs(dx),Math.abs(dz))>a+b+w+d+4)continue;
    const c=Math.abs(s*tx+t*tz),q=Math.abs(t*tx-s*tz);
    if(Math.abs(dx*tx+dz*tz)<a+w*c+d*q+2&&Math.abs(dz*tx-dx*tz)<b+w*q+d*c+2&&
       Math.abs(dx*s+dz*t)<w+a*c+b*q+2&&Math.abs(dz*s-dx*t)<d+a*q+b*c+2)return true;
  }
  return false;
}

function tanks({box,drum},fine){
  for(const s of [-11,11]){
    drum(s,8,0,9.3,16,cream);
    drum(s,1,0,9.37,2,0x7d8c93);
    drum(s,16.2,0,9.59,.7,0xb1b1a4);
    drum(s,16.67,0,8.95,.36,0xeae8d9);
    drum(s,17.3,0,1.6,1.03,steel);
    if(fine){
      for(const dx of [-.44,.44])box(s+dx,8.51,-9.52,.11,17,.11,steel);
      for(let j=0;j<24;j++)box(s,.55+j*.69,-9.52,1,.078,.1,steel);
      box(s,16.94,-8.1,3,.35,3.9,iron);
      box(s+2,7,-9.28,.41,14,.41,0xb69265);
    }
  }
  box(0,1,-10.28,32,.47,.49,steel);
  for(let i=-14;i<=14;i+=7)box(i,.56,-10.28,.44,1.1,.67,iron);
}

function warehouse({box},fine,seed){
  const roof=[0x748b96,0xa9b3ad,0x637a82,0x996651][seed%4];
  box(0,5.9,0,56,11.8,22,[0xc3beb2,0xc3cdd0,0xd5c6a9][seed%3]);
  for(const sign of [-1,1]){
    box(0,12.24,sign*5.71,57.8,.55,11.78,roof,sign*.123);
    for(const x of [-16,0,16])box(x,13,sign*4,7.6,.3,2,cream,sign*.123);
  }
  box(0,9.4,-11.1,54,1.68,.18,0x586975);
  box(0,7.68,-12.1,54,.4,3,steel);
  if(fine){
    box(0,12.99,0,57.85,.29,.86,steel);
    for(const u of [-21,0,21]){
      box(u,13.32,0,3.4,.81,2.31,0x586971);
      box(u,13.82,0,3.9,.22,2.67,cream);
    }
    for(const x of [-26,-15,-5,5,15,26]){
      box(x,5.56,-11.22,.4,11,.51,cream);
      box(x,.63,-11.6,.89,1.23,.63,iron);
    }
  }
  for(let i=-2;i<=2;i++){
    const x=i*10;
    box(x,3.3,-11.21,7.6,6.6,.21,0x585e5d);
    if(fine){
      box(x,3.57,-11.37,7.23,6,.18,0x999e9c);
      for(const s of [-4,4])box(x+s,.63,-11.79,.26,1.26,.26,amber);
      box(x,9.4,-11.27,.18,1.8,.19,cream);
    }
  }
}

// Illustrative vehicle lanes, passenger canopies and trailers at ferry berths.
function ferryApron({box},fine,seed){
  box(0,.05,0,55,.1,32,0x68747c);
  for(let i=-5;i<=5;i++)box(4.2,.12,i*2.95,44,.04,.13,cream);
  for(const v of [-8.85,8.85]){
    for(const u of [-24,-17])box(u,2.45,v,.4,5,.4,steel);
    box(-20.5,5.05,v,12,.42,11.85,0xe1ebeb);
    box(-20.5,1.1,v,5.2,2.2,1.72,0xd6dad5);
    box(-20.5,2.55,v,5.2,.95,1.72,0x254656);
  }
  if(!fine)return;
  for(let i=0;i<6;i++){
    const z=(i-2.5)*2.95;
    if((i+seed)%4===0)continue;
    box(15,.65,z,13,1,2.25,iron);
    box(15,2.54,z,12.8,2.86,2.42,i%2?cream:0x9baeb7);
    box(6.79,1.49,z,2.73,2.64,2.35,i%3?steel:amber);
    box(6.6,2.63,z,2.55,.84,2.25,0x224253);
  }
}

export function portFittings({T,edges,ground,land,industrial,occupied,contains,detail=true,material,tidal=false,ferry}){
  const root=new T.Group(),stats={quays:0,cranes:0,stacks:0,tanks:0,warehouses:0,instances:0};
  if(ferry)stats.aprons=0;
  root.name='Commercial quay · estimated';
  root.userData.stats=stats;
  const mat=material||new T.MeshLambertMaterial();
  root.userData.dispose=()=>{
    for(const m of root.children){m.geometry.dispose();m.dispose();}
    if(!material)mat.dispose();
    root.clear();
  };
  const boxes=[],drums=[],part=new T.Object3D(),color=new T.Color(),sites=[],berths=[];
  const rows=edges.map(([x,z,u,v])=>[x,z,u,v,Math.hypot(u-x,v-z)]).filter(r=>r[4]>42)
    .sort((a,b)=>b[4]-a[4]);
  if(!rows.length)return root;
  const [ax,az,bx,bz]=rows[0],ox=(ax+bx)*.5,oz=(az+bz)*.5;
  root.position.set(ox,0,oz);
  function berth(x,z,tx,tz,L){
    if(contains&&!contains(x,z))return;
    // Reverse the frame when the polygon is wound the other way around.
    const world=(u,v)=>[x+tx*u-tz*v,z+tz*u+tx*v];
    if(!land(...world(0,2))){tx=-tx;tz=-tz;}
    if(!industrial(...world(0,24))&&!industrial(...world(0,62)))return;
    const h=ground(...world(0,1));
    if(!(h>.35&&h<6))return;
    for(const u of [-L*.45,0,L*.45]){
      if(!land(...world(u,5))||land(...world(u,-4))||Math.abs(ground(...world(u,1))-h)>.8)return;
    }
    const yaw=-Math.atan2(tz,tx);
    function frame(along,depth,base){
      function box(u,y,v,w,a,d,tint,pitch=0,list=boxes){
        const [px,pz]=world(u+along,v+depth);
        part.position.set(px-ox,base+y,pz-oz);
        part.rotation.set(pitch,yaw,0,'YXZ');
        part.scale.set(w,a,d);part.updateMatrix();
        list.push(part.matrix.clone(),tint);
      }
      const beam=(u,y0,v0,y1,v1,w,tint)=>box(u,(y0+y1)*.5,(v0+v1)*.5,
        w,w,Math.hypot(v1-v0,y1-y0),tint,-Math.atan2(y1-y0,v1-v0));
      const drum=(u,y,v,r,a,tint)=>box(u,y,v,r,a,r,tint,0,drums);
      return {box,beam,drum};
    }
    quay(frame(0,0,0),L,h+.06,detail,tidal);stats.quays++;
    // Keep the base clear of other scenery and open water, including when
    // large curved wharves, sloping rock and occupied berths adjoin a tile.
    function site(kind,draw,u,v,w,d,salt=0){
      const [px,pz]=world(u,v);
      if(contains&&!contains(px,pz)||!industrial(px,pz))return false;
      if(clashes(sites,px,pz,tx,tz,w/2,d/2))return false;
      let lo=Infinity,hi=-Infinity;
      const steps=draw===yard?[-.5,0,.5]:[-.5,-.25,0,.25,.5];
      for(const i of steps)for(const j of [-.5,0,.5]){
        const pos=world(u+i*w,v+j*d);
        if(!land(...pos)||occupied?.(...pos)||salt&&contains&&!contains(...pos))return false;
        const y=ground(...pos);
        lo=Math.min(lo,y);hi=Math.max(hi,y);
      }
      if(!(hi<9&&lo>.25&&hi-lo<(salt?1.2:2.3)))return false;
      sites.push([px,pz,tx,tz,w/2,d/2]);
      const local=frame(u,v,hi+.14);
      const block=hi-lo+.65;
      local.box(0,-block/2,0,w,block,d,0x888984);
      if(draw!==yard||detail)local.box(0,-.06,0,w-.9,.13,d-.9,draw===yard?0x727a7e:0x666d6d);
      draw(local,detail,seed+salt);stats[kind]++;
      return true;
    }
    const seed=Math.abs(Math.floor(x/19)*241+Math.floor(z/17)*223);
    if(L<72)return;
    if(ferry?.(x,z)){
      site('aprons',ferryApron,0,29,56,33);
      return;
    }
    const handled=stats.cranes<(detail?5:3)&&L>=98&&site('cranes',gantry,0,21,42,34);
    if(handled){
      for(const u of [-30,30])site('stacks',containers,u,75,52,15);
    }else if(seed%3===0)site('tanks',tanks,0,29,45,25);
    else if(!site('warehouses',warehouse,0,27,61,30))site('stacks',containers,0,20,52,15);
    // Existing cranes can occupy the waterfront in the base scenery. Their
    // backland is eligible even where no new crane can be placed.
    if(L>=96)berths.push({world,site,L,seed});
  }
  const limit=detail?12:7;
  for(const [x,z,u,v,len] of rows){
    if(stats.quays>=limit)break;
    const n=Math.ceil(len/184),L=len/n;
    for(let k=0;k<n&&stats.quays<limit;k++){
      const t=(k+.5)/n;
      berth(x+(u-x)*t,z+(v-z)*t,(u-x)/len,(v-z)/len,L);
    }
  }
  // Expand in depth order, keeping waterside aprons and cross aisles open.
  // Keep the work bounded when there are many industrial edges in one cell.
  let count=0,tries=0;
  rowsOfYards:for(let row=0;row<(detail?5:4);row++)for(const {world,site,L,seed} of berths){
    const n=Math.floor(L/34),v=139+row*94;
    for(let i=0;i<n;i++){
      if(tries++>=(detail?135:78)||count>=(detail?64:44))break rowsOfYards;
      const u=(i-(n-1)*.5)*34,salt=1+i*73+row*347;
      if(!land(...world(u,v*.5))||!land(...world(u,v-56)))continue;
      if(i+1<n&&row>0&&(seed+i+row*3)%9===0&&
         site('warehouses',warehouse,u+17,v,62,32,salt)){i++;count++;continue;}
      if(site('stacks',yard,u,v,30,81,salt))count++;
    }
  }
  // All members of a cell use a shared material and at most two draw calls.
  for(const list of [boxes,drums]){
    if(!list.length)continue;
    const geo=list===boxes?new T.BoxGeometry():new T.CylinderGeometry(1,1,1,detail?20:12);
    const mesh=new T.InstancedMesh(geo,mat,list.length/2);
    for(let i=0;i<list.length;i+=2){
      mesh.setMatrixAt(i/2,list[i]);
      mesh.setColorAt(i/2,portPaint(color.setHex(list[i+1])));
    }
    mesh.layers.enable(12);
    stats.instances+=mesh.count;root.add(mesh);
  }
  return root;
}
