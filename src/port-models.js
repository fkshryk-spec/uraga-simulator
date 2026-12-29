import * as T from '../vendor/three.module.min.js';

// Original, illustrative port architecture. X is the width, Y is up, +Z faces the quay.
// Use the caller's mapped location and orientation. No geographic offsets are added here.
const unitBox = new T.BoxGeometry(1, 1, 1);
const cylinder = new T.CylinderGeometry(1, 1, 1, 20);
const rod = new T.CylinderGeometry(1, 1, 1, 6);
const roofCone = new T.CylinderGeometry(.13, 1, 1, 20);
// A triangle at either end of a gable, supporting the two pitched roof panels.
const gableEnd = new T.BufferGeometry();
gableEnd.setAttribute('position',new T.Float32BufferAttribute([
   .5,0,-.5,  .5,1,0,  .5,0,.5, -.5,0,-.5, -.5,1,0, -.5,0,.5
],3));
gableEnd.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,0,0,0,.5,1,1,0],2));
gableEnd.setIndex([0,1,2,3,5,4]);
gableEnd.computeVertexNormals();
const Y = new T.Vector3(0, 1, 0);
const palettes = [
  // Roof, entrance trim, wall, canopy. Different silhouettes per port.
  [0x47697a, 0x0085a3, 0xf4f1df, 0xdde6e9],
  [0x678a8d, 0x337477, 0xe9ece4, 0xe9efea],
  [0x566b79, 0x466f8d, 0xf6ead2, 0xdfd2b2],
  [0x9a6750, 0xa35b3f, 0xf5edda, 0xe7c99e],
  [0xb96046, 0x2e837b, 0xfff3d7, 0xddd7bd],
  [0x537e96, 0x147f98, 0xf1eeec, 0xe1ded8],
  [0x627783, 0xa4533a, 0xf6e9ce, 0xf7efdc]
];

// Bake per-piece colour and transformation into two indexed meshes per building:
// tiled concrete and untextured metal/glazing. Do not change the shared texture.
function batch(parent, concrete) {
  const pool = [0, 1].map(() => ({ points: [], normals: [], uv: [], colors: [], ids: [] }));
  const p = new T.Vector3(), n = new T.Vector3(), c = new T.Color();
  const quat = new T.Quaternion(), euler = new T.Euler();
  function part(geom, color, x, y, z, w, h, d, rotation, tiled = false) {
    if (Math.min(w,h,d) <= .0001) return;
    const b = pool[concrete && tiled ? 1 : 0], base = b.points.length / 3;
    const {position, normal, uv} = geom.attributes;
    c.setHex(color);
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      p.set(p.x*w, p.y*h, p.z*d);
      n.fromBufferAttribute(normal, i);
      const span = geom === unitBox ? (n.x ? d : w) : Math.PI * (w+d);
      const rise = Math.abs(n.y) === 1 ? d : h;
      n.set(n.x/w, n.y/h, n.z/d).normalize();
      if (rotation) { p.applyQuaternion(rotation); n.applyQuaternion(rotation); }
      b.points.push(x+p.x, y+p.y, z+p.z);
      b.normals.push(n.x,n.y,n.z);
      b.colors.push(c.r,c.g,c.b);
      b.uv.push(uv.getX(i)*span/7, uv.getY(i)*rise/7);
    }
    for (let i = 0; i < geom.index.count; i++) b.ids.push(base + geom.index.getX(i));
  }
  function box(color, x,y,z, w,h,d, tilt = 0, roll = 0, tiled = false) {
    part(unitBox, color, x,y,z, w,h,d, (tilt||roll) && quat.setFromEuler(euler.set(tilt,0,roll)), tiled);
  }
  function line(color, a, b, r=.065, thick=0) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b);
    const delta = B.clone().sub(A), m = A.lerp(B,.5), length = delta.length();
    if (length < .0001) return;
    part(thick ? unitBox : rod, color, m.x,m.y,m.z, r,length,thick||r, quat.setFromUnitVectors(Y,delta.normalize()));
  }
  function finish() {
    pool.forEach((b,i) => {
      if (!b.ids.length) return;
      const g = new T.BufferGeometry();
      for (const [key, array, size] of [['position',b.points,3], ['normal',b.normals,3], ['color',b.colors,3], ['uv',b.uv,2]]) {
        g.setAttribute(key,new T.Float32BufferAttribute(array,size));
      }
      g.setIndex(b.ids);
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g,new T.MeshLambertMaterial({ vertexColors:true, map: i ? concrete : null }));
      mesh.name = i ? 'Pier concrete' : 'Pier details';
      mesh.receiveShadow = true;
      parent.add(mesh);
    });
  }
  return {box,line,part,finish};
}

export function portBuilding(parent, item, seed=0, concrete=null) {
  const type=item.type;
  if (!['terminal','warehouse','crane','tank'].includes(type)) return;
  const i=((seed|0)%7+7)%7;
  const [roof, accent, wall, canopy]=palettes[i];
  const W=Math.max(4,Number(item.width)||12), D=Math.max(4,Number(item.depth)||12);
  const H=Math.max(2.8,Number(item.height)||({terminal:11,warehouse:8,crane:30,tank:12})[type]);
  const {box,line,part,finish}=batch(parent,concrete);
  const stone=0xb8bcb6, sill=0x93a3a7, dark=0x243f4d, window=0x3e7586, light=0xf9f5e9, metal=0x728589;
  const core=(color,x,y,z,w,h,d)=>box(color,x,y,z,w,h,d,0,0,true);
  function fan(x,y,z,w,d,h) {
    box(sill,x,y+h*.5,z,w,h,d);
    box(light,x,y+h,z,w+.12,.11,d+.12);
    for(let j=0;j<3;j++) box(dark,x,y+h*(.24+j*.24),z+d*.5+.03,w*.79,.07,.08);
  }
  function gable(base,crown,front,back,width,color,x=0) {
    const rise=crown-base, len=(front-back)/2;
    for(const s of [-1,1]) {
      box(color,x,base+rise*.5,(front+back)/2+s*len/2,width,.19,Math.hypot(len,rise),s*Math.atan2(rise,len));
      box(light,x,base-.09,(front+back)/2+s*(len-.05),width,.24,.16);
    }
    part(gableEnd,wall,x,base,(front+back)/2,width-.82,rise,2*len);
  }
  function glazing(faceX,cy,faceZ,width,h,bays) {
    for (let k=0;k<bays;k++){
      const step=width/bays, x=faceX-width*.5+(k+.5)*step;
      box(k%4===2?window:dark,x,cy,faceZ,step-.095,h,.096);
      box(0x80a3aa,x,cy+h*.27,faceZ+.06,step-.095,h*.2,.045);
      box(light,x-step*.5,cy,faceZ+.08,.10,h+.12,.16);
    }
    box(sill,faceX,cy-h*.5,faceZ+.085,width+.13,.145,.22);
    box(light,faceX,cy+h*.5+.06,faceZ+.075,width+.2,.2,.28);
  }
  if(type==='terminal') {
    // Recess the main wall to keep the covered entrance inside the mapped footprint.
    const entry=Math.min(4.8,D*.17), F=D/2-entry, B=-D/2+.65;
    const style=['stepped','gull','gable','gable','island','gull','stepped'][i];
    const top=H*({stepped:.8,gull:.84,gable:.83,island:.73})[style];
    const setback=top>7 ? 2 : 1;
    core(stone,0,.28,(B+F)/2,W,.56,F-B+.55);
    core(wall,0,(top+.48)/2,(B+F)/2,W-.9,top-.48,F-B);
    box(accent,0,top-.39,(B+F)/2,W-.52,.32,F-B+.38);
    const bays=Math.max(4,Math.round((W-2)/3.25)), entrance=Math.min(10,W*.34);
    const floor=top/setback;
    glazing(0,.52+floor*.395,F+.06,W-2.35,floor*.56,bays);
    if(setback===2)glazing(0,floor*1.47,F+.06,W-2.35,floor*.56,bays);
    // Sunshades, side glazing, window mullions, entrance and bollards.
    for(const s of [-1,1]){
      const sideCount=Math.max(2,Math.floor((F-B)/3.6));
      for(let k=0;k<sideCount;k++) {
        const z=B+(k+.5)*(F-B)/sideCount;
        box(dark,s*(W/2-.39),top-.48*floor,z,.18,.46*floor,(F-B)/sideCount-.4);
      }
      for(let k=0;k<3;k++)box(metal,s*(entrance*.5+.53+k*.82),.48,F+.93,.16,.96,.16);
    }
    box(dark,0,.37*floor,F+.16,entrance,.74*floor,.18);
    for(const s of [-1,1])box(window,s*entrance*.234,.35*floor,F+.275,entrance*.426,.63*floor,.08);
    const posts=Math.max(4,Math.round((W-1.4)/6.2)), roofbase=.87*floor;
    for(let j=0;j<=posts;j++){
      const x=(j/posts-.5)*(W-2.1);
      if(Math.abs(x)<entrance*.32)continue;
      core(light,x,roofbase/2,D/2-.65,.31,roofbase,.36);
      core(stone,x,.41,D/2-.65,.46,.82,.49);
    }
    box(canopy,0,roofbase,F+entry/2,W-.8,.31,entry,0.035);
    box(accent,0,roofbase-.07,D/2-.065,W-.76,.4,.13);
    // Distinct rooflines at the seven stops.
    if(style==='stepped'){
      box(roof,0,top+.1,(F+B)/2,W,.23,F-B+.77);
      const center=i===0 ? W*.12 : -W*.17, width=W*(i===0?.48:.41);
      const ch=H-top-.24, cz=F-2.5, dz=Math.min(D*.46,10);
      core(light,center,top+ch/2,cz-dz/2,width,ch,dz);
      glazing(center,top+ch*.51,cz+.075,width-.8,ch*.55,Math.ceil(width/3.5));
      box(roof,center,H-.12,cz-dz/2,width+.82,.24,dz+.72);
      for(const s of [-1,1])fan(s*W*.31,top+.23,B+2.5,2.7,1.54,Math.min(1.35,H-top-.3));
    } else if(style==='gull') {
      const tilt=(i===1?1:-1)*Math.atan2(H-top-.25,W*.25);
      const span=W*.25/Math.cos(tilt);
      for(let k=0;k<4;k++) {
        const x=(k-1.5)*W*.25, roll=k%2 ? -tilt : tilt;
        box(roof,x,(H+top)/2,(B+F)/2,span,.22,F-B+1.05,0,roll);
        box(light,x,(H+top)/2-.16,F+.5,span,.43,.16,0,roll);
        box(canopy,x,(H+top)/2-.12,(B+F)/2,.32,H-top-.24,F-B-.65);
        box(canopy,x,top,(B+F)/2,W*.25,.155,F-B);
      }
    } else if(style==='island') {
      // Small hipped tile roof with a long ridge.
      for(let k=0;k<11;k++){
        const w=W-k*.89,d=F-B+.84-k*.72,h=(H-top)/11;
        box(roof,0,top+(k+.5)*h,(B+F)/2,w,h+.035,d);
      }
    } else {
      gable(top,H-.12,F+.39,B-.38,W,roof);
      box(accent,0,top-.25,F+.31,W-.35,.36,.16);
    }
  } else if(type==='warehouse'){
    const eave=H*.866, span=D-.85;
    const variation=(Math.round(W+D)+i)%4;
    const metalRoof=[roof,0x7f969e,0x9babad,0x637681][variation];
    core(0xc2c5bf,0,.44,0,W-.32,.88,D-.41);
    core(variation%2 ? 0xd4dad9 : 0xded9c9,0,eave/2,0,W-.85,eave,span);
    gable(eave,H-.12,D/2,-D/2,W,metalRoof);
    const bays=Math.max(1,Math.floor(W/10.5));
    const door=Math.min(6.91,(W-1)/bays*.79),doorH=Math.min(5.3,eave*.72);
    for(let k=0;k<bays;k++){
      const x=(W-2.12)*((k+.5)/bays-.5);
      box(dark,x,.58+doorH/2,span/2+.05,door+.27,doorH+.3,.14);
      box(variation===1?0x537386:metal,x,.58+doorH/2,span/2+.15,door,doorH,.11);
      for(let j=1;j<4;j++)box(sill,x,.58+j*doorH/4,span/2+.23,door,.066,.05);
      box(light,x,.73+doorH,span/2+.19,door+.57,.16,.42);
      if(eave-doorH>1.48)box(window,x,eave-.67,span/2+.04,door,.63,.11);
    }
    for(let k=0;k<=bays*2;k++){
      const x=(W-.87)*(k/(2*bays)-.5);
      box(sill,x,eave/2,span/2+.07,.15,eave,.15);
    }
    for(let k=0;k<Math.ceil(W/35);k++){
      const x=(W-6)*((k+.5)/Math.ceil(W/35)-.5);
      box(light,x,H-.06,0,3.8,.22,1.63);
    }
  } else if(type==='tank'){
    const radius=Math.min(W,D)*.43, shell=H*.89;
    const foundation=Math.min(.6,H*.045);
    part(cylinder,stone,0,foundation/2,0,radius*1.11,foundation,radius*1.11,null,true);
    part(cylinder,light,0,shell/2,0,radius,shell,radius);
    part(roofCone,0xd6dedc,0,H*.929,0,radius+.08,H*.08,radius+.08);
    for(let j=1;j<=4;j++)part(cylinder,j===4?accent:sill,0,j*shell*.247,0,radius+.072,.105,radius+.072);
    const p=(a,y,r)=>[r*Math.sin(a),y,r*Math.cos(a)];
    for(let k=0;k<20;k++) {
      const a=2*Math.PI*k/20, b=2*Math.PI*(k+1)/20;
      line(metal,p(a,shell,radius),p(a,H,radius),.043);
      line(metal,p(a,H,radius),p(b,H,radius),.049);
    }
    for(const s of [-1,1])line(accent,[s*.33,foundation,radius+.24],[s*.33,H,radius+.24],.068);
    for(let k=0;k<Math.min(90,Math.floor(shell/.35));k++){
      const y=foundation+k*.35;
      line(accent,[-.33,y,radius+.24],[.33,y,radius+.24],.038);
    }
    const off=-radius*.45,dist=radius*.923;
    line(metal,[off,shell,dist],[off,.53,dist],.16);
    line(metal,[off,.53,dist],[off,.53,D*.5],.16);
  } else {
    // Rail-mounted harbour crane, illustrative proportions.
    const red=0xd76440, yellow=0xe9ac37, truss=i%2 ? yellow : red;
    const X=W*.39,Z=D*.42;
    for(const s of [-1,1]){
      box(dark,s*X,.39,0,Math.min(1.27,W*.15),.78,D*.95);
      for (const t of [-1,1]){
        line(truss,[s*X,.5,t*Z],[s*X*.55,H*.45,t*Z*.38],.61,.74);
        line(truss,[s*X*.88,H*.14,t*Z*.84],[s*X*.64,H*.385,-t*Z*.48],.19,.25);
      }
      line(truss,[s*X*.57,.42*H,0],[0,.99*H,-.19*D],.4,.52);
      line(truss,[s*X*.24,.48*H,-.16*D],[s*X*.18,.72*H,.49*D],.48,.51);
      line(dark,[0,.99*H,-.19*D],[s*X*.18,.72*H,.49*D],.068);
      line(dark,[0,.99*H,-.19*D],[s*X*.18,.48*H,-.39*D],.068);
      line(dark,[s*.28,H*.72,D*.48],[s*.28,H*.23,D*.48],.044);
    }
    box(truss,0,.45*H,0,.71*W,.73,.85*D);
    box(sill,0,.486*H,-D*.28,W*.48,1.82,D*.28);
    box(truss,0,H*.23,D*.48,W*.48,.6,.5);
    box(light,.22*W,.51*H,D*.18,W*.19,H*.12,D*.22);
    box(window,.22*W,.516*H,D*.18,W*.196,H*.065,D*.225);
    box(truss,0,H*.72,.49*D,.24*W,.6,.48);
  }
  finish();
}
