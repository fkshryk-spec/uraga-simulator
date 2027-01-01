import {guardHulls} from './patrol-register.js';
import {periodKeys} from './carrier-register.js';
import ships from '../data/ships.json' with {type:'json'};
import {METRES_PER_NM} from './units.js';
import * as T from 'three';
import {seaConditions} from './weather.js';
import {vesselLighting} from './vessel-signals.js';
import {makeDayShapes} from './day-shapes.js';
import {coasterLayouts} from './coaster499.js';
export {vesselLighting};

// Basic underway sectors and nominal ranges. 海上衝突予防法第20〜23条、第30条
// https://laws.e-gov.go.jp/law/352AC0000000062
// https://www.navcen.uscg.gov/navigation-rules-amalgamated
// Mounting points are estimates fitted to the visual hulls in boats.js.
// They are NOT the certified lantern coordinates of a particular vessel.
// Reference length, beam, [local z as fraction of LOA, height at template
// scale] for forward mast, after mast, sidelights, then stern light height.
const profile={
  ...Object.fromEntries(periodKeys.map(id=>{
    const {length,beam,bridgeView:[forward,eye],mastHeight}=ships[id];
    return [id,[length,beam,[-.27,mastHeight*.65],[.26,mastHeight*.87],[-forward/length,eye-.6],eye*.66]];
  })),
  ...Object.fromEntries(Object.entries(coasterLayouts).map(([key,{length,beam,fore,eye,bridge,deck}])=>
    [key,[length,beam,[-.423,fore],[(bridge+4)/length,eye+7.4],[(bridge+2)/length,eye-.8],deck+1.17]])),
  carrier337:[337.1088,78.0288,[-.25,22],[.26,30],[-.12,20.4],18.5],
  lha257:[257.2512,35.9664,[-.24,22],[.23,30],[-.14,20.4],18.5],
  transport80:[80,17,[-.35,18.7],[.25,24],[.129,16.4],5.9],
  transport120:[120,23,[-.45,23.8],[.225,28.1],[.142,17.5],6.6],
  opv90:[90.5,13.5,[-.225,18.5],[-.108,35],[-.185,15.1],5.2],
  escort197:[197,33,[-.15,31],[.12,43],[-.13,17],15.1],
  escort248:[248,38,[-.15,31],[.12,43],[-.13,17],15.1],
  escort150:[150,16.4,[-.22,18],[-.09,35],[-.18,13],5],
  escort161:[161,21,[-.21,22],[-.09,45],[-.18,16],6.3],
  escort133:[133,16.3,[-.20,19],[-.09,33],[-.16,14],5.1],
  escort:[151,17.4,[-.19,21.3],[-.097,44.2],[-.16,16.5],5.9],
  escort190:[190,25,[-.20,25.2],[-.10,49],[-.17,17.5],8.2],
  container364:[364,51,[-.452,38.1],[-.15,61],[-.15,45.8],23],
  container400:[400,61.3,[-.451,43],[-.15,68.4],[-.15,52],27],
  cargo:[200,32,[-.455,26],[.30,45.1],[.26,30],15.8],
  bulk190:[189.99,32.26,[-.442,18.5],[.332,35],[.327,13.8],5.6],
  cape290:[292,45,[-.44,24],[.35,46],[.34,30],7.4],
  roro:[180.3,27,[-76/180.3,19.5],[56/180.3,30],[-50/180.3,14.6],8.5],
  cable:[133.5,19.6,[-56/133.5,16],[49/133.5,25],[-34/133.5,12],5.6],
  vehicleCarrier:[180,30,[-.339,34],[.3,39],[-.35,25.5],10],
  pctc:[199.9,38,[-57/199.9,41],[72/199.9,48],[-59/199.9,33.4],29.8],
  generalCargo:[180,29,[-.445,19],[.31,38.1],[.305,26.5],10.3],
  jpCoaster:[105,17,[-.41,14.9],[.32,27],[.26,11],6.1],
  tug:[30,11,[-.10,14.6],null,[-.18,8.5],3.4],
  lng:[289.5,49,[-.438,35],[.328,54],[.304,41.4],15.9],
  tanker:[180,29,[-.446,17.5],[.309,36.4],[.275,25.6],8.2],
  pleasure:[10,3.1,[.1,3.16],null,[-.18,1.9],1.33],
  oceanYacht:[15,4,[-1/15,7.3],null,[-.18,2.45],1.75],
  ferry73:[73.32,13.8,[-24/73.32,16.85],[17.5/73.32,21.15],[-24/73.32,13.5],6.3],
  ferry:[79,18,[-.37,16.5],[-.262,25.2],[-.32,14.2],7.3],
  icebreaker:[138,28,[-.44,25],[-6/138,39],[-13.9/138,18.5],9.5],
  ...Object.fromEntries(guardHulls.map(p=>[p.appearance,[p.length,p.beam,...p.lightFit]])),
  patrol428:[42.8,7,[-4.49/42.8,15.87],null,[-7.46/42.8,6.28],2.1],
  // Estimated school-ship mounts. Sidelight triples include the lateral
  // distance to the painted housing, in metres. The motor models use the
  // forward pole and aft signal staff. Barks use the forestay and jigger.
  cadetGinga:[116.4,18,[-53.8/116.4,17.86],[25.97/116.4,27.17],[-19.25/116.4,13.27,8.71],7.76],
  cadetSeiun:[116,17.9,[-53.8/116,17.96],[26.89/116,26.55],[-18.38/116,13.27,8.71],7.86],
  cadetNippon:[110.09,13.8,[-.25,21],[38.5/110.09,30],[22.13/110.09,7.44,5.35],5.55],
  cadetKaiwo:[110.09,13.8,[-.25,21],[38.5/110.09,30],[22.13/110.09,7.44,5.7],5.55],
  bunker95:[95.6,15.8,[-33.4/95.6,15.22],[28.4/95.6,25.8],[27/95.6,11.4],4.8],
  izu118:[118,17,[-43.41/118,23.67],[27.61/118,31],[-21/118,15,8.26],8.42],
  cargoFerry121:[121,16.5,[-51/121,15.4],[29/121,26],[-32/121,16.4],9.4],
  ferry145:[145,24,[-61/145,17],[31/145,29],[-31/145,12.5],9.7],
  ferry144:[144,23,[-.43,16],[.19,31],[-.314,20],9],
  cruise230:[230,29.8,[-.43,19],[.16,47],[-.34,31],12],
  ferry199:[199,27,[-.43,18],[.19,38],[-.314,24.8],10],
  ferry224:[224.5,26,[-.43,20],[.19,39],[-.314,25.2],11],
  passenger:[90,18,[-.33,16.1],[-.248,25],[-.30,14.3],8.2],
  liner1912:[269.1,28.2,[-.35,41.4],[.33,49.6],[-.29,20.1],13.3],
  // Modern traffic simulation only. The museum exhibit is never lit as a ship.
  usCruiser:[172.82,16.76,[-.23,24],[.27,32],[-.19,13],6.2],
  // The rendered deck spans x = -42.4 ... +34.4 m about the hull axis.
  usCarrier:[332.85,76.8,[-.25,22],[.26,30],[-.12,18.5],18.5,-4],
  historic263:[263,38.9,[-.088,41.75],[.114,43.4],[-.092,16.8],7.4],
  historic132:[131.7,23.2,[-.26,21.6],[.194,29.1],[-.17,13.16],7.48],
  kurofune:[78.3,20.4,[-.28,17.3],[.378,23.9],[-.09,6.03],7.35],
  destroyer129:[129.5,11.2,[-.26,13.84],[.234,18.7],[-.18,9.85],4.41],
  destroyer118a:[129.5,11.2,[-.26,13.84],[.234,18.7],[-.18,9.85],4.41],
  destroyer118b:[129.5,11.2,[-.26,13.84],[.234,18.7],[-.18,9.85],4.41],
  jetfoil:[27.4,8.5,[-.106,9.5],null,[-.14,4.6],3.1],
  jetfoil30:[30.3,8.5,[-3.07/30.3,9.5],null,[-6.43/30.3,4.46],3.1],
  patrol:[105,14.6,[-.18,15.6],[-.028,26],[-.165,11.7],4.8],
  patrolSmall:[30,6.5,[.036,10.5],null,[-.11,3.3],2.35],
  utility:[24,6,[-.058,9.96],null,[-.18,3.35],2.3],
  fishing:[24,6,[-.058,9.96],null,[-.18,3.35],2.3]
};
const white=[1,.92,.74],green=[.002,1,.065],red=[1,.006,.002],yellow=[1,.55,.002];
const rad=Math.PI/180;

// Bearing from the ship to the observer relative to the ship's bow.
// Positive bearings lie on the starboard side. The nominal sector is 112.5°.
// 施行規則第5条第4項 https://laws.e-gov.go.jp/law/352M50000800019
// The 1–3° cut-off is represented by a game-specific smooth fade, not
// measured intensities. Use the hull centre, not each light's position.
export function navigationAspect(relative){
  const angle=Math.atan2(Math.sin(relative),Math.cos(relative));
  const bearing=Math.abs(angle)/rad;
  // Preserve the cut-offs across the 0/360 seam and floating-point camera offsets.
  const forward=bearing<=112.5+1e-9;
  const far=bearing<=1+1e-9?1:bearing>=3-1e-9?0:1-T.MathUtils.smoothstep(bearing,1,3);
  const redLevel=forward?(angle<=0?1:far):0;
  const greenLevel=forward?(angle>=0?1:far):0;
  return {
    mast:forward,stern:!forward,
    red:redLevel>0,green:greenLevel>0,redLevel,greenLevel
  };
}

// Shared templates use a single Phong material. Give anchored ships an
// alternate material so its deck-lighting term never leaks to a sister ship.
// The warm pools are attached to actual faces. They are not navigation lamps.
function deckMaterial(base,level){
  const mat=base.clone();
  mat.name='Anchor deck work lights';
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-anchor';
  mat.onBeforeCompile=shader=>{
    if(base.userData.matteEnamel)base.onBeforeCompile(shader);
    shader.uniforms.deckLevel=level;
    shader.vertexShader='varying vec4 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n deckPoint=vec4(position,normal.y);');
    shader.fragmentShader='uniform float deckLevel; varying vec4 deckPoint;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float top=smoothstep(.18,.85,abs(deckPoint.w));
      float z=deckPoint.z+.29*deckPoint.x;
      float pools=.5+.5*cos(z*.242);
      float uplight=(.055+.34*top)*(.30+.70*pools*pools);
      float lit=smoothstep(4.5,11.,deckPoint.y)*deckLevel;
      totalEmissiveRadiance+=vec3(1.,.71,.39)*(.24+.76*diffuseColor.rgb)*uplight*lit;
    `);
  };
  return mat;
}

// Sunrise/sunset use a solar-centre altitude near -0.83 degrees. The shared
// daylight value maps -6..6 degrees to 0..1. The daytime visibility gate is
// a simulation setting, not a statutory definition of restricted visibility.
export function lightStrength(day,weather){
  const fog=[45,48].includes(weather?.code)||
    seaConditions(weather).visibility<=2000;
  return fog?1:1-T.MathUtils.smoothstep(day,.39,.5);
}

// Batch all ships in a single transparent pass. Depth testing keeps points
// hidden behind land and superstructures. The existing mirror pass also
// captures the lamps and displaces their reflections with the wave normals.
export function navigationLights(scene){
  const dayShapes=makeDayShapes(scene);
  let capacity=0,positions,colors,levels,depths;
  const deckLevel={value:0},deckVariants=new WeakMap(),illuminated=new Map();
  const geometry=new T.BufferGeometry();
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{pixelRatio:{value:1}},
    vertexShader:`
      attribute vec3 lampColor;
      attribute float lampStrength;
      attribute float lampDepth;
      uniform float pixelRatio;
      varying vec3 signalColor;
      varying float strength;
      void main(){
        vec3 p=position-cameraPosition;
        vec3 eye=mat3(viewMatrix)*p;
        // Move only the depth sample along the same ray: no change to the
        // projected mounting point, angular size or range attenuation.
        gl_Position=projectionMatrix*vec4(eye*lampDepth,1.);
        // Reserve a tiny coloured core even on a low-resolution canvas.
        // The halo never changes which lights the observer can see.
        gl_PointSize=max(9.,clamp(8.+4800./max(10.,length(p)),9.,24.)*pixelRatio);
        signalColor=lampColor;
        strength=lampStrength;
      }`,
    fragmentShader:`
      varying vec3 signalColor;
      varying float strength;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        if(r>=1.)discard;
        float core=1.-smoothstep(.155,.275,r);
        float halo=.34*exp(-7.5*r*r);
        gl_FragColor=vec4(signalColor,min(1.,core+halo)*strength);
        #include <colorspace_fragment>
      }`
  });
  const lights=new T.Points(geometry,material),point=new T.Vector3();
  lights.name='Vessel navigation lights';
  lights.frustumCulled=false;lights.visible=false;
  scene.add(lights);
  const attribute=n=>new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
  // Deck illumination is a temporary paint variant. Undo it before a
  // geometry/finish swap, otherwise it can undo the new tier's material.
  const restorePaint=()=>{
    for(const [mesh,base] of illuminated)mesh.material=base;
    illuminated.clear();
  };
  const update=(sim,camera,groups,ownId,day,overview,pixelRatio)=>{
    const dim=lightStrength(day,sim.feed?.weather);
    deckLevel.value=1-T.MathUtils.smoothstep(day,.35,.51);
    restorePaint();
    lights.visible=false;
    dayShapes.begin();
    if(overview)return;
    const showShapes=day>=.397;
    const references=sim.feed?.references??[];
    if(capacity<8*(sim.traffic.length+references.length+1)){
      if(capacity)geometry.dispose();
      capacity=8*Math.max(64,sim.traffic.length+references.length+1);
      geometry.setAttribute('position',positions=attribute(3));
      geometry.setAttribute('lampColor',colors=attribute(3));
      geometry.setAttribute('lampStrength',levels=attribute(1));
      geometry.setAttribute('lampDepth',depths=attribute(1));
    }
    let i=0;
    function vessel(b,id){
      const {length:l,beam}=b.spec;
      const dx=camera.position.x-b.x,dz=camera.position.z-b.z;
      const range=Math.hypot(dx,dz);
      if(range<.1||range>11112)return;
      const w=sim.mooring?.work;
      const secured=b===sim.own&&!!sim.mooring&&(!w||w.release==null&&(w.brake||sim.time-w.start>=32));
      const plan=vesselLighting(b,secured);
      if(!plan.visible)return;
      const distance=range/METRES_PER_NM;
      const s=dim*Math.exp(-.32*((scene.fog?.density??0)*range)**2);
      if(s<.025&&!(showShapes&&plan.shapes&&range<3200))return;
      const model=b.spec.appearance??b.spec.model;
      const [L,B,fore,aft,side,stern,offset=0]=profile[model]??profile[b.spec.model]??
        (b.spec.model==='container'?profile.cargo:profile.utility);
      const sy=Math.sqrt(beam/B*l/L);
      const hull=groups.get(id);
      const body=hull?.visible?hull:null;
      const mesh=body?.children[0],paint=mesh?.material;
      if(plan.deck&&deckLevel.value>0&&paint?.isMeshPhongMaterial&&(!b.spec.cadet||body.userData.fleetReady)){
        if(!deckVariants.has(paint))deckVariants.set(paint,deckMaterial(paint,deckLevel));
        // Keep the paint on the standby hull unchanged. It is the source
        // material when the rig loads, even if already at anchor.
        const illuminate=o=>{
          if(!o.isMesh||o.material!==paint)return;
          illuminated.set(o,paint);
          o.material=deckVariants.get(paint);
        };
        if(b.spec.cadet)body.traverseVisible(illuminate);
        else illuminate(mesh);
      }
      const aspect=navigationAspect(Math.atan2(dx,-dz)-b.heading);
      const across=Math.cos(b.heading),along=Math.sin(b.heading);
      const mid=offset*beam/B,ahead=dx*along-dz*across,transverse=dx*across+dz*along-mid;
      // A point at the mast axis is inside the pole; containers can also
      // hide both sidelights dead ahead. For the glow alone, sample depth at
      // the near face of this ship's envelope. Ray/box entry is the latest
      // crossing of its three slabs. Other ships and land still occlude it.
      // Cameras on board retain the normal depth test.
      const beamLimit=.51*beam,bowLimit=.505*l;
      const outside=Math.abs(transverse)>beamLimit||Math.abs(ahead)>bowLimit;
      function entry(eye,offset,half){
        return eye>half?(eye-half)/(eye-offset):eye< -half?(eye+half)/(eye-offset):0;
      }
      function lamp(x,y,z,tint,nm,brightness=1){
        if(distance>nm||!Number.isFinite(y))return;
        point.set(x,y+(mesh?.position.y??0),z*l);
        if(body)point.applyQuaternion(body.quaternion).add(body.position);
        else point.set(b.x+x*across-z*l*along,point.y,b.z+x*along+z*l*across);
        positions.setXYZ(i,point.x,point.y,point.z);
        colors.setXYZ(i,...tint);
        const above=camera.position.y;
        const depth=outside?Math.max(entry(transverse,x-mid,beamLimit),entry(ahead,-z*l,bowLimit),
          entry(above,point.y,Math.max(roof,point.y+.5))):1;
        depths.setX(i,Math.min(1,depth));
        levels.setX(i++,s*brightness*(1-.24*distance/nm));
      }
      const all=plan.allRange,gap=l<20?1.1:2.1;
      const foreY=fore[1]*sy,sternY=stern*sy;
      // A trawler's masthead must stand clear of the top green all-round light.
      const aftY=Math.max((aft?.[1]??0)*sy,foreY+4.6+gap*Math.max(0,plan.foreCount-1),
        plan.special==='GW'?foreY+gap*3:0);
      // x is transverse and local -z is towards the bow. Where the template
      // masts are too close, keep the regulatory perspective cues on the
      // simulated lamps instead of assuming a vessel-specific exemption.
      const separation=Math.min(.5,100/l);
      const foreZ=plan.aftMast?Math.max(-.46,Math.min(fore[0],-.25,(aft?.[0]??.25)-separation)):
        Math.min(-.01,fore[0]);
      const aftZ=Math.max(aft?.[0]??.24,foreZ+separation);
      const sideZ=l>=20?Math.max(foreZ,side[0]):side[0];
      const forward=plan.anchor||!aft||(b.navStatus??b.spec.navStatus)===7||plan.shapes==='V';
      const signalZ=forward?foreZ:aft[0];
      const signalY=forward?foreY:aftY;
      const roof=Math.max(foreY+gap*(plan.foreCount-1),aft?aftY:foreY,signalY+gap*plan.special.length)+1;
      const heave=mesh?.position.y??0;
      if(showShapes&&plan.shapes&&range<3200&&body){
        dayShapes.stack(plan.shapes,body,signalZ*l,signalY+heave,range,l);
      }
      if(s<.025)return;
      if(body&&range<3200){
        if(plan.special)dayShapes.staff(body,signalZ*l,signalY+heave,plan.special.length*gap);
        if(plan.foreCount>1)dayShapes.staff(body,foreZ*l,foreY+heave,(plan.foreCount-1)*gap);
        if(plan.towingLight)dayShapes.staff(body,.502*l,sternY+heave,gap);
      }
      if(plan.anchor){
        if(l<50)lamp(0,foreY,foreZ,white,all);
        else{
          const rear=sternY+1.8;
          lamp(0,Math.max(foreY,rear+4.6),-.43,white,all);
          lamp(0,rear,.498,white,all);
        }
      }
      if(plan.special){
        // Retain separation between the all-round stack and white masthead.
        const z=signalZ;
        const base=signalY;
        for(let j=0;j<plan.special.length;j++){
          const color=plan.special[j];
          lamp(0,base+(plan.special.length-j)*gap,z,color==='W'?white:color==='G'?green:red,all);
        }
      }
      if(aspect.mast){
        for(let j=0;j<plan.foreCount;j++)lamp(0,foreY+j*gap,foreZ,white,plan.mastRange);
        if(plan.aftMast)lamp(0,aftY,aftZ,white,plan.mastRange);
      }
      if(!plan.running)return;
      const sideY=Math.min(side[1]*sy,.75*foreY);
      const edge=side[2]===undefined ? .505*beam : side[2]*beam/B;
      if(aspect.red)lamp(mid-edge,sideY,sideZ,red,plan.sideRange,aspect.redLevel);
      if(aspect.green)lamp(mid+edge,sideY,sideZ,green,plan.sideRange,aspect.greenLevel);
      if(aspect.stern){
        lamp(0,sternY,.502,white,all);
        if(plan.towingLight)lamp(0,sternY+gap,.502,yellow,all);
      }
    }
    if(!sim.atPark)vessel(sim.own,ownId);
    for(const t of sim.traffic)if(t.active)vessel(t,t.id);
    for(const t of references)if(t.active)vessel(t,t.id);
    dayShapes.end();
    if(!i)return;
    material.uniforms.pixelRatio.value=pixelRatio;
    positions.needsUpdate=colors.needsUpdate=levels.needsUpdate=depths.needsUpdate=true;
    geometry.setDrawRange(0,i);
    lights.visible=true;
  };
  return Object.assign(update,{restorePaint});
}
