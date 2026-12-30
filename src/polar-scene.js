import {portForm,portRound,loadParts} from './pier-parts.js';
import {makeFremantle} from './fremantle-detail.js';

const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(x,1));
function noise(a,b=0) {
  const v=Math.sin(a*12.9898+b*78.233)*43758.5453;
  return v-Math.floor(v);
}
// A contact mask projected from the imported structures prevents the raised
// floors and tanks from looking detached from the snow. Built once on arrival.
function stationShade(buildings,T){
  const c=document.createElement('canvas');
  c.width=1024;c.height=682;
  const ctx=c.getContext('2d'),geom=buildings.geometry;
  const points=geom.attributes.position,idx=geom.index;
  ctx.fillStyle='white';
  ctx.scale(c.width/1536,c.height/1024);ctx.translate(888,512);
  const index=i=>idx?idx.getX(i):i;
  for(let j=0;j<(idx?.count??points.count);j+=3){
    const a=index(j),b=index(j+1),d=index(j+2);
    const x=points.getX(a),z=points.getZ(a),u=points.getX(b),v=points.getZ(b),w=points.getX(d),r=points.getZ(d);
    if(Math.abs((u-x)*(r-z)-(v-z)*(w-x))<.14)continue;
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v);ctx.lineTo(w,r);ctx.fill();
  }
  const tex=new T.CanvasTexture(c);
  tex.flipY=false;
  return tex;
}
function softenSnow(node,T,structures,surface,forms){
  const p=node.geometry.attributes.position,n=node.geometry.attributes.normal;
  const normals=new Map();
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',');
  for(let i=0;i<p.count;i++){
    if(Math.abs(n.getY(i))<.2)continue;
    const k=key(i),v=normals.get(k)||new T.Vector3();
    v.add(new T.Vector3().fromBufferAttribute(n,i));
    normals.set(k,v);
  }
  for(let i=0;i<p.count;i++){
    const v=normals.get(key(i));
    if(v&&Math.abs(n.getY(i))>.2&&v.lengthSq()>1e-8)n.setXYZ(i,...v.normalize().toArray());
  }
  // Stable local metres, independent of camera position or camera range.
  // The same snow field spans every triangle on the island.
  const m=node.material=node.material.clone();
  const shade=stationShade(structures,T);
  m.customProgramCacheKey=()=> 'polar-terrain-3';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,surface);
    shader.uniforms.contactMask={value:shade};
    shader.uniforms.snowPrint={value:forms?.atlas??null};
    shader.uniforms.snowReady={value:forms?1:0};
    shader.vertexShader='varying vec3 fieldPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfieldPos = position;');
    shader.fragmentShader=`
      varying vec3 fieldPos;
      uniform sampler2D contactMask,snowPrint;
      uniform float snowReady;
      uniform sampler2D marineAtlas;
      uniform float marineReady;
      float grain(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1731,.125,.1973));
        a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
      }
      float drift(vec2 p){
        vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(grain(q),grain(q+vec2(1.,0.)),f.x),mix(grain(q+vec2(0.,1.)),grain(q+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if (diffuseColor.b>.58){
        vec2 uv=fieldPos.xz;
        float r=drift(uv*.043)*.31+drift(uv*.144)*.15+drift(uv*.36)*.07+drift(uv*vec2(.009,.018))*.47;
        float low=1.-smoothstep(2.,13.,fieldPos.y);
        float exposed=smoothstep(.502,.58, r*.86+.33*low+.07*drift(uv*.53));
        vec3 snow=mix(vec3(.49,.64,.75),vec3(.9,.95,1.),drift(uv*vec2(.017,.071))*.48+.34);
        vec2 driftUV=mat2(.8,.6,-.6,.8)*uv/57.;
        snow*=1.+.24*(texture2D(snowPrint,driftUV*2.).a-.5)*snowReady;
        vec3 ridges=texture2D(marineAtlas,vec2(.02,.52)+.46*abs(fract(driftUV)*2.-1.)).rgb;
        snow+=clamp(ridges-vec3(.83,.88,.93),vec3(-.24),vec3(.18))*.79*marineReady;
        vec3 rock=mix(vec3(.091,.081,.075),vec3(.39,.36,.32),drift(uv*.23)*.7+drift(uv*.87)*.3);
        diffuseColor.rgb=mix(snow,rock,exposed);
        vec2 st=(fieldPos.xz+vec2(888.,512.))/vec2(1536.,1024.);
        float shade=texture2D(contactMask,st,1.).a*.32+texture2D(contactMask,st,2.5).a*.45;
        shade*=1.-smoothstep(.46,.5,max(abs(st.x-.5),abs(st.y-.5)));
        diffuseColor.rgb*=1.-vec3(1.,.89,.7)*shade;
      }`);
  };
}
export async function polarScene(T,{scene,readPack,decode,loadSurface,surfaceForms}){
  const [ice,landForms]=await Promise.all([surfaceForms?.('ice'),surfaceForms?.('land'),
    typeof PIER_GLB==='undefined'?null:loadParts(()=>decode(PIER_GLB,readPack))]);
  const root=new T.Group();
  root.name='Polar expedition';
  scene.add(root);
  const surface=loadSurface();
  const vessel={},station={};
  function request(record,pack){
    if(record.started)return;
    record.started=true;
    decode(pack,readPack).then(model=>{
      const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      model.traverse(node=>{
        if(!node.isMesh)return;
        node.geometry.computeVertexNormals();
        node.material.dispose();
        node.material=material;
        node.castShadow=record===vessel;
        node.receiveShadow=false;
        if(node.name==='Rock_and_snow')softenSnow(node,T,model.getObjectByName('Syowa_research_station'),surface,landForms);
      });
      record.model=model;
    }).catch(error=>{record.error=true;console.warn('Polar model',error);});
  }
  function pending(r){return r.started&&!r.model&&!r.error;}
  function group(parent,x=0,y=0,z=0){
    const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o;
  }
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  const box=portForm(T,'Cabinet'),sphere=portForm(T,'Globe',.5,.5,.5);
  const materials=new Map();
  function item(parent,color,x,y,z,w,h,d,geometry=box){
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    const o=new T.Mesh(geometry,materials.get(color));
    o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
  }
  const snow=0xe6f1f5,red=0xf4531c,coal=0x192d39,steel=0x68828e,glass=0x164762;
  const south=group(root);
  const bergs=group(south);
  // Sculpt vertical fissures, shelves, overhangs and a wind-scoured upper lip.
  function iceberg(seed,table){
    const pos=[],rgb=[];
    const tri=(a,b,c,color,v)=>{
      pos.push(...a,...b,...c);
      const col=new T.Color(color).multiplyScalar(v);
      for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b);
    };
    const n=37;
    let ring;
    for(const [j,[h,r,c]] of [[-.3,1,0x387997],[.04,1,0x58bcd0],[.14,.94,0x8ed5e7],[.78,.83,0xc7e2eb],[.93,.8,0xd9f3fa],[1,.68,0xf5fbff],[1.02,.38,0xe9f4fb],[1.01,.01,0xecf8ff]].entries()){
      const next=[];
      for(let i=0;i<n;i++){
        const a=tau*i/n,k=noise(i,seed);
        const d=r*(.82+k*.13+.12*Math.sin(3*a+seed)+noise(i*12,seed+j)*.07);
        const rise=table?1+.025*Math.sin(3*a)+k*.022:1+.36*Math.cos(3*a)+.14*Math.sin(9*a+seed)+k*.16;
        next.push([d*Math.cos(a),h*rise,d*Math.sin(a)]);
      }
      if(ring)for(let i=0;i<n;i++){
        const t=(i+1)%n;
        const v=j>4?.98:.79+.21*noise(i,seed);
        tri(ring[i],next[i],next[t],c,v);
        tri(ring[i],next[t],ring[t],c,v);
      }
      ring=next;
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const glacier=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
  const shapes=Array.from({length:5},(_,i)=>ice?.meshes['Berg'+i]??iceberg(i+1,i%2===0));
  for(let i=0;i<32;i++){
    const berg=new T.Mesh(shapes[i%5],glacier);
    bergs.add(berg);
    const r=i===0?178:40+noise(i,12)*350;
    berg.scale.set(r,28+noise(i,14)*64,r*.73);berg.rotation.y=i*.47;
  }
  let cell='';
  function packBergs(b){
    const x=Math.floor(b.x/3000),z=Math.floor(b.z/3000),tile=x+','+z;
    if(cell===tile)return;
    cell=tile;
    let i=0;
    for(let a=x-2;a<=x+2;a++)for(let c=z-2;c<=z+2;c++){
      const o=bergs.children[i++];
      o.position.set((a+.5+noise(a,c)*.65)*3000,0,(c+.5+noise(c,a)*.65)*3000);
      o.visible=Math.hypot(b.x-o.position.x,b.z-o.position.z)>500;
    }
    for(;i<bergs.children.length;i++)bergs.children[i].visible=false;
  }
  const coast=group(south);
  // A continuous ice sheet in fixed chart coordinates. The slot remains open
  // during the run astern. Detached fragments are separate, lit geometries.
  function seaIce(){
    const sheet=group(south);
    const uniforms={...surface,base:{value:new T.Vector2()},nose:{value:new T.Vector2()},dir:{value:new T.Vector2()},
      pack:{value:0},day:{value:1},haze:{value:.0002},sky:{value:scene.fog.color}};
    const plate=new T.Mesh(ice?.meshes.FastIce??new T.PlaneGeometry(22000,22000),new T.ShaderMaterial({
      uniforms,side:T.DoubleSide,
      vertexShader:`
        varying vec2 p; varying vec3 eyeVector;
        void main(){
          p=vec2(position.x,-position.y);
          vec4 a=modelViewMatrix * vec4(position,1.);
          eyeVector=a.xyz; gl_Position=projectionMatrix*a;
        }`,
      fragmentShader:`
        uniform vec2 base,nose,dir;uniform float pack,day,haze; uniform vec3 sky;
        uniform sampler2D marineAtlas;uniform float marineReady;
        varying vec2 p;varying vec3 eyeVector;
        float hash(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z); }
        float rough(vec2 uv){
          vec2 i=floor(uv),u=fract(uv);u=u*u*(3.-2.*u);
          return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
        }
        float tension(float along,float lane){
          float j=floor(along);
          return mix(hash(vec2(j,lane)),hash(vec2(j+1.,lane)),fract(along))-.5;
        }
        // Each line changes angle at independent joints. Bound its sideways
        // excursions to avoid jumps where one fracture band meets another.
        float fissure(vec2 s,float stepM,float id){
          float lane=floor(s.x/stepM)+id;
          float y=s.y+hash(vec2(lane,id))*stepM;
          float k=tension(y/71.,lane)*.43+tension(y/24.,lane-22.)*.18
                 +tension(y/6.3,lane+78.)*.061+tension(y/1.7,lane+19.)*.018;
          return (fract(s.x/stepM)-.5-k)*stepM;
        }
        float coverage(float seam,float radius){
          float aa=max(.025,fwidth(seam)*.54);
          return (1.-smoothstep(max(0.,radius-aa),radius+aa,abs(seam)))*min(1.,radius/aa);
        }
        void main(){
          vec2 uv=p+base, d=p-nose;
          float distanceEye=length(eyeVector);
          vec2 wind=mat2(.8,.6,-.6,.8)*uv;
          float windSnow=rough(wind*vec2(.029,.245));
          float grain=rough(uv*.39);
          float crust=rough(wind*vec2(.055,.099));
          float grit=grain*.3+crust*.5+windSnow*.2;
          float wake=dot(d,dir);
          float width=abs(dot(d,vec2(-dir.y,dir.x)));
          float packNoise=rough(uv*.0056);
          float mottle=rough(uv*.018);
          vec2 offset=wind+vec2(grain,windSnow)*.58;
          float stress=fissure(offset,101.,17.);
          float branch=fissure(mat2(.44,-.9,.9,.44)*offset,71.,92.);
          float secondary=smoothstep(.21,.61,crust*.3+mottle*.7)*(1.-smoothstep(18.,43.,abs(stress)));
          float nearWeight=1.-smoothstep(280.,1450.,distanceEye);
          float widthA=.08+.66*smoothstep(.31,.91,packNoise*.51+grit*.49);
          float cut=max(coverage(stress,widthA),coverage(branch,.17+.26*grain)*secondary);
          float ridge=(1.-smoothstep(widthA,3.,abs(stress)))*smoothstep(.25,.85,mottle);
          float fill=pack*.98-.62*packNoise-.215*mottle-.12*grit;
          if(wake<2.+grit*5. && width < min(16.,5.+(6.-wake)*.35)+grit*5.+2.*sin(wake*.04))discard;
          if(fill<.015)discard;
          vec3 ice=mix(vec3(.59,.73,.83),vec3(.95,.974,.99),smoothstep(.17,.86,grit*.63+mottle*.37));
          vec2 iceUV=(wind+vec2(mottle,packNoise)*5.4)/126.;
          vec3 shards=texture2D(marineAtlas,.52+.46*abs(fract(iceUV)*2.-1.)).rgb;
          ice+=clamp(shards-vec3(.815,.865,.88),vec3(-.27),vec3(.16))*.64*marineReady*(1.-smoothstep(490.,1750.,distanceEye));
          ice+=vec3(.093,.078,.059)*(windSnow-.42+ridge*sign(stress));
          ice=mix(ice,vec3(.092,.29,.4),clamp(cut*nearWeight*.85+ridge*.19+(1.-smoothstep(.0,.09,fill))*.9,0.,1.));
          ice=mix(ice,vec3(.64,.78,.91)+.13*packNoise,1.-nearWeight);
          float hull=length(vec2(width,max(0.,abs(wake+62.)-46.)));
          ice*=.78+.22*smoothstep(11.,26.,hull);
          ice*=vec3(.075,.108,.152)+day*vec3(.89,.85,.83);
          gl_FragColor=vec4(mix(ice,sky,1.-exp(-pow(haze*distanceEye,2.))),1.);
          #include <colorspace_fragment>
        }`
    }));
    plate.rotation.x=-Math.PI/2;
    sheet.add(plate);plate.receiveShadow=false;
    const matrix=new T.Object3D(),col=new T.Color();
    const bits=new T.InstancedMesh(ice?.meshes.Brash??new T.DodecahedronGeometry(1,0),
      new T.MeshLambertMaterial({color:0xffffff,flatShading:true}),2600);
    bits.frustumCulled=false;bits.receiveShadow=true;sheet.add(bits);
    const snow=new T.BufferGeometry(),blows=new Float32Array(3*2200);
    snow.setAttribute('position',new T.BufferAttribute(blows,3));
    const flakes=new T.Points(snow,new T.PointsMaterial({size:.089,color:0xf3fcff,transparent:true,opacity:.82,depthWrite:false}));
    flakes.frustumCulled=false;sheet.add(flakes);
    function show(sim,b,s,day,camera){
      sheet.visible=s.thickness>.02||s.blizzard;
      if(!sheet.visible)return;
      const factor=s.iceExtent?clamp((s.iceExtent-2000000)/16000000):.5;
      // Broad Antarctic values affect only the visual coverage of drifting floes.
      const density=clamp(s.thickness/1.1+Math.min(.16,s.thickness)*(.7*factor-.35));
      bits.visible=plate.visible=s.thickness>.02;
      flakes.visible=!!s.blizzard;
      if(flakes.visible){
        flakes.position.copy(camera.position);
        for(let i=0;i<blows.length;i+=3){
          blows[i]=(noise(i)*100+sim.time*28)%100-50;
          blows[i+1]=32-(noise(i+1)*64+sim.time*4.3)%64;
          blows[i+2]=(noise(i+2)*100+sim.time*7)%100-50;
        }
        snow.attributes.position.needsUpdate=true;
      }
      // Keep the open channel aimed along the fixed ice approach while the
      // player steers, including astern and after a short run.
      const manual=s.manualRam&&s.ramCount<s.ramTotal?s.manualRam:null;
      const f=manual?manual.fx:Math.sin(b.heading),g=manual?manual.fz:-Math.cos(b.heading);
      const back=manual?Math.min(1200,manual.gap/manual.scale):
        s.autoRam?Math.max(0,s.autoRam.start-s.at):0;
      const height=.21+Math.min(s.thickness,2.5)*.19;
      const cx=Math.round(b.x/512)*512,cz=Math.round(b.z/512)*512;
      plate.position.set(cx,height,cz);
      // Keep the fracture field in one continuous frame across ramming
      // reversals. A modulo on the moving tile origin jumps at x=0.
      uniforms.base.value.set(cx,cz+1000000);
      uniforms.nose.value.set(b.x-cx+(62+back)*f,b.z-cz+(62+back)*g);
      uniforms.dir.value.set(f,g);uniforms.pack.value=density;uniforms.day.value=day;
      uniforms.haze.value=scene.fog.density;
      bits.position.set(cx,0,cz);
      let n=0;
      function piece(x,y,z,r,h,t,i){
        matrix.position.set(x-cx,y,z-cz);
        matrix.scale.set(r,h,r*(.55+noise(i)*.63));
        matrix.rotation.set(.1*t,i*.79,.09*t);
        matrix.updateMatrix();
        bits.setMatrixAt(n,matrix.matrix);
        bits.setColorAt(n++,col.setHex(i%3?0xe2f1fa:0xadd5e6).multiplyScalar(.86+.15*noise(i,12)));
      }
      const ix=Math.floor(b.x/19),iz=Math.floor(b.z/19);
      for(let a=ix-21;a<=ix+21;a++)for(let c=iz-21;c<=iz+21;c++){
        const i=a*233+c;
        const ridge=Math.sin(a*.43+Math.cos(c*.21))+Math.cos(c*.5+a*.12);
        if(noise(a,c)>Math.min(1,density*1.6)||density>.8&&ridge<1.37)continue;
        const x=(a+noise(i,21))*19,z=(c+noise(i,6))*19;
        const side=(x-b.x)*g-(z-b.z)*f,along=(x-b.x)*f+(z-b.z)*g;
        if(along<70+back&&Math.abs(side)<25)continue;
        const k=noise(i,38);
        piece(x,height*.56,z,(1+k*5)*(1.5-density),.33+k*.65,k,i);
      }
      for(let i=0;i<370;i++){
        const a=noise(i,21)*(240+back)-64-back;
        const x=noise(i,1),r=noise(i,15);
        const side=(i%2?1:-1)*(12+8*x+(a>69?-12*x:0));
        const kick=s.ramState==='crush'?Math.max(0,1-Math.abs(a+57)/14)*Math.sin(s.ramProgress*Math.PI):0;
        piece(b.x-g*side-f*a,.17+r*.22+kick*r*1.2,b.z+f*side-g*a,.68+r*2.8,.27+.62*x,3*x+kick*4,i);
      }
      bits.count=n;bits.instanceMatrix.needsUpdate=bits.instanceColor.needsUpdate=true;
    }
    return show;
  }
  function makeTransport(){
    // Chart metres relative to the ice berth. No dock is assumed at Syowa.
    const hub=group(coast,1000.1,0,0);
    const points=[vec(-14,7,7),vec(-18,2,8),vec(-25,.82,9),vec(-120,.82,15),vec(-216,.82,23)];
    const terrain=station.model.getObjectByName('Rock_and_snow');
    const ray=new T.Raycaster();
    for(let x=-224;x>=-490;x-=5){
      const z=23-44*(x+224)/266;
      ray.set(vec(x+1000.1,85,z),vec(0,-1,0));
      const hit=ray.intersectObject(terrain,false)[0];
      points.push(vec(x,hit?hit.point.y+.39:.82,z));
    }
    const hose=new T.CatmullRomCurve3(points);
    const pipe=new T.InstancedMesh(portRound(T,'Cable',.22,.22,1),new T.MeshLambertMaterial({color:coal}),120);
    const joints=hose.getSpacedPoints(120),rod=new T.Object3D(),up=vec(0,1,0);
    for(let n=0;n<120;n++){
      const a=joints[n],b=joints[n+1];
      rod.position.lerpVectors(a,b,.5);
      rod.quaternion.setFromUnitVectors(up,vec(0,0,0).subVectors(b,a).normalize());
      rod.scale.y=a.distanceTo(b)+.03;
      rod.updateMatrix();pipe.setMatrixAt(n,rod.matrix);
    }
    pipe.computeBoundingSphere();
    hub.add(pipe);
    const flags=[];
    for(let i=1;i<=11;i++){
      const p=hose.getPointAt(i/26),pole=group(hub,p.x,p.y,p.z);
      item(pole,coal,0,.7,0,.085,1.9,.085);item(pole,red,.57,1.36,0,1.16,.66,.08);flags.push(pole);
    }
    const truck=group(hub);
    for(const side of [-1,1]){
      item(truck,coal,0,.79,side*1.09,6.9,1.11,.86);
      for(let i=0;i<5;i++)item(truck,steel,2.6-i*1.32,.82,side*1.51,.91,.92,.16,sphere);
      item(truck,red,0,1.5,side*1.09,7,.18,1);
      item(truck,glass,-1.8,2.92,side*1.37,2.38,.93,.13);
      item(truck,steel,9,.54,side*1.22,8.77,.35,.5);
    }
    item(truck,red,-1.7,2.59,0,3.28,2.21,2.67);
    item(truck,snow,-1.7,3.81,0,3.5,.17,2.91);
    item(truck,glass,-3.39,2.97,0,.19,.87,2.27);
    item(truck,red,1.32,1.98,0,2.79,1.3,2.46);
    item(truck,coal,4.51,.87,0,3.1,.15,.18);
    item(truck,steel,9,.82,0,8,.22,3);
    item(truck,0xdba642,9,2.1,0,6.1,2.53,2.44);
    for(let j=0;j<2;j++)item(truck,coal,7+j*4,2.12,0,.12,2.61,2.5);
    const heli=group(hub);
    item(heli,red,0,0,0,14,4.6,4.4,sphere);
    item(heli,glass,-4.62,.29,0,5.91,3.59,3.73,sphere);
    item(heli,red,8,.82,0,11,1.12,1.36);
    item(heli,snow,12,2.72,0,1.74,4.64,.21).rotation.z=-.23;
    item(heli,snow,9,1.01,0,2.11,.16,5.3);
    item(heli,coal,0,2.07,0,.22,2.43,.22);
    for(const side of [-1,1]){
      item(heli,snow,0,.16,side*2.04,5.16,1.51,.31);
      for(let i=0;i<3;i++)item(heli,glass,i*1.53-1.78,.37,side*2.22,1.06,1,.21);
      item(heli,coal,-.61,-2.02,side*1.38,1.1,1.1,.68,sphere);
    }
    const rotor=group(heli,0,3.32,0);
    for(let i=0;i<3;i++)item(rotor,coal,0,0,0,17,.08,.32).rotation.y=i*Math.PI/3;
    item(heli,coal,0,-9,0,.09,15,.09);
    item(heli,0xfaaf36,0,-17,0,3.61,2.3,2.18);
    return (s,time)=>{
      hub.visible=s.moored&&s.hose>0;
      if(!hub.visible)return;
      pipe.count=Math.min(120,Math.floor(s.hose*120));
      flags.forEach((o,i)=>o.visible=s.hose>(i+1)/26);
      const t=(time%150)/150,p=(1-Math.cos(t*tau))/2;
      truck.position.set(-45-153*p,.51,-6-11*p);truck.rotation.y=t<.5?-.07:Math.PI-.07;
      const u=(time%211)/211,q=(1-Math.cos(tau*u))/2;
      heli.position.set(-31-1715*q,38+q*35+Math.sin(Math.PI*q)*101,34+343*q);
      heli.rotation.y=u<.5?.19:Math.PI+.19;rotor.rotation.y=time*16;
    };
  }
  function addIslands(geo,centre){
    // Keep the chart coast fixed. Outside East Ongul there are no sampled
    // heights in this pack. Fade the inferred relief into the waterline.
    const vertices=[],colors=[],indices=[];
    const point=(x,h,z,c)=>{
      colors.push(c.r,c.g,c.b);
      vertices.push(x,h,z);
      return vertices.length/3-1;
    };
    const snow=new T.Color(0xd6e3ef);
    for(const poly of geo.polygons){
      if(poly.length<3||Math.abs(poly[0][0]-centre.x)>30000||Math.abs(poly[0][1]-centre.z)>30000)continue;
      const p=poly.map(([x,z])=>new T.Vector2(x-centre.x,z-centre.z));
      let inside=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const a=p[i],b=p[j];
        if((a.y>0)!==(b.y>0)&&a.x<a.y*(b.x-a.x)/(b.y-a.y))inside=!inside;
      }
      if(inside)continue;
      const boundary=T.ShapeUtils.triangulateShape(p,[]);
      const mainland=p.some(a=>a.x>10000);
      const size=new T.Box2().setFromPoints(p).getSize(new T.Vector2());
      const spacing=Math.max(13,size.length()/34);
      const rim=mainland?new T.Color(0x9ec8dc):new T.Color(0x736b65);
      const shore=p.map(({x,y},i)=>{
        const q=p[(i+1)%p.length],dx=q.x-x,dy=q.y-y;
        return {x,y,dx,dy,inv:1/Math.max(.001,dx*dx+dy*dy)};
      });
      function elevation(x,y){
        let r2=1e8;
        for(const a of shore){
          const u=x-a.x,v=y-a.y,t=clamp((u*a.dx+v*a.dy)*a.inv);
          const dx=u-t*a.dx,dy=v-t*a.dy;
          r2=Math.min(r2,dx*dx+dy*dy);
        }
        const relief=Math.sin(x*.017+y*.012)+.52*Math.cos(y*.033-x*.011)+.28*Math.sin(x*.061+y*.022);
        const top=mainland?74:33,edge=(mainland?5:1.23)+relief*.32;
        const d=Math.sqrt(r2);
        return edge+Math.min(1,d/35)*relief*1.7+top*(1-Math.exp(-d*.225/top))*(.85+.16*Math.cos(x*.013+y*.007));
      }
      const samples=p.slice(),v=p.map(({x,y})=>point(x,elevation(x,y),y,snow));
      const mids=new Map();
      function mid(a,b){
        const k=Math.min(a,b)*65536+Math.max(a,b);
        if(mids.has(k))return mids.get(k);
        const t=samples[a].clone().lerp(samples[b],.5);
        const i=samples.push(t)-1;
        v.push(point(t.x,elevation(t.x,t.y),t.y,snow));
        mids.set(k,i);
        return i;
      }
      function split(a,b,c){
        const ab=samples[a].distanceToSquared(samples[b]),bc=samples[b].distanceToSquared(samples[c]),ca=samples[c].distanceToSquared(samples[a]);
        const max=Math.max(ab,bc,ca);
        if(max<=spacing*spacing){indices.push(v[a],v[c],v[b]);return;}
        if(max===bc)[a,b,c]=[b,c,a];else if(max===ca)[a,b,c]=[c,a,b];
        const m=mid(a,b);
        split(a,m,c);split(m,b,c);
      }
      function skirt(a,b){
        const u=samples[a],w=samples[b];
        if(u.distanceToSquared(w)>spacing*spacing){
          const m=mid(a,b);skirt(a,m);skirt(m,b);return;
        }
        const i=point(u.x,vertices[v[a]*3+1],u.y,rim),j=point(w.x,vertices[v[b]*3+1],w.y,rim);
        const k=point(u.x,-2,u.y,rim),l=point(w.x,-2,w.y,rim);
        indices.push(i,j,k,k,j,l);
      }
      for(const t of boundary)split(...t);
      for(let i=0;i<p.length;i++)skirt(i,(i+1)%p.length);
    }
    const geoMesh=new T.BufferGeometry();
    geoMesh.setIndex(indices);
    geoMesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geoMesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geoMesh.computeVertexNormals();
    coast.add(new T.Mesh(geoMesh,station.model.getObjectByName('Rock_and_snow').material));
  }
  let floes,logistics,fre;
  function update(sim,b,camera,body,plan,day){
    const s=sim.syowa;
    root.visible=sim.mode==='syowa'&&!!s&&!plan;
    // Ship preview can run on the home chart without any expedition state.
    // Keep ice, station and harbour assets lazy until their actual approach.
    if((root.visible||sim.cover)&&b.spec.appearance==='icebreaker'&&body){
      request(vessel,POLAR_SHIP);
      if(vessel.model&&vessel.model.parent!==body){
        for(const o of body.children)o.visible=false;
        body.add(vessel.model);
      }
      if(!root.visible)return !!pending(vessel);
    }
    if(!root.visible)return false;
    const geo=sim.west.geography,at=geo.toLocal;
    const port=at(115.746,-32.045);
    const inPort=Math.hypot(b.x-port.x,b.z-port.z)<12500;
    if(inPort&&!fre){fre=makeFremantle(T,geo);root.add(fre);}
    if(fre)fre.visible=inPort;
    if(b.spec.appearance==='icebreaker'&&body){
      const crack=s.ramState==='crush'?Math.sin(Math.PI*Math.min(1,s.ramProgress*2)):0;
      body.rotation.x+=s.slam*.084+crack*.044;
      body.position.y+=s.slam*1.4+crack*.8;
    }
    south.visible=!!s.leg&&['iceberg','ice','ramming','arrival','moored'].includes(s.phase);
    if(south.visible){
      const centre=at(39.59,-69.005);
      const range=Math.hypot(b.x-centre.x,b.z-centre.z);
      coast.visible=range<12500;
      if(coast.visible){
        request(station,POLAR_BASE);
        coast.position.set(centre.x,0,centre.z);
        if(!logistics&&station.model){
          addIslands(geo,centre);
          logistics=makeTransport();
        }
        logistics?.(s,sim.time);
        if(station.model&&station.model.parent!==coast)coast.add(station.model);
      }
      floes??=seaIce();
      floes(sim,b,s,day,camera);
      bergs.visible=range>11000;
      if(bergs.visible)packBergs(b);
    }
    return !!(pending(vessel)||pending(station));
  }
  return {update};
}
