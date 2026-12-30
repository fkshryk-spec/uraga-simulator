import {portForm,portRound} from './pier-parts.js';
// Only the Havana route loads this module. The scene is visual, not a chart.
import {shorePaths,harbourTerrain} from './havana-terrain.js';
import {havanaCity,crownGeometry} from './havana-city.js';
import {havanaMorro} from './havana-morro.js';
import {havanaShip} from './havana-ship.js';
import {havanaWater} from './havana-water.js';
import {havanaHarbour} from './havana-harbour.js';
import {havanaGuide} from './havana-guide.js';
import {clearMonuments} from './havana-neighbourhoods.js';

// Reuse the cached coastal occlusion pass on the pavement, facade and
// rock materials. Only the port's own meshes ever receive this hook.
function shadePort(root,first,uniforms){
  const materials=new Set(root.children.slice(first).map(o=>o.material));
  for(const m of materials){
    if(!m?.isMeshLambertMaterial||m.emissive?.getHex())continue;
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-havana';
    m.onBeforeCompile=function(s,...rest){
      prior.call(this,s,...rest);
      for(const k of ['uShoreDepth','uStrength','worldToSun'])s.uniforms[k]=uniforms[k];
      s.vertexShader='uniform mat4 worldToSun;varying vec3 hvLight;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 hvP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          hvP=instanceMatrix*hvP;
        #endif
        hvLight=(worldToSun*(modelMatrix*hvP)).xyz;
      `);
      s.fragmentShader='uniform float uStrength;uniform sampler2D uShoreDepth;varying vec3 hvLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float span=max(max(abs(hvLight.x),abs(hvLight.y)),abs(hvLight.z));
        if(uStrength>.001 && span<1.){
          vec3 q=hvLight*.5+.5;
          float shade=smoothstep(.00027,.00076,q.z-texture2D(uShoreDepth,q.xy).r);
          outgoingLight*=1.-vec3(.55,.48,.39)*shade*uStrength*(1.-smoothstep(.75,1.,span));
        }
        #include <opaque_fragment>
      `);
    };
  }
}

// Use the scene's noise field for dappled leaves, with an occluded lower
// canopy. All offsets are in metres relative to the light (not world space).
function canopy(T,env){
  const mat=new T.MeshLambertMaterial();
  mat.onBeforeCompile=s=>{
    s.uniforms.speckle=env.land.material.uniforms.tex;
    s.vertexShader='varying vec3 leaf;varying float leafLight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      leaf=(instanceMatrix*vec4(position,1.)).xyz;
      leafLight=smoothstep(-.46,.40,normal.y*.54);
      transformed*=1.+.09*sin(dot(leaf,vec3(.67,1.57,1.74)));
    `);
    s.fragmentShader='varying vec3 leaf;varying float leafLight;uniform sampler2D speckle;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 a=vec2(leaf.x+leaf.z*.426,leaf.y-.653*leaf.z);
      vec4 large=texture2D(speckle,a*.024);
      vec4 fine=texture2D(speckle,a*.141+large.xy*.015);
      float spots=clamp(.57*large.a+.22*large.r+.46*fine.a+.32*fine.g-.29,.0,1.);
      diffuseColor.rgb*=mix(vec3(.32,.39,.31),vec3(1.95,1.7,1.38),spots)
        *mix(vec3(.45,.51,.53),vec3(1.1,1.05,.98),leafLight);
    `);
  };
  return mat;
}
function headland({T,project,unproject,root,ground,inland,terrain,shore,chart,env},harbour){
  const {origin:o,range}=terrain,parts=[],blocks=[],crowns=[],marks=[],houses=[];
  const leaves=canopy(T,env);
  let seed=5133;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const model=new T.Object3D(),paint=new T.MeshLambertMaterial(),rgb=new T.Color();
  function add(rows,x,y,z,w,h,d,color,rot=0,tilt=0){
    model.position.set(x,y,z);model.scale.set(w,h,d);
    model.rotation.set(tilt,rot,tilt*.33);model.updateMatrix();
    rows.push([model.matrix.clone(),color]);
  }
  function mesh(rows,g,radius,kind){
    if(!rows.length){g.dispose();return;}
    const m=new T.InstancedMesh(g,rows===crowns?leaves:paint,rows.length);
    m.name=kind+'（景観用・推定）';
    rows.forEach(([mt,c],i)=>{m.setMatrixAt(i,mt);m.setColorAt(i,rgb.set(c))});
    m.position.set(o.x,0,o.z);m.layers.enable(12);m.computeBoundingSphere();root.add(m);
    parts.push([m,radius]);
  }
  // Irregular scrub on the hillside above the eastern bank. Open out the
  // plateau behind the fort; leave the actual light and ramparts clear.
  const colors=[0x536b43,0x485d34,0x445732,0x697c42,0x406139,0x3e5538,0x738345];
  for(let i=0;i<1400;i++){
    const a=rand()*2310,b=rand()*(1050+.41*a)-590;
    const patch=Math.cos(.007*a-.018*b)+.55*Math.sin(.034*b+.006*a);
    if(patch<-.66&&rand()<.85)continue;
    for(let j=0;j<8;j++){
      const x=a+rand()*66-33,z=b+rand()*68-34;
      if(x<0||x>1300&&z>490||z>.64*x+141||x<192&&z>-122&&z<60||!inland(o.x+x,o.z+z))continue;
      if(x>400){
        const {lon,lat}=unproject({x:o.x+x,z:o.z+z});
        if(clearMonuments(lon,lat))continue;
      }
      const l=range(o.x+x,o.z+z);
      if(l<7)continue;
      const y=ground(o.x+x,o.z+z),r=(2.6+rand()*5.7)*Math.min(1,l/19);
      const c=colors[Math.floor(rand()*colors.length)];
      add(crowns,x,y+r*.39,z,r*1.15,r*(.68+.48*rand()),r*.93,c,rand()*6,rand()*.9);
      if(z>.63*x-128&&x<1280)for(let k=0;k<4;k++){
        const w=r*(.28+rand()*.35),a=k*1.57+rand();
        add(crowns,x+.88*r*Math.cos(a),y+r*(.3+rand()*.59),z+.82*r*Math.sin(a),w,w*.85,w,c,rand()*6,.2);
      }
    }
  }
  // A low broken band of weathered limestone, projected onto the OSM edge.
  for(const line of shore){
    let a=project(...line[0]);
    for(const ll of line.slice(1)){
      const b=project(...ll),u=b.x-a.x,v=b.z-a.z,len=Math.hypot(u,v);
      for(let s=0;s<len;s+=3+rand()*5){
        const x=a.x-o.x+u*s/len,z=a.z-o.z+v*s/len;
        if(x< -28||x>2060||x>1100&&z>480||z< -590||z>.63*x+108||x<130&&z>-102)continue;
        const c=[0x7b705d,0x8e8879,0x655e51,0xb29e7e,0x90856e][Math.floor(rand()*5)];
        add(blocks,x,.85,z,5+rand()*7,2.1+rand()*2.5,2+rand()*3,c,-Math.atan2(v,u),rand()*.4);
        add(blocks,x+rand()*7-3,.32,z+rand()*9-4,2+rand()*3,1.2,2,c,rand()*6,.22);
      }
      a=b;
    }
  }
  // Decorative lateral buoys relative to this simulated channel, never
  // inserted into the AIS list, pilot information or survey data.
  const [start,end]=chart.route.slice(-5,-3).map(ll=>project(...ll));
  const L=Math.hypot(end.x-start.x,end.z-start.z),ux=(end.x-start.x)/L,uz=(end.z-start.z)/L;
  for(const d of [1370,1850,2360,2720])for(const side of [-1,1]){
    const x=start.x+d*ux-uz*side*83,z=start.z+d*uz+ux*side*83;
    if(inland(x,z)||range(x,z)<20)continue;
    const c=side===1?0xcd3821:0x008350;
    const ring=(y,r,h,tint=c)=>add(marks,x-o.x,y,z-o.z,r,h,r,tint);
    ring(.42,1.46,1.33);ring(.13,1.51,.24,0x292f29);
    ring(1.93,.48,2.1);ring(2.83,.82,.18);ring(3.21,.25,.64,0xffead4);
    if(side===1)for(let j=0;j<6;j++)ring(3.7+j*.14,.59-j*.102,.16);
    else ring(3.96,.48,.69);
  }
  // Coarse public footprints along the east bank. Keep blocks anonymous.
  for(const [lon,lat,w,d,h,brg] of chart.buildings){
    const q=project(lon,lat),x=q.x-o.x,z=q.z-o.z;
    if(!east(x,z)||x<210||!inland(q.x,q.z)||harbour.occupied(q.x,q.z))continue;
    if(clearMonuments(lon,lat))continue;
    const a=(90-brg)*Math.PI/180,y=ground(q.x,q.z),e=Math.min(10,h);
    const c=[0xa48e68,0xc8ae87,0xc19973,0xad9368][Math.floor(rand()*4)];
    add(houses,x,y+e*.5-1,z,w,e+2,d,c,a);
    add(houses,x,y+e+.36,z,w+1,.72,d+1,0x896c56,a);
    for(let i=1;i<e;i+=3.7)add(houses,x,y+i,z,w+.27,.53,d+.32,0x786c57,a);
    for(let j=0;j<w/18;j++)add(houses,x+Math.cos(a)*(j*18-w*.4),y+e+1,z-Math.sin(a)*(j*18-w*.4),3,1.2,2.6,c,a);
  }
  const g=crownGeometry(T,5).scale(1.95,1.95,1.95);
  mesh(crowns,g,5900,'海岸林');
  mesh(houses,portForm(T,'LowRise'),6200,'東岸の建物');
  mesh(blocks,portForm(T,'Rock'),3500,'海食岩');
  mesh(marks,portRound(T,'Post',1,1,1),4300,'湾口の浮標');
  return {
    update(pos,low,plan,time){
      const d=Math.hypot(pos.x-o.x,pos.z-o.z);
      for(const [m,r] of parts){
        m.visible=!plan&&d<r*(low?.69:1);
        if(m.geometry.type==='CylinderGeometry')m.position.y=-root.position.y+.12*Math.sin(1.3*time);
      }
    },
    dispose(){for(const [m] of parts){m.removeFromParent();m.geometry.dispose();m.dispose()}paint.dispose();leaves.dispose()}
  };
}
const east=(x,z)=>x> -70&&x<1800&&z> -490&&z<.63*x+156;
export function havana(ctx){
  const {chart,project,scene,source}=ctx;
  const o=project(-82.357202,23.150228);
  let city,parts,harbour;
  return {
    replacesQuay(x,z){
      const {lon,lat}=ctx.unproject({x,z});
      return lon> -82.376&&lon< -82.32&&lat>23.108&&lat<23.156;
    },
    occupied(x,z){
      return !!city&&(city.occupied(x,z)||harbour.occupied(x,z)||east(x-o.x,z-o.z));
    },
    update(pos,low,plan,time){
      if(!parts){
        if(plan||Math.hypot(pos.x-o.x,pos.z-o.z)>11500)return;
        const shore=shorePaths(chart.polygons),terrain=harbourTerrain(project,shore);
        source.refine(terrain);
        const options={...ctx,terrain,shore,buildings:chart.buildings,polygons:chart.polygons,canopy};
        const first=ctx.root.children.length;
        city=havanaCity(options);
        harbour=havanaHarbour(options);
        parts=[city,harbour,havanaGuide(options),havanaMorro(options),headland(options,harbour),havanaWater(options),havanaShip(options)];
        shadePort(ctx.root,first,ctx.material.uniforms);
        scene.userData.coastalStats.version++;
      }
      for(const item of parts)item.update?.(pos,low,plan,time);
    },
    dispose(){
      for(const item of parts??[])item.dispose();
      if(parts&&scene.userData.coastalLand===source)source.refine(null);
    }
  };
}
