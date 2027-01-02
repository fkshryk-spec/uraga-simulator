import {towerPaint,towerDimensions,aidVisible} from './aid-profile.js';
import {seaConditions} from './weather.js';
import * as T from 'three';
import {bayMarks} from './bay-aids.js';
import {tokyoAids} from './tokyo-stations.js';
import {timberTower} from './timber-tower.js';
import {METRES_PER_NM} from './units.js';
import {project,unproject} from './coordinates.js';
import {signalAt,topmark} from './mark-signals.js';
import {ondoHeadland} from './ondo-aids.js';
import {fittingAt} from './equipment-points.js';
import {portForm} from './pier-parts.js';

const white=0xfff9eb, red=0xf02d2c, green=0x02af66, dark=0x243441, steel=0xa7b7bd;
// Offsets from listed tower positions to the nearest data/coast.json segment
// in the local metre plane. These affect only the plinth, never navigation.
const plinthEnds={2022:[-2.78,-2.43],2029:[5.9,.2],2031:[.61,-.83],
  2032:[3.03,-1.49],2082:[-.74,1.35],2072.3:[-1.8,-.2]};

// NOAA GML General Solar Position Calculations. Work in UTC throughout,
// including the previous UTC date for Japan's early morning hours.
const rad=Math.PI/180;
export function daylight(epoch,point,direction){
  const ll=point&&Number.isFinite(point.lat)&&Number.isFinite(point.lon)?point:
    point?unproject(point):{lon:139.75,lat:35.25};
  const latitude=ll.lat*rad,longitude=ll.lon;
  if(!Number.isFinite(epoch))return 1;
  const year=new Date(epoch).getUTCFullYear();
  const first=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  const g=2*Math.PI*(epoch-first-43200000)/(end-first);
  const {sin,cos}=Math;
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
  const decl=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)
    -.002697*cos(3*g)+.00148*sin(3*g);
  const minutes=(epoch-first)%86400000/60000;
  const hourAngle=((minutes+eq)/4+longitude-180)*rad;
  const altitude=Math.asin(sin(latitude)*sin(decl)+cos(latitude)*cos(decl)*cos(hourAngle))/rad;
  // Local basis in the scene is east, up, south.
  direction?.set(-cos(decl)*sin(hourAngle),sin(altitude*rad),
    sin(latitude)*cos(decl)*cos(hourAngle)-cos(latitude)*sin(decl));
  return T.MathUtils.smoothstep(altitude,-6,6);
}

// Build one mesh per profile and instance repeated marks. Coordinates are
// metres above local ground for a lighthouse, above water for floating aids.
function shape(){
  const positions=[],colors=[],c=new T.Color();
  function face(a,b,d,tint){
    positions.push(...a,...b,...d);
    c.setHex(tint);
    for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b);
  }
  function tier(tint,lo,hi,r,R=r,n=12,x=0,z=0,cap=true){
    const point=(j,y,radius)=>{
      const a=2*Math.PI*j/n;
      return [x+Math.cos(a)*radius,y,z+Math.sin(a)*radius];
    };
    for(let i=0;i<n;i++){
      const paint=typeof tint==='function'?tint(i):tint;
      const a=point(i,lo,r),b=point(i+1,lo,r),d=point(i,hi,R),e=point(i+1,hi,R);
      face(a,d,b,paint);
      face(d,e,b,paint);
      if(cap)face(d,[x,hi,z],e,paint);
    }
  }
  function gallery(tint,y,r){
    tier(tint,y-.25,y,r,r);
    tier(tint,y+.83,y+.91,r*.96,r*.96,12,0,0,false);
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6;
      tier(tint,y,y+.89,.043,.043,4,.95*r*Math.cos(a),.95*r*Math.sin(a));
    }
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    return g;
  }
  return {tier,gallery,finish,face};
}

function channelMark(color,fixed,regionA,tidal,southCardinal=false,bayDetail=false){
  const {tier,gallery,finish}=shape();
  const head=topmark(regionA?({red:'green',green:'red'}[color]??color):color);
  const centre=head==='sphere',paint=color==='green'?green:color==='yellow'?0xfac53b:color==='white'?white:red;
  const pattern=centre?i=>Math.floor(i/2)%2?white:red:paint;
  const y=fixed?9:centre?6.1:5;
  if(fixed){
    tier(0x85888a,tidal?-20:-1.6,1.9,2.09,1.84);
    tier(dark,1.91,2.34,1.81,1.81);
    if(southCardinal){
      tier(paint,2.28,5.6,1.27,1.1);
      tier(dark,5.6,y,1.1,.9);
    }else tier(centre?pattern:paint,2.28,y,1.27,.9);
  }else{
    const r=centre?2.73:1.94;
    tier(dark,-1.6,.12,r*.69,r);
    tier(pattern,.12,1.36,r,r);
    tier(pattern,1.36,1.72,r,.76*r);
    tier(pattern,1.72,y,r*.52,r*.37,8);
  }
  gallery(centre?white:paint,y,fixed?2.12:1.52);
  if(bayDetail){
    // The skirts, access gear and reinforcing collars are scenic estimates.
    // Keep the physical topmark, focal plane and signal timing independent.
    const r=centre?2.73:1.94;
    if(fixed){
      tier(steel,1.52,1.68,1.93,1.93);
      tier(paint,y-.83,y-.22,1.03,2.01);
      tier(dark,2.41,2.62,1.32,1.32);
      for(const x of [-.32,.32])tier(steel,2.41,y,.065,.065,5,x,-1.32);
      for(let i=0;i<12;i++)tier(steel,2.63+i*.5,2.73+i*.5,.35,.35,4,0,-1.29);
    }else{
      tier(dark,.21,.43,r+.055,r+.055);
      tier(pattern,1.27,1.49,r+.055,r+.055);
      for(let i=0;i<4;i++){
        const a=Math.PI*(i+.5)/2;
        tier(steel,1.55,y-.2,.075,.075,5,Math.cos(a)*1.42,Math.sin(a)*1.42);
      }
      tier(pattern,y-.63,y-.28,r*.38,1.48);
    }
    tier(steel,y+.59,y+.69,.54,.54);
  }
  tier(dark,y,y+.68,.5,.5);
  tier(centre?0xffe7aa:paint,y+.68,y+1.24,.39,.39);
  tier(steel,y+1.24,y+1.93,.11,.11,6);
  if(southCardinal){
    tier(dark,y+1.83,y+3.04,.03,.67);
    tier(dark,y+3.16,y+4.37,.03,.67);
  }else if(centre){
    // Spherical red topmark for safe water, cone/cylinder for lateral marks.
    for(let i=0;i<6;i++){
      const a=(i-3)*Math.PI/6,b=a+Math.PI/6;
      tier(red,y+2.46+.72*Math.sin(a),y+2.46+.72*Math.sin(b),
        Math.max(.01,.72*Math.cos(a)),Math.max(.01,.72*Math.cos(b)));
    }
  }else tier(paint,y+1.83,y+3.27,.67,head==='cone' ? .035 : .67);
  const geometry=finish();
  // Offset just clear of the lantern housing for depth-tested glow.
  geometry.userData.lamp={height:y+.96,radius:.43};
  return geometry;
}

function tower(name,m,bayDetail=false){
  const {tier,gallery,finish,face}=shape();
  if(m.ondoTower||name==='神島灯台')ondoHeadland({tier,face},towerDimensions(m).scale,name==='神島灯台');
  if(m.tower){
    const {n,base,accent,band,lattice}=towerPaint(m);
    const shaft=lattice?1.38:1.94;
    tier(0xa8a69d,-2.4,.8,shaft+1,shaft+.65,n);
    for(let i=0;i<5;i++){
      const color=band&&i%2?accent:base;
      const lo=.8+1.69*i,hi=lo+1.69;
      if(lattice){
        for(const x of [-1,1])for(const z of [-1,1])tier(color,lo,hi,.13,.13,5,x,z);
        tier(color,hi-.19,hi,1.68,1.68,4);
      }else tier(color,lo,hi,shaft-.126*i,shaft-.126*(i+1),n);
    }
    gallery(base,9.32,2.18);
    tier(base,9.25,10.4,1.35,1.22,10);
    tier(0x283f50,10.4,12.68,1.19,1.19,10);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      tier(base,10.39,12.69,.068,.068,4,1.19*Math.cos(a),1.19*Math.sin(a));
    }
    tier(base,12.68,14.12,1.47,.29,10);
    tier(steel,14.12,14.81,.07,.07,5);
    const geometry=finish();
    geometry.userData.lamp={height:11.585,radius:1.4};
    geometry.userData.gallery={y:9.32,scale:1};
    return geometry;
  }
  const ashika=name==='海獺島灯台',kannon=name==='観音埼灯台';
  const y=kannon?13.9:ashika?9.8:name==='剱埼灯台'?12.25:9.25;
  const r=kannon?3.38:ashika?2.13:2.74, n=kannon?8:16;
  if(ashika){
    tier(0x5d5c52,-1.9,.49,7.1,6.36,9);
    tier(0x918a75,.49,1.15,5.46,3.56,7);
  }
  tier(0xc5c4b8,-2.6,1.6,r+1.3,r+.82,n);
  tier(white,1.6,y*.45,r+.7,r+.43,n);
  tier(ashika?dark:white,y*.45,y*.75,r+.43,r+.16,n);
  tier(white,y*.75,y-.45,r+.16,r,n);
  tier(white,y-.45,y,r,r+1.15,n);
  gallery(white,y+.18,r+1.25);
  tier(white,y+.18,y+1.19,r*.83,r*.83);
  tier(0x2c4557,y+1.19,y+3.48,r*.76,r*.76);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    tier(steel,y+1.15,y+3.53,.088,.088,4,r*.765*Math.cos(a),r*.765*Math.sin(a));
  }
  if(bayDetail){
    // Recessed panes along the tapered sides and weathering under the ledges.
    // Work in the tower's local coordinate frame, with the lamp left in place.
    for(const [lo,hi,ra,rb] of [[1.6,y*.45,.7,.43],[y*.45,y*.75,.43,.16],[y*.75,y-.45,.16,0]]){
      for(let i=0;i<n;i+=n/4){
        const a=(i+.5)*2*Math.PI/n;
        const at=(t,w)=>{
          const dist=(r+ra+(rb-ra)*t)*Math.cos(Math.PI/n)+.052;
          return [dist*Math.cos(a)-w*Math.sin(a),lo+(hi-lo)*t,dist*Math.sin(a)+w*Math.cos(a)];
        };
        const w=Math.min(.41,r*Math.sin(Math.PI/n)*.68);
        const p=at(.21,-w),q=at(.21,w),s=at(.74,w),t=at(.74,-w);
        face(p,q,s,0x3b5362);face(p,s,t,0x3b5362);
      }
    }
    tier(steel,y-.32,y-.17,r+.67,r+1,n);
    tier(steel,y+3.45,y+3.63,r*.94,r*.94);
    const cap=i=>Math.max(.36,r*.92*Math.cos(i*Math.PI/10));
    for(let i=0;i<5;i++)tier(white,y+3.63+i*.244,y+3.63+(i+1)*.244,cap(i),cap(i+1));
  }else tier(white,y+3.48,y+4.85,r*.92,.36);
  tier(dark,y+4.85,y+5.56,.078,.078,6);
  const geometry=finish();
  geometry.userData.lamp={height:y+2.335,radius:r*.765+.2};
  geometry.userData.gallery={y:y+.18,scale:(r+1.25)/2.18};
  return geometry;
}

export {signalAt} from './mark-signals.js';

// One depth-tested point cloud. Draw from the near surface of each lantern
// so the glass does not hide its light. Hills and nearby ships still can.
function installSignals(scene,lamps){
  const g=new T.BufferGeometry();
  const paint=new T.BufferAttribute(new Float32Array(lamps.length*3),3);
  paint.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(l=>[l.x,l.y,l.z]),3));
  g.setAttribute('radius',new T.Float32BufferAttribute(lamps.map(l=>l.radius),1));
  g.setAttribute('tint',paint);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{pixelRatio:{value:Math.min(2,globalThis.devicePixelRatio||1)},intensity:{value:0}},
    vertexShader:`
      uniform float pixelRatio;
      attribute float radius;
      attribute vec3 tint;
      varying vec3 lightColor;
      void main(){
        vec3 p=position+normalize(cameraPosition-position)*radius;
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(11.+9000./max(eye.z*-1.,1.),10.,68.)*pixelRatio;
        lightColor=tint;
      }`,
    fragmentShader:`
      varying vec3 lightColor;
      uniform float intensity;
      void main(){
        float r=2.*length(gl_PointCoord-vec2(.5));
        if(r>1.||dot(lightColor,lightColor)==0.)discard;
        float core=1.-smoothstep(.14,.29,r);
        float halo=.58*exp(-5.*r*r);
        vec3 c=mix(lightColor,vec3(1.),.30*core);
        gl_FragColor=vec4(c,max(core,halo)*intensity);
        #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(g,mat);
  points.userData.signalTargets=lamps.map(l=>l.item);
  points.name='Lighthouse signals';
  points.visible=false;
  scene.add(points);
  const colors={white:[1,.87,.55],green:[.008,1,.14],red:[1,.009,.003],yellow:[1,.69,.033],blue:[.02,.18,1],orange:[1,.22,.01]};
  scene.userData.updateLights=(seconds,camera,epoch,weather)=>{
    const day=daylight(epoch,camera.position);
    const visibility=weather?seaConditions(weather).visibility:Infinity;
    const eye=camera.position;
    scene.userData.tokyoAids?.(eye,scene.userData);
    for(const {mesh,x,z,reach} of scene.userData.aidModels??[]){
      mesh.visible=Math.hypot(x-eye.x,z-eye.z)<=Math.min(reach+eye.y*4,visibility);
    }
    const offset=scene.userData.tideOffset??0;
    if(scene.userData.appliedTide!==offset){
      for(const m of scene.userData.fixedMarks??[])m.position.y=-offset;
      const pos=g.getAttribute('position');
      lamps.forEach((l,i)=>{if(l.fixed)pos.setY(i,l.y-offset);});
      pos.needsUpdate=true;
      scene.userData.appliedTide=offset;
    }
    // Only the displayed glow is gated. Never alter the characteristic or
    // reset the flash phase when the vessel passes through twilight.
    mat.uniforms.intensity.value=1-T.MathUtils.smoothstep(day,.04,.5);
    if(day>=.5){
      points.visible=false;
      paint.array.fill(0);
      return;
    }
    let visible=false;
    lamps.forEach(({x,z,light},i)=>{
      const east=x-eye.x,north=eye.z-z;
      const bearing=(Math.atan2(east,north)*180/Math.PI+360)%360;
      const distance=Math.hypot(east,north);
      const signal=aidVisible(light,distance,visibility)&&signalAt(light,seconds,bearing,epoch,distance/METRES_PER_NM);
      if(signal&&colors[signal]){
        paint.setXYZ(i,...colors[signal]);
        if(light.fixedRangeNm&&seconds%light.period>=light.intervals[0][1]){
          const [r,g,b]=colors[signal];
          paint.setXYZ(i,r*.24,g*.24,b*.24);
        }
        visible=true;
      }else paint.setXYZ(i,0,0,0);
    });
    paint.needsUpdate=visible;
    points.visible=visible;
  };
}

// Light lists also class some land towers as beacons. Scaling their posts
// to focal height would turn a headland into a hundred-metre column.
const isTower=m=>m.type==='lighthouse'||m.bayAid&&m.type==='leading'||m.type==='beacon'&&!m.southCardinal&&
  (m.towerHeight>0||m.focusHeight>30||/tower|skelet|lattice/i.test(m.tower??''));

// An identity derived only from the existing aid shape and day colours.
function artId(m,profile,bayDetail,tidal){
  if(profile==='timberWest')return 'timber';
  if(isTower(m)){
    if(m.ondoTower||m.name==='神島灯台')return profile;
    if(m.tower)return 'tower-'+Object.values(towerPaint(m)).join('-');
    const key=({'観音埼灯台':'kannon','海獺島灯台':'ashika','剱埼灯台':'ken'})[m.name]??'plain';
    return 'coast-'+key+(bayDetail?'-bay':'');
  }
  const fixed=m.type!=='buoy';
  return [fixed?'post':'buoy',m.color||'plain',m.regionA?'A':'B',fixed&&tidal?'tidal':'base',
    m.southCardinal?'south':'side',bayDetail?'bay':'plain'].join('-');
}

// Switch only the geometry. Matrices, indices into the light list, tide,
// software-renderer silhouettes and picking metadata belong to the scene.
function applyNavForms(scene,kit,area){
  const replacement=new Map();
  for(const o of scene.children){
    const id=o.userData.navForm;
    if(!id||o.userData.tokyoLoaded||o.userData.navArea!==area||!kit.meshes[id])continue;
    const old=o.geometry;
    if(!replacement.has(old)){
      const mesh=kit.meshes[id].clone();
      mesh.userData={...old.userData};
      replacement.set(old,mesh);old.dispose();
    }
    o.geometry=replacement.get(old);
    o.boundingSphere=null;o.boundingBox=null;
  }
}
// Install physical aids once and return the label height above Kannonzaki.
export function addMarks(scene,land,inventory=bayMarks,tidal=false,root=scene,area='navigation',shore=null){
  if(scene.isScene)scene.userData.useNavForms=load=>{
    if(typeof load==='function')scene.userData.loadNavForms=load;
  };
  const options=root.userData,forms=options[area+'Kit'];
  const baseY={'観音埼灯台':31.64,'剱埼灯台':26.45,'第二海堡灯台':9.25,'海獺島灯台':0};
  const buckets=new Map(), lamps=[], down=new T.Vector3(0,-1,0);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  let lightY;
  for(const m of inventory){
    if(m.type==='virtual')continue;
    const {x,z}=Number.isFinite(m.x)&&Number.isFinite(m.z)?m:project(m.lon,m.lat);
    if(m.fixture){
      lamps.push({item:m,x,y:m.focusHeight,z,radius:1.1,light:m.light,fixed:true});
      continue;
    }
    const coastal=isTower(m);
    // Cull distant buoy groups on long port approaches without culling their lights.
    const cell=(m.type==='buoy'&&m.focusHeight)||m.bayAid?':'+Math.floor(x/2100)+':'+Math.floor(z/2100):'';
    const profile=m.name==='神島灯台'?'kamishimaHeadland':m.ondoTower?'ondoHeadland':m.source==='NGA Pub. 112 · M 6427.80'?'timberWest':
      coastal?(m.tower?'tower-'+Object.values(towerPaint(m)).join('-'):m.name):m.southCardinal?'southCardinal':m.type+'-'+m.color;
    const key=coastal?profile+':'+Math.floor(x/3000)+':'+Math.floor(z/3000):profile+cell+(m.tokyoProfile?':tokyo':'');
    let y=0;
    if(coastal&&m.bayAid){
      // These records carry heights above mean sea level, including
      // the rear lights above a slope. Avoid raycasting the entire bay.
      y=Math.max(0,m.focusHeight-(m.towerHeight??m.focusHeight));
    }else if(coastal){
      const ray=new T.Raycaster(new T.Vector3(x,1000,z),down);
      y=land?ray.intersectObject(land,false)[0]?.point.y??0:m.baseHeight??baseY[m.name]??towerDimensions(m).y;
      if(m.name==='観音埼灯台')lightY=y+19.46;
    }
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push({m,x,y,z});
  }
  const profiles=new Map(),bases=[],footings=new Map();
  for(const [key,rows] of buckets){
    const {m}=rows[0];
    const bayDetail=inventory===bayMarks&&!m.bayAid;
    const profile=key.split(':')[0]+(bayDetail?'-uraga':'');
    const id=artId(m,profile,bayDetail,tidal);
    if(!profiles.has(profile)){
      const source=forms?.meshes[id];
      if(source?.userData.lamp){
        const copy=source.clone();
        copy.userData={...source.userData};
        profiles.set(profile,copy);
      }else profiles.set(profile,profile==='timberWest'?timberTower(shape()):
        isTower(m)?tower(m.name,m,bayDetail):channelMark(m.color,m.type!=='buoy',m.regionA,tidal,m.southCardinal,bayDetail));
    }
    const geometry=profiles.get(profile);
    // A distant buoy can occupy less than a pixel. The software renderer
    // uses this silhouette and keeps the same, independent signal lamp.
    if(m.focusHeight&&!m.ondoTower&&profile!=='kamishimaHeadland'&&!geometry.userData.silhouette){
      const {tier,finish}=shape(),y=geometry.userData.lamp.height;
      const paint=m.color==='green'?green:m.color==='red'?red:white;
      tier(paint,tidal&&m.type==='beacon'&&!isTower(m)?-20:-1,y,isTower(m)?2.7:1.9,.8,5);
      geometry.userData.silhouette=finish();
    }
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    mesh.name=key;
    mesh.userData.navForm=id;mesh.userData.navArea=area;
    if(m.tokyoProfile)mesh.userData.tokyoProfile=m.tokyoProfile;
    mesh.userData.aidTargets=[];
    rows.forEach(({x,y,z,m},i)=>{
      const lamp=geometry.userData.lamp;
      // These towers have separate catalogue elevations for the top and
      // lantern. The GLB lamp centre is below the tip of the structure.
      const yokosuka=m.bayAid&&(plinthEnds[m.number]||m.number===2026||m.number===2027);
      const sy=yokosuka?m.towerHeight/14.81:m.bayAid?(m.focusHeight-y)/lamp.height:isTower(m)?towerDimensions(m,lamp.height).scale:
        m.focusHeight&&lamp?m.focusHeight/lamp.height:1;
      if(yokosuka)y=m.focusHeight-sy*lamp.height;
      if(m.number===2030&&m.listedHeight){
        y=m.listedHeight-sy*lamp.height;
        lightY=m.listedHeight;
      }
      const sx=yokosuka?(m.type==='leading'?.34:m.number===2082?.48:.83):1;
      mesh.setMatrixAt(i,new T.Matrix4().makeScale(sx,sy,sx).setPosition(x,y,z));
      if(yokosuka&&m.type!=='leading'){
        // Seaward ends of the estimated plinths touch the nearest mapped
        // pier edges. Source positions and the collision coast stay fixed.
        const [dx,dz]=plinthEnds[m.number];
        const w=m.number===2082?3.1:5.1;
        const pose=(cx,top,cz,width,depth,yaw=0,bottom=-2)=>{
          const mat=new T.Matrix4().makeRotationY(yaw);
          bases.push(mat.scale(new T.Vector3(width,top-bottom,depth)).setPosition(cx,(top+bottom)/2,cz));
        };
        pose(x,y,z,w,w);
        pose(x+dx/2,2.1,z+dz/2,Math.hypot(dx,dz)+1.2,w*.8,-Math.atan2(dz,dx));
      }
      // Align with the actual instance after its float32 conversion. The
      // light, its sector and topmark are never replaced by this accessory.
      const {gallery}=geometry.userData;
      if(sy>0&&Number.isFinite(sy)){
        const a=Math.fround(x),b=Math.fround(z);
        if(gallery){
          fittingAt(mesh,'GalleryStruts',a,y+gallery.y*sy,b,0,gallery.scale*sx,sy,gallery.scale*sx);
          if(m.tower)fittingAt(mesh,'LanternCrown',a,y+gallery.y*sy,b,0,sx,sy,sx);
        }
        else if(!isTower(m)&&lamp)
          fittingAt(mesh,m.type==='buoy'?'BuoyBraces':'BeaconBraces',a,y+(lamp.height-.96)*sy,b,0,1,sy,1);
      }
      // A tower on a documented mole may lie outside the generalised
      // shoreline. Model only the immediate footing, not a speculative wall.
      if(shore&&m.type==='lighthouse'&&m.tower&&/\b(breakwater|jetty|pier|mole|quay|dike|revetment)\b|防波堤/i.test(m.name)){
        if(!geometry.boundingBox)geometry.computeBoundingBox();
        const bottom=y+geometry.boundingBox.min.y*sy;
        if(bottom>0&&bottom<=7&&!shore.inland(x,z)){
          const cell=Math.floor(x/8192)+':'+Math.floor(z/8192);
          if(!footings.has(cell))footings.set(cell,[]);
          footings.get(cell).push({m,x,z,top:bottom+.22});
        }
      }
      const focal=m.focusHeight??(y+lamp.height*sy);
      const towerTop=profile==='timberWest'?0.23:3;
      mesh.userData.aidTargets.push({item:m,x,z,base:y,top:focal+sy*(isTower(m)?towerTop:2.3),radius:isTower(m)?2.4:1.6});
      if(lamp&&m.light)lamps.push({item:m,x,y:focal,z,radius:lamp.radius*sx,light:m.light,fixed:m.type!=='buoy'});
    });
    if(m.type!=='buoy')(scene.userData.fixedMarks??=[]).push(mesh);
    if(isTower(m)||m.bayAid){
      const {x,z}=rows[0];
      const reach=5000+Math.max(...rows.map(p=>Math.hypot(p.x-x,p.z-z)));
      (scene.userData.aidModels??=[]).push({x,z,mesh,reach});
    }
    scene.add(mesh);
  }
  if(bases.length){
    const support=new T.InstancedMesh(portForm(T,'PierCap'),new T.MeshLambertMaterial({color:0x88867e}),bases.length);
    support.name='横須賀港・灯塔基礎';
    bases.forEach((a,i)=>support.setMatrixAt(i,a));
    (scene.userData.fixedMarks??=[]).push(support);
    scene.add(support);
  }
  if(footings.size){
    // Estimated caisson, chamfered cap and splash zone. Use the same tide
    // offset and culling as the towers. Never add these to coast or targets.
    const {tier,finish}=shape();
    tier(0x494f4b,-1,0,1.12,1,8,0,0,false);
    tier(0x676862,0,.22,1,.96,8,0,0,false);
    tier(i=>i%2?0x938f86:0x898980,.22,.89,.96,.93,8,0,0,false);
    tier(0x77746e,.89,.93,.93,1,8,0,0,false);
    tier(0xaaa79e,.93,1,1,.98,8);
    const geo=finish();
    for(const parts of footings.values()){
      const support=new T.InstancedMesh(geo,material,parts.length);
      const {x,z}=parts[0];
      support.userData.footings=parts;
      let extent=0;
      for(const [i,p] of parts.entries()){
        extent=Math.max(extent,Math.hypot(p.x-x,p.z-z));
        support.setMatrixAt(i,new T.Matrix4().makeScale(3.9,p.top,3.9).setPosition(p.x,0,p.z));
      }
      (scene.userData.fixedMarks??=[]).push(support);
      (scene.userData.aidModels??=[]).push({x,z,reach:5000+extent,mesh:support});
      scene.add(support);
    }
  }
  installSignals(scene,lamps);
  if(inventory===bayMarks&&area==='navigation')scene.userData.tokyoAids=tokyoAids(T,scene);
  if(!forms){
    const update=scene.userData.updateLights;
    scene.userData.updateLights=(...args)=>{
      if(options.loadNavForms&&land?.visible!==false){
        scene.userData.updateLights=update;
        options.loadNavForms(area).then(kit=>{
          if(!kit||root!==scene&&!scene.parent)return;
          options[area+'Kit']=kit;
          if(!options.navForms){
            options.navForms=kit;
            options.bindDayShapes?.(kit);
          }
          applyNavForms(scene,kit,area);
        });
      }
      update(...args);
    };
  }
  return lightY;
}
