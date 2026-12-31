import {shadeCrown} from './tree-crowns.js';
import {martisSites} from './martis.js';
// Render coordinates of the waterfront. No alteration of the navigable
// shoreline, the depth grid or the berth/collision geometry.
const garden=[[-8626,-3859],[-8555,-3863],[-8555,-3865],[-8446,-3866],[-8432,-3877],
  [-8330,-3751],[-8273,-3729],[-8269,-3739],[-8262,-3736],[-8265,-3726],[-8172,-3693],
  [-8125,-3661],[-8116,-3651],[-8101,-3656],[-8075,-3605],[-8105,-3568],[-8180,-3621],
  [-8274,-3670],[-8345,-3717],[-8405,-3764],[-8477,-3810],[-8547,-3837],[-8626,-3834]];
export function inVerny(x,z){
  if(x< -8626||x> -8075||z< -3877||z> -3568)return false;
  let inside=false;
  for(let i=0,j=garden.length-1;i<garden.length;j=i++){
    const [u,v]=garden[i],[a,b]=garden[j];
    if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside;
  }
  return inside;
}
const yaw=-Math.atan2(265.4,252),cs=Math.cos(yaw),sn=Math.sin(yaw);
export function prepareVerny(terrain){
  // Lower just the coarse DEM vertices which can overlap the flat promenade.
  const p=terrain.positions;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],z=p[i+2];
    if(x< -9100||x> -6110||z< -5720||z> -3100||p[i+1]<=.07)continue;
    const q=x+6652.8,w=z+5360.8,a=q*cs-w*sn,b=q*sn+w*cs;
    // Blend back into the hills instead of leaving one abrupt DEM step.
    const apron=Math.max(-a,a-366,-b,b-173)-140;
    let park=Infinity;
    if(x< -7700&&z> -4280)garden.forEach(([u,v],j)=>{
      const [r,t]=garden[(j+1)%garden.length],dx=r-u,dz=t-v;
      const f=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
      park=Math.min(park,Math.max(Math.abs(x-u-f*dx),Math.abs(z-v-f*dz))-104);
    });
    const cap=.07+.15*Math.max(0,Math.min(apron,park));
    p[i+1]=Math.min(p[i+1],cap);
  }
}

export function roseSeason(ms){
  const month=new Date(ms+9*3600000).getUTCMonth()+1;
  return {RosesCore:month>=4&&month<=11,RosesSpring:month===5||month===6,
    RosesAutumn:month===10||month===11};
}

// Local x follows the existing shore. The pontoon and its deck fittings
// follow the sea, while the ramp pivots on its shore end. Drawing only.
const landing={x:-8064,z:-3694.6,y:0,yaw:Math.atan2(40.1,64.3),
  range:1040,center:[-8074,-3711]};
export function landingPose(offset,ms,wave){
  const heave=Math.min(.046,Math.max(0,wave||0)*.055)*Math.sin(ms*.00139);
  return {deck:offset+heave,ramp:Math.asin(Math.max(-1,Math.min(1,(offset+heave+.99-2.26)/12.4)))};
}
export function westWaterfront(T,scene){
  let closed=false;
  const entries=[
    {name:'Sarushima pier',x:-5210,z:-3910,y:0,yaw:0,pack:CIVIL_SARU_GLB,range:5400,center:[-5210,-3910]},
    {name:'Hashirimizu',x:-1490,z:-1520,y:0,yaw:0,pack:CIVIL_RUN_GLB,range:8400,center:[-1490,-1520]},
    ...martisSites.map((s,i)=>({...s,center:[s.x,s.z],yaw:0,pack:i?MARTIS_CIVIC_GLB:MARTIS_CAPE_GLB})),
    // LOD1 roads draped over the same dry triangles as the coastal renderer.
    // Screenshots, collision geometry and the chart use the same metre grid.
    {name:'Oppama',x:-10350,z:-8075,y:0,yaw:0,pack:OPPA_GLB,range:920,center:[-10545,-8155],half:[2405,1015]},
    {name:'Funakoshi',x:-10200,z:-6170,y:0,yaw:0,pack:FUNA_GLB,range:920,center:[-10650,-6245],half:[2300,895]},
    {name:'Yoshikura',x:-9250,z:-4550,y:0,yaw:0,pack:YOSHI_GLB,range:920,center:[-10775,-4560],half:[2175,790]},
    {name:'Verny',x:-8626,z:-3859,y:2.25,yaw:0,pack:VERNY_GLB,range:2300,center:[-8360,-3775]},
    {...landing,name:'Visitor landing',pontoon:true,pack:VISITOR_LANDING_GLB},
    {...landing,name:'Waterfront gallery',pack:LANDING_FACADE_GLB,facade:true},
    {name:'Service apron',x:-6652.8,z:-5360.8,y:2.25,yaw,pack:YARD_GLB,range:2550,center:[-6527,-5228]}
  ];
  function release(root){
    root.removeFromParent();
    root.traverse(node=>{
      if(!node.isMesh)return;
      node.geometry.dispose();node.material.dispose();
    });
  }
  async function load(layer){
    layer.pending=true;
    try{
      const asset=await scene.userData.decodeLandmark(layer.pack);
      if(closed){release(asset);return;}
      layer.seasons={};
      if(layer.pontoon){
        layer.deck=asset.getObjectByName('Float');
        layer.ramp=asset.getObjectByName('Gangway');
      }
      asset.traverse(o=>{
        if(!o.isMesh)return;
        o.material.dispose();
        o.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
        if(o.name==='IslandCanopy'){
          o.material.customProgramCacheKey=()=> 'islandVisit';
          o.material.onBeforeCompile=shader=>{
            shader.uniforms.visitWood={get value(){return !!scene.userData.woodRoot?.visible;}};
            shader.vertexShader='varying vec3 woodPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
              '#include <begin_vertex>\n woodPoint=(modelMatrix*vec4(position,1.)).xyz;');
            shader.fragmentShader='uniform bool visitWood;varying vec3 woodPoint;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
              '#include <clipping_planes_fragment>\n if(visitWood&&woodPoint.x> -9650.&&woodPoint.x< -8000.&&woodPoint.z> -6760.&&woodPoint.z< -5070.)discard;');
          };
        }
        if(o.name==='IslandCanopy'||o.name==='Trees')shadeCrown(o.material);
        o.receiveShadow=true;
        if(layer.pontoon||layer.facade){
          o.castShadow=true;
          o.layers.enable(12);
          // Recover the pale water-facing finishes in the shaded elevation.
          o.material.color.setScalar(layer.facade?1.36:1.15);
        }
        if(o.name.startsWith('Roses'))layer.seasons[o.name]=o;
        if(o.name==='Lanterns')layer.bulbs=o.material;
      });
      asset.rotation.y=layer.yaw;
      asset.userData.yard=true;
      asset.name=layer.name;
      asset.visible=false;
      layer.root=asset;
      scene.add(asset);
    }catch(err){
      layer.retry=Date.now()+60000;
      console.warn('Waterfront detail unavailable',layer.name,err);
    }finally{layer.pending=false;}
  }
  return {
    get landingVisible(){
      return entries.some(layer=>layer.pontoon&&layer.root?.visible);
    },
    update(boat,offset,ms,day,low=false,wave=0){
      let pending=false;
      for(const l of entries){
        const [u,w]=l.center;
        const range=boat?Math.hypot(Math.max(0,Math.abs(u-boat.x)-(l.half?.[0]??0)),
          Math.max(0,Math.abs(w-boat.z)-(l.half?.[1]??0))):Infinity;
        const near=range<(low&&l.half?385:l.range);
        if(l.half&&l.root&&range>l.range+850){
          release(l.root);l.root=null;l.bulbs=null;l.seasons={};
        }
        if(near&&!l.root&&!l.pending&&!(Date.now()<l.retry))load(l);
        if(l.pending)pending=true;
        if(!l.root)continue;
        l.root.visible=near;
        if(!near)continue;
        if(l.sample){
          const ground=scene.userData.uragaCity?.terrainAt();
          if(!ground){l.root.visible=false;continue;}
          l.y=Math.max(...l.sample.map(([dx,dz])=>ground(l.x+dx,l.z+dz)));
          l.sample=null;
        }
        l.root.position.set(l.x,l.y-offset,l.z);
        if(l.deck&&l.ramp){
          const pose=landingPose(offset,ms,wave);
          l.deck.position.y=pose.deck;
          l.ramp.rotation.x=pose.ramp;
        }
        if(l.bulbs)l.bulbs.emissive.set(0xffd7a1).multiplyScalar(1-day);
        const period=Math.floor((ms+9*3600000)/86400000);
        if(period!==l.period){
          const mask=roseSeason(ms);
          for(const [name,o] of Object.entries(l.seasons))o.visible=!!mask[name];
          l.period=period;
        }
      }
      return pending;
    },
    dispose(){closed=true;for(const l of entries)if(l.root)release(l.root);}
  };
}
