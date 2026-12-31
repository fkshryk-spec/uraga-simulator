import {sizedPlot,fit} from './harbor-plots.js';
import {uragaDock} from './uraga-dock.js';
import {atChiba,chibaFacade,chibaBuildings} from './chiba-finishes.js';

// Four generic, AI-generated material samples. Land cover and geography stay
// in their original layers. Mirror inside each quadrant with a gutter to keep
// normals and colour continuous where tiles meet. Fade out before mip bleed.
const sample=`
uniform sampler2D portSurfaces;
vec3 portTex(vec2 p,vec2 tile){
  vec2 q=abs(fract(.5*p)*2.-1.);
  return texture2D(portSurfaces,tile*.5+.019+.462*q).rgb;
}
`;
const paint=`
  if(d<1500.){
    float nearPort=1.-smoothstep(240.,1500.,d);
    vec2 q=wp.xz;
    float green=smoothstep(.018,.095,col.g-max(col.b,col.r*.96));
    float lightness=dot(col,vec3(.27,.61,.12));
    float street=1.-smoothstep(.26,.51,lightness);
    vec3 coat=mix(portTex(q/21.,vec2(0.)),portTex(q/14.,vec2(1.,0.)),street);
    coat*=.74+.17*max(sun,0.)+.1*n.y;
    vec3 turf=portTex(q/16.,vec2(0.,1.))*.84;
    vec3 mottling=portTex(mat2(.8,.6,-.6,.8)*q/85.,vec2(0.,1.));
    turf*=clamp(.65+.83*mottling,vec3(.8),vec3(1.18));
    vec3 surf=mix(coat,turf,green);
    float amount=mix(.35,.42,green);
    // Preserve natural cliffs. Only low, nearly vertical cut faces get salt stains.
    if(abs(n.y)<.14 && wp.y<3.6){
      float edge=abs(n.x)>abs(n.z)?wp.z:wp.x;
      surf=portTex(vec2(edge/12.,1.-wp.y/5.),vec2(1.))*(.45+.27*max(sun,0.)+.2*smoothstep(.16,1.,wp.y));
      amount=.62;
    }else amount*=smoothstep(.35,.91,n.y);
    col=mix(col,surf,nearPort*amount);
    vec2 apronST=(wp.xz-apronOrigin)*.00125+.5;
    vec2 apronMargin=min(apronST,1.-apronST);
    float focus=smoothstep(.0,.095,min(apronMargin.x,apronMargin.y))*smoothstep(.46,.94,n.y);
    if(focus>.001){
      vec3 lotMask=texture2D(apronMap,apronST).rgb;
      vec3 paved=mix(portTex(q/23.,vec2(0.)),portTex(q/17.,vec2(1.,0.)),.62);
      // Joint detail belongs to the concrete yard only, and fades to a
      // smooth average well before a joint drops below a pixel.
      vec2 jointST=q*vec2(.155,.21);
      vec2 aa=max(fwidth(jointST),.0001);
      vec2 seam=1.-smoothstep(vec2(0.),aa+.004,abs(fract(jointST+.5)-.5));
      vec2 weight=(1.-smoothstep(vec2(.012),vec2(.085),aa))*seam;
      paved*=1.-.14*max(weight.x,weight.y)*(1.-smoothstep(.0,.28,lotMask.b));
      col=mix(col,paved*(.77+.22*max(sun,0.)),focus*lotMask.r*.87);
      col=mix(col,vec3(.83,.76,.51),focus*lotMask.g*.56);
      col*=1.-vec3(.40,.36,.29)*lotMask.b*focus;
    }
  }
`;

async function bytes(data){return Uint8Array.from(atob(await data),c=>c.charCodeAt(0));}
export async function harborKit(T,{scene,readPack,decode}){
  const [model,pixels]=await Promise.all([decode(HARBOR_GLB,readPack),bytes(readPack(HARBOR_TEXTURE))]);
  const bitmap=await createImageBitmap(new Blob([pixels],{type:'image/webp'}));
  const atlas=new T.Texture(bitmap);
  atlas.flipY=false;atlas.anisotropy=4;atlas.needsUpdate=true;
  const models=new Map(),modified=new Map();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=s=>{
    s.uniforms.portSurfaces={value:atlas};
    s.vertexShader='varying vec3 lotCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlotCoord=position;');
    s.fragmentShader=sample+'varying vec3 lotCoord;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);
      vec3 wash=portTex(coord*vec2(.24,.023),vec2(1.));
      diffuseColor.rgb*=.92+.16*wash;`);
  };
  const chiba=chibaBuildings(scene,material);
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.applyMatrix4(o.matrixWorld);
    o.geometry.computeBoundingBox();
    const box=o.geometry.boundingBox;
    const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
    o.geometry.translate(-center.x,-box.min.y,-center.z);
    models.set(o.name,{geom:o.geometry,size});o.material.dispose();
  });
  for(const key of ['WarehouseGable','WarehouseFlat','WarehouseSaw','PortOffice','HabanaCasa','PortLoft','PortTower','SpanHall'])
    if(!models.has(key))throw Error('Missing model '+key);
  function batch(name,plots){
    const {geom,size}=models.get(name);
    const m=new T.InstancedMesh(geom,material,plots.length),obj=new T.Object3D(),tint=new T.Color();
    m.name='Port · '+name;m.layers.enable(12);
    m.userData.aprons=plots;
    m.receiveShadow=true;
    plots.forEach(({x,z,base,width,depth,height,angle,tint:rgb,seed=.5},i)=>{
      obj.position.set(x,base,z);
      obj.rotation.y=angle;
      obj.scale.set(width/size.x,height/size.y,depth/size.z);
      obj.updateMatrix();m.setMatrixAt(i,obj.matrix);
      if(rgb!=null)tint.set(rgb).lerp(new T.Color(1,1,1),.46);
      else tint.setRGB(.88+seed*.2,.94+seed*.08,1.06-seed*.21);
      m.setColorAt(i,tint);
    });
    m.computeBoundingSphere();return m;
  }
  function oldTown(plots,publish){
    const homes=batch('HabanaCasa',plots);
    // The Havana shadow pass patches the material in place, keep it local.
    homes.material=material.clone();
    homes.material.onBeforeCompile=material.onBeforeCompile;
    publish(homes,7200);
    return ()=>homes.material.dispose();
  }
  let apron,stamp='',origin=new T.Vector2();
  // Bake in the coordinate system of the terrain, including a contact strip
  // and a short loading bay on the long faces. No change to the shoreline.
  function paintApron(x,z){
    if(!apron)return;
    const cx=Math.round(x/60)*60,cz=Math.round(z/60)*60;
    const sites=[];
    scene.traverseVisible(o=>{
      if(!o.userData.aprons)return;
      o.updateWorldMatrix(true,false);
      const e=o.matrixWorld.elements;
      for(const p of o.userData.aprons){
        const u=e[12]+p.x,v=e[14]+p.z;
        if(Math.abs(u-cx)<525&&Math.abs(v-cz)<525)sites.push([p,u,v]);
      }
    });
    const tiles=scene.userData.coastalShadow?.userData.roadTiles;
    const tag=cx+'/'+cz+'/'+[...(tiles?.keys()??[])].join(',')+'/'+sites.map(([,a,b])=>a+','+b).join('/');
    if(stamp===tag)return;
    stamp=tag;origin.set(cx,cz);
    const ctx=apron.image.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='black';ctx.fillRect(0,0,1024,1024);
    ctx.translate(512,512);ctx.scale(1.28,1.28);
    for(const [{width:w,depth:d,angle,name},u,v] of sites){
      ctx.save();ctx.translate(u-cx,v-cz);ctx.rotate(-angle);
      const hall=name==='SpanHall'||(name?.startsWith('Warehouse')??(w>36&&d>17));
      const a=w/2,b=d/2,reach=hall?Math.min(18,10+d*.18):2.5;
      ctx.fillStyle=hall?'#e80000':'#960000';
      const skirt=hall?9:3;
      ctx.fillRect(-a-skirt,-b-reach,w+2*skirt,d+2*reach);
      if(hall){
        ctx.lineWidth=.78;ctx.strokeStyle='#e8cf00';
        for(const k of [-1,1]){
          ctx.beginPath();
          ctx.moveTo(-a-1,k*(b+3));ctx.lineTo(a+1,k*(b+3));
          for(let j=-a+2;j<a;j+=10){ctx.moveTo(j,k*(b+3));ctx.lineTo(j,k*(b+9));}
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    // Reuse the existing vector requests. No invented streets on a cache miss.
    for(const {b,roads} of tiles?.values()??[]){
      if(!roads||cx+400<b.x||cx-400>b.x+b.w||cz+400<b.z||cz-400>b.z+b.h)continue;
      ctx.save();ctx.translate(b.x-cx,b.z-cz);ctx.scale(b.w/512,b.h/512);
      ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip();
      for(const [key,metres] of [['street',5],['main',11]]){
        ctx.lineCap='round';ctx.lineJoin='round';
        ctx.lineWidth=(metres+2.4)*512/b.w;ctx.strokeStyle='#990000';ctx.stroke(roads[key]);
        ctx.lineWidth=metres*512/b.w;ctx.strokeStyle='#ff005a';ctx.stroke(roads[key]);
        if(key==='main'){
          ctx.setLineDash([5*512/b.w,6*512/b.w]);
          ctx.strokeStyle='#ff975a';ctx.lineWidth=.5*512/b.w;ctx.stroke(roads[key]);
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation='lighter';
    for(const [{width:w,depth:d,angle},u,v] of sites){
      ctx.save();ctx.translate(u-cx,v-cz);ctx.rotate(-angle);
      for(const pad of [2.8,1.25,.4]){
        ctx.fillStyle=pad>2?'#00002b':'#000066';
        ctx.fillRect(-w/2-pad,-d/2-pad,w+2*pad,d+2*pad);
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation='source-over';apron.needsUpdate=true;
  }
  function shade(m){
    if(!m?.isShaderMaterial||modified.has(m)||m.fragmentShader.includes('uniform sampler2D portSurfaces;'))return;
    const land=m.fragmentShader.includes('vec2 quayUV=');
    const key=land?'vec2 quayUV=':'float d=dist*fogDensity;';
    if(!m.fragmentShader.includes(key)||(!land&&!m.fragmentShader.includes('float id=meta.x')))return;
    if(land&&!apron){
      const c=document.createElement('canvas');c.width=c.height=1024;
      apron=new T.CanvasTexture(c);apron.flipY=false;
    }
    const prev=m.fragmentShader;
    m.uniforms.portSurfaces={value:atlas};
    if(land){
      m.uniforms.apronMap={value:apron};m.uniforms.apronOrigin={value:origin};
      m.fragmentShader='uniform sampler2D apronMap;uniform vec2 apronOrigin;\n'+sample+prev.replace(key,paint+'\n  '+key);
    }else{
      const local=m===scene.userData.uragaCity?.material?chibaFacade:'';
      m.fragmentShader=sample+prev.replace(key,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
          ${local}
        }
        `+key);
    }
    m.needsUpdate=true;
    // Three.js can recompile the same material after dispose() as shore
    // tiles switch LOD. Restore its source as well as removing the registry entry.
    const restore=()=>{
      m.fragmentShader=prev;delete m.uniforms.portSurfaces;
      delete m.uniforms.apronMap;delete m.uniforms.apronOrigin;
      m.needsUpdate=true;modified.delete(m);m.removeEventListener('dispose',restore);
    };
    m.addEventListener('dispose',restore);
    modified.set(m,restore);
  }
  const active=new Map();
  function release(mesh,record){
    const ix=mesh.geometry.index;
    for(const [start,original] of record.hidden)ix.array.set(original,start);
    ix.needsUpdate=true;
    for(const child of record.parts){child.removeFromParent();child.dispose();}
    active.delete(mesh);
  }
  function apply(mesh,lots){
    const stamp=lots.map(o=>o.start).join('/');
    const before=active.get(mesh);
    if(before?.stamp===stamp)return;
    if(before)release(mesh,before);
    const ix=mesh.geometry.index,hidden=[],parts=[],groups=new Map();
    for(const lot of lots){
      const {start,end,pose}=lot;
      if(!groups.has(pose.name))groups.set(pose.name,[]);
      groups.get(pose.name).push(pose);
      hidden.push([start,ix.array.slice(start,end)]);
      ix.array.fill(ix.array[start],start,end);
    }
    ix.needsUpdate=true;
    for(const [name,list] of groups){
      const m=batch(name,list);
      if(mesh.material===scene.userData.uragaCity?.material&&list.every(atChiba))m.material=chiba;
      mesh.add(m);parts.push(m);
    }
    active.set(mesh,{stamp,parts,hidden});
  }
  let lastMode,lastX,lastZ,lastCheck=0;
  const inlet=uragaDock(T,scene,batch,{readPack,decode});
  function update(mode,camera){
    inlet.update(mode,camera);
    if(!mode){
      if(lastMode){
        for(const [m,r] of active)release(m,r);
        for(const restore of [...modified.values()])restore();
        lastMode=null;
      }
      return;
    }
    const {x,z}=camera.position,now=performance.now();
    if(mode===lastMode&&now-lastCheck<360&&Math.hypot(x-lastX,z-lastZ)<48)return;
    lastX=x;lastZ=z;lastCheck=now;lastMode=mode;
    const choices=[];
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      shade(mesh.material);
      const lots=mesh.userData.harborPlots;
      if(!lots)return;
      mesh.updateWorldMatrix(true,false);
      const e=mesh.matrixWorld.elements,dx=x-e[12],dz=z-e[14];
      const ball=mesh.geometry.boundingSphere;
      if(ball&&Math.hypot(dx-ball.center.x,dz-ball.center.z)>1150+ball.radius)return;
      for(const lot of lots){
        const d=Math.hypot(lot.row[1]-dx,lot.row[2]-dz);
        if(d>1100)continue;
        if(lot.pose===undefined)lot.pose=sizedPlot(lot);
        if(!lot.pose)continue;
        const score=d/Math.min(90,lot.pose.width);
        if(score<=24)choices.push({mesh,lot,score});
      }
    });
    const next=new Map();
    choices.sort((a,b)=>a.score-b.score);
    for(const {mesh,lot} of choices.slice(0,30)){
      if(!next.has(mesh))next.set(mesh,[]);
      next.get(mesh).push(lot);
    }
    for(const [m,r] of active)if(!next.has(m))release(m,r);
    for(const [m,list] of next)apply(m,list.sort((a,b)=>a.start-b.start));
    paintApron(x,z);
  }
  function dispose(){
    update(null);
    inlet.dispose();material.dispose();chiba.dispose();
    for(const item of models.values())item.geom.dispose();
    apron?.dispose();atlas.dispose();bitmap.close();
    delete scene.userData.harborKit;
  }
  return scene.userData.harborKit={update,dispose,oldTown,batch,fit};
}
