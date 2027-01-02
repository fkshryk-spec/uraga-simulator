// Roads and land-use polygons are rasterised once into the same coordinate
// frame as the actual land mesh. No elevated road ribbons, no DEM resampling.
// Geometry and colours of the facade are an interpretation of public data.
function districtMap(T,chart,project,low){
  if(typeof document==='undefined'||typeof Path2D==='undefined')return null;
  const canvas=document.createElement('canvas');
  const port=chart.ports[0],origin=project(port.lon,port.lat);
  const rect=new T.Vector4(origin.x-7200,origin.z-3900,14400,10800);
  canvas.width=low?1536:2048;
  canvas.height=canvas.width*3/4;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  const scale=canvas.width/rect.z;
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const [key,tone,alpha,width] of [
    ['field','#abb073',.58],['town','#aa9d8d',.49],['zone','#939599',.56],
    ['wood','#365f45',.68],['street','#c7bdaf',.66,6.3],['main','#ded1b8',.83,12.5]
  ]){
    const path=new Path2D();
    for(const ring of chart.districts[key]){
      let start=true;
      for(const [lon,lat] of ring){
        const p=project(lon,lat),u=(p.x-rect.x)*scale,v=(p.z-rect.y)*scale;
        if(start)path.moveTo(u,v);else path.lineTo(u,v);
        start=false;
      }
      if(!width)path.closePath();
    }
    if(width){
      if(key==='main'){
        ctx.strokeStyle='#454541';ctx.globalAlpha=.48;ctx.lineWidth=scale*18;
        ctx.stroke(path);
      }
      ctx.strokeStyle=tone;ctx.globalAlpha=alpha;ctx.lineWidth=width*scale;
      ctx.stroke(path);
    }else{
      ctx.fillStyle=tone;ctx.globalAlpha=alpha;ctx.fill(path,'evenodd');
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;
  map.anisotropy=2;
  return {rect,map};
}

const projection=`
uniform sampler2D districtMap;
uniform vec4 districtRect;
vec4 streetInk(vec2 xz){
  vec2 p=(xz-districtRect.xy)/districtRect.zw;
  vec2 margin=min(p,1.-p);
  vec4 ink=texture2D(districtMap,clamp(p,0.,1.));
  ink.a*=smoothstep(.0,.035,min(margin.x,margin.y));
  return ink;
}
`;

// The coastal photo replacement can arrive after the first frame. Bind the
// same atlas to both versions of this chart's terrain, leaving the online
// surface and existing day/night and fog calculations intact.
function bind(material,atlas){
  const prior=material.onBeforeCompile,cache=material.customProgramCacheKey;
  const key=cache.call(material)+' / harbour streets 1';
  material.customProgramCacheKey=()=>key;
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    const marker='float air=d*fogDensity;';
    if(shader.fragmentShader.includes(marker)){
      shader.fragmentShader=projection+shader.fragmentShader.replace(marker,`
        vec4 districtInk=streetInk(wp.xz);
        float districtSun=.79+.28*mix(max(0.,sun),.34,overcast)+.13*(crowns.a-.5);
        col=mix(col,districtInk.rgb*districtSun,districtInk.a*smoothstep(.38,.83,n.y));
        ${marker}`);
    }else{
      shader.vertexShader='varying vec2 harbourXY;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nharbourXY=position.xz;');
      shader.fragmentShader='varying vec2 harbourXY;\n'+projection+shader.fragmentShader.replace(
        '#include <alphamap_fragment>',`#include <alphamap_fragment>
        vec4 districtInk=streetInk(harbourXY);
        diffuseColor.rgb=mix(diffuseColor.rgb,pow(districtInk.rgb,vec3(2.2)),districtInk.a);
        `);
    }
    shader.uniforms.districtMap={value:atlas.map};
    shader.uniforms.districtRect={value:atlas.rect};
  };
  material.needsUpdate=true;
  return ()=>{
    material.onBeforeCompile=prior;
    material.customProgramCacheKey=cache;
    material.needsUpdate=true;
  };
}

export function occupiesAtrium(districts,project){
  if(!districts?.aspam)return;
  const [lon,lat,w,d,,bearing]=districts.aspam;
  const centre=project(lon,lat),rad=bearing*Math.PI/180;
  const c=Math.cos(rad),s=Math.sin(rad);
  return (x,z)=>{
    const dx=x-centre.x,dz=z-centre.z;
    return Math.abs(dx*s-dz*c)<w*.5+1&&Math.abs(dx*c+dz*s)<d*.5+1;
  };
}

// Aomori's triangular observation building. The public 76 m figure is
// height above its site. Observation floor at 51 m, not a second tower.
function triangle(T,row,project,ground){
  const [lon,lat,w,d,h,bearing]=row;
  const base=project(lon,lat),half=w/2;
  const coords=[],colors=[];
  function face(a,b,c,d,tint){
    const color=new T.Color(tint);
    for(const p of [a,b,c,a,c,d]){
      coords.push(...p);colors.push(color.r,color.g,color.b);
    }
  }
  const bands=[-1,6,9,13,15,19,21,25,27,31,33,37,39,43,45,49,52,55,57,61,h];
  for(const side of [-1,1]){
    const z=side*d*.5;
    for(let i=1;i<bands.length;i++){
      const y=bands[i-1],u=bands[i];
      const left=Math.min(half,half*(1-y/h)),top=half*(1-u/h);
      const glass=i%2===0&&u<h;
      face([-left,y,z],[left,y,z],[top,u,z],[-top,u,z],glass?0x425c69:0xc3c6c5);
    }
    const x=half*side;
    face([x,-1,-z],[x,-1,z],[0,h,z],[0,h,-z],0xc7c9cb);
    // Narrow light rake strips follow the gable on both elevations.
    for(const end of [-1,1]){
      const v=end*(d*.5+.08);
      face([x,0,v],[x-side*2,0,v],[0,h-3.4,v],[0,h,v],0xd3d4cd);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='Aomori · ASPAM';
  mesh.rotation.y=(90-bearing)*Math.PI/180;
  mesh.position.set(base.x,ground(base.x,base.z),base.z);
  mesh.layers.enable(12);
  return mesh;
}

export function districtLayer(T,group,chart,project,land,coast){
  const data=chart.districts;
  if(!data)return;
  const landmark=data.aspam?triangle(T,data.aspam,project,land.ground):null;
  if(landmark)group.add(landmark);
  const materials=new Map();
  let atlas;
  function update(camera,low){
    if(landmark){
      const {x,z}=landmark.position;
      landmark.position.y=land.ground(x,z);
      landmark.visible=Math.hypot(x-camera.x,z-camera.z)<14500;
    }
    if(atlas===undefined)atlas=districtMap(T,chart,project,low);
    if(!atlas)return;
    for(const tile of land.tiles??[]){
      const material=tile.mesh?.material;
      if(!material||materials.has(material))continue;
      if(material.isMeshLambertMaterial||material.isShaderMaterial&&material.fragmentShader.includes('coastWide')){
        materials.set(material,bind(material,atlas));
      }
    }
  }
  update.dispose=()=>{
    for(const release of materials.values())release();
    materials.clear();
    atlas?.map.dispose();
    if(landmark){
      landmark.removeFromParent();landmark.geometry.dispose();landmark.material.dispose();
    }
  };
  return update;
}
