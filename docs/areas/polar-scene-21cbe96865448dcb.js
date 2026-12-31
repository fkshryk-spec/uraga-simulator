document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var ze=Object.defineProperty;var Ie=Object.getOwnPropertyDescriptor;var _e=Object.getOwnPropertyNames;var Ge=Object.prototype.hasOwnProperty;var Le=(e,a)=>{for(var r in a)ze(e,r,{get:a[r],enumerable:!0})},Ne=(e,a,r,P)=>{if(a&&typeof a=="object"||typeof a=="function")for(let B of _e(a))!Ge.call(e,B)&&B!==r&&ze(e,B,{get:()=>a[B],enumerable:!(P=Ie(a,B))||P.enumerable});return e};var Oe=e=>Ne(ze({},"__esModule",{value:!0}),e);var Je={};Le(Je,{polarScene:()=>Ke});module.exports=Oe(Je);var Me={file:"areas/polar-syowa-2c6991ecf03c389b.js",integrity:"sha384-LGmR7PA8OJvBWIGrRSOjpC7pwGBWnSopzFLEMCAvbtvVxqyL4AsgfuNT3ckcXsy1"};var be={file:"areas/polar-icebreaker-78b8ecf3c115ec0a.js",integrity:"sha384-eLjs88EV7AocZgyFj8cYOXTb5Vs1g7h3ASL+71BuVk5x0s7n4nAkp8SO6FhKtWZo"};var We=`
float bankSeed(vec2 cell) {
  vec3 p=fract(cell.xyx*vec3(.1191,.1017,.1139));
  p+=dot(p,p.yzx+31.8);
  return fract((p.x+p.z)*p.y);
}
float bankField(vec2 p) {
  vec2 base=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(bankSeed(base),bankSeed(base+vec2(1,0)),u.x),
             mix(bankSeed(base+vec2(0,1)),bankSeed(base+1.),u.x),u.y)-.5;
}
// Anti-aliased joints, with capillary darkening under the coping and
// short vertical runoff marks. Fades before the joint pitch aliases.
vec3 concreteFace(vec3 rgb, vec2 p, float level, float scale) {
  float near=1.-smoothstep(.18,1.9,scale);
  float x=p.x/5.8;
  float dx=abs(fract(x+.5)-.5)*5.8;
  float joint=(1.-smoothstep(.025,.06+scale*.72,dx))*near;
  float panel=bankSeed(vec2(floor(x),2.));
  float stain=bankField(p*vec2(.58,.094));
  float wet=1.-smoothstep(.05,.86,level+.24*stain+.09*panel);
  vec3 wall=rgb*(.92+.12*panel+.16*stain-.31*joint);
  wall*=1.-.19*near*smoothstep(.14,.48,bankField(p*vec2(3.1,.21)))*smoothstep(.1,1.2,p.y);
  return mix(wall,wall*vec3(.53,.69,.64),wet);
}
vec3 bankFinish(vec3 rgb,vec3 p,float pixel) {
  // Irregular rock beds and broad vegetation pockets; avoid drawing
  // cliffs across flat paved land, dry sand, ice or an urban rooftop.
  float green=smoothstep(.008,.06,rgb.g-rgb.r);
  float soft=1.-smoothstep(.2,.49,min(rgb.r,min(rgb.g,rgb.b)));
  float scale=1.-smoothstep(4.,18.,pixel);
  float terrain=smoothstep(3.,11.,p.y)*soft*scale;
  if(terrain<.001)return rgb;
  vec2 u=p.xz*mat2(.8,-.6,.6,.8);
  float mass=bankField(u/28.);
  float patchy=bankField(u/7.+mass);
  float strata=p.y*.85+mass*3.9+patchy*.65+dot(u,vec2(.12,.03));
  float seam=(1.-smoothstep(.015,.15,abs(fract(strata)-.5)))*(1.-smoothstep(.1,1.,pixel));
  vec3 soil=vec3(1.04,.958,.887)*(.98+.19*mass+.16*patchy-.17*seam);
  vec3 crown=mix(vec3(.86,.90,.78),vec3(1.18,1.025,.92),smoothstep(-.34,.36,mass+.74*patchy));
  crown*=.92+.31*patchy+.18*mass;
  return rgb*mix(vec3(1.),mix(soil,crown,green),terrain);
}
`;function Be(e){let a=e.onBeforeCompile;return e.onBeforeCompile=function(r,...P){a?.call(this,r,...P),r.vertexShader=`varying vec3 jettyP;
`+r.vertexShader.replace("#include <project_vertex>",`
      vec4 quayObject=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      quayObject=instanceMatrix*quayObject;
      #endif
      jettyP=(modelMatrix*quayObject).xyz;
      #include <project_vertex>
    `),r.fragmentShader=`varying vec3 jettyP;
`+We+r.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 dP=dFdx(jettyP),dQ=dFdy(jettyP);
      float scaleP=max(length(dP),length(dQ));
      vec3 faceP=abs(normalize(cross(dP,dQ)+vec3(1.e-10)));
      float legibleP=(1.-smoothstep(1.5,5.,scaleP))*(1.-smoothstep(4.,9.,jettyP.y));
      if(legibleP>.005){
        vec2 qP=vec2(dot(jettyP.xz,faceP.x>faceP.z?vec2(.32,.96):vec2(.96,.32)),jettyP.y);
        vec3 bodyP=diffuseColor.rgb;
        vec3 agedP=concreteFace(bodyP,qP,jettyP.y,scaleP);
        float topP=bankField(jettyP.xz*.33);
        agedP=mix(agedP,bodyP*(1.+topP*.16),smoothstep(.26,.88,faceP.y));
        diffuseColor.rgb=mix(bodyP,agedP,legibleP);
      }
    `)},e}var Xe=Symbol.for("uraga.pier.v1"),H=globalThis[Xe]??={parts:new Map,waiting:[],sites:[]};function Ye(e){e.updateMatrixWorld(!0),e.traverse(a=>{if(!a.isMesh)return;let r=a.geometry.applyMatrix4(a.matrixWorld);r.name=a.name,r.userData.blender=a.name,H.parts.set(a.name,r),a.material.dispose()});for(let a of H.waiting.splice(0)){let r=a.ref.deref();r&&qe(r,a)}for(let a of H.sites.splice(0)){let r=a.ref.deref();r&&!r.userData.closed&&Ze(r,a.rows,a.T)}}function Ve(e){return H.promise||(H.promise=e().then(Ye).catch(a=>{H.promise=null,console.warn("Pier models",a)})),H.promise}function qe(e,a){let{name:r,x:P,y:B,z:F,top:S}=a,G=H.parts.get(r);if(!G)return;e.dispose(),e.copy(G),e.userData={blender:r};let z=e.attributes.position;if(S!=null){for(let I=0;I<z.count;I++){let R=F+(S-F)*(z.getY(I)+.5);z.setXYZ(I,z.getX(I)*R,z.getY(I)*B,z.getZ(I)*R)}e.computeVertexNormals()}else e.scale(P,B,F);e.computeBoundingBox(),e.computeBoundingSphere()}function ge(e,a,r=1,P=1,B=1,F){let S={name:a,x:r,y:P,z:B,top:F};if(H.parts.has(a)){let z=new e.BufferGeometry;return qe(z,S),z}let G=F!=null?new e.CylinderGeometry(F,B,P,a==="Cable"?6:16):a==="Masonry"?new e.BoxGeometry(r,P,B,2,1,2):a==="Dome"||a==="Globe"||a==="Canopy"||a==="Rock"?new e.SphereGeometry(r,14,10,0,Math.PI*2,0,a==="Dome"?Math.PI/2:Math.PI):new e.BoxGeometry(r,P,B);return globalThis.document&&typeof WeakRef<"u"&&!H.parts.size&&(H.waiting.length>2500&&(H.waiting=H.waiting.filter(z=>z.ref.deref())),H.waiting.push({...S,ref:new WeakRef(G)})),G}var Fe=(e,a,r,P,B)=>ge(e,a,1,B,P,r);function Ze(e,a,r){if(!a.size)return;if(!H.parts.size){globalThis.document&&typeof WeakRef<"u"&&H.sites.push({ref:new WeakRef(e),rows:a,T:r});return}let P=Be(new r.MeshLambertMaterial({vertexColors:!0,side:r.DoubleSide}));e.userData.pierMaterial=P;for(let[B,F]of a){let S=H.parts.get(B);if(!S)continue;let G=new r.InstancedMesh(S.clone(),P,F.length);G.name="Pier \xB7 "+B,G.castShadow=!0,G.receiveShadow=!0,G.layers.enable(12),F.forEach(([z,I,R,f,Q],K)=>{G.setMatrixAt(K,z);let Y=new r.Matrix4().makeScale(1e-4,1e-4,1e-4).setPosition(0,-100,0);for(let t=I;t<R;t++)e.userData.blocks.setMatrixAt(t,Y);for(let t=f;t<Q;t++)e.userData.drums.setMatrixAt(t,Y)}),e.add(G)}for(let B of[e.userData.blocks,e.userData.drums])B&&(B.instanceMatrix.needsUpdate=!0)}function Re(e,a){let r=new e.Group,P=ge(e,"Plate"),B=new e.Vector3(0,1,0),F=new e.MeshLambertMaterial,S=new e.Object3D,G=new e.Vector3,z=([t,O],[D,q],o,m)=>{let j=a.toLocal(t,O),u=a.toLocal(D,q),A=[];function de(ue,le,se,he,te,me,pe,ve=0){S.position.set(le,se,he),S.rotation.set(0,0,ve),S.scale.set(te,me,pe),S.updateMatrix(),A.push([S.matrix.clone(),ue])}function fe(ue,le,se,he,te,me,pe,ve){G.set(te-le,me-se,pe-he),S.position.set((le+te)/2,(se+me)/2,(he+pe)/2),S.scale.set(ve,G.length(),ve),S.quaternion.setFromUnitVectors(B,G.normalize()),S.updateMatrix(),A.push([S.matrix.clone(),ue])}m(de,fe,Math.hypot(u.x-j.x,u.z-j.z));let ee=new e.InstancedMesh(P,F,A.length),ke=new e.Color;A.forEach(([ue,le],se)=>{ee.setMatrixAt(se,ue),ee.setColorAt(se,ke.setHex(le))}),ee.position.set(j.x,0,j.z),ee.rotation.y=Math.atan2(j.z-u.z,u.x-j.x),ee.name=o,r.add(ee)},I=11775906,R=14933194,f=4476757,Q=3368050,K=15185725;function Y(t,O){t(9275776,O/2,1.2,22,O,4.3,44),t(I,O/2,3.44,1.4,O,.24,2.8);for(let D=8;D<O-3;D+=17)t(3290934,D,1.6,-.3,1.98,2.55,.76),t(K,D,3.86,1,.5,.6,.5),t(f,D,4.19,1,.89,.18,.48),t(R,D,3.38,8,6,.035,.16);for(let D=22;D<O-10;D+=80)t(f,D,10,4,.24,13.6,.24),t(12760736,D,16.72,4,2.6,.4,.5)}z([115.742507,-32.052302],[115.750789,-32.044006],"Victoria Quay",(t,O,D)=>{Y(t,D);let q=713,o=26.3;t(8095103,q,6,o,272,6,25),t(R,q,9.25,o-2,273,1.6,31),t(Q,q,13.1,o,272,6.2,27),t(1920092,q,10,o-17,272,1.12,.18),t(R,q,10.6,o-17,273,.16,.27);for(let m=-136;m<=136&&(t(R,q+m,6,o-16,.76,5,.76),t(R,q+m,13.3,o-13.6,.46,7.5,1.1),t(I,q+m,13.1,o-17,.21,6.8,.2),m!==136);m+=8)t(5661540,q+m+4,6,o-12.6,6,4.3,.2),t(R,q+m+4,13.1,o-13.6,.19,6.1,.23),t(12765381,q+m+2,16.86,o-1,4.1,.67,32,.21),t(R,q+m+6,16.86,o-1,4.1,.67,32,-.21);for(let m of[q-123,q-32,q+58,q+104]){t(R,m,16,o+6,9,6,9),t(8951185,m,19.2,o+6,10,.46,10),t(9938603,m+6,6.43,8,13.34,.56,3,.46);for(let j of[6.55,9.45])O(R,m,10.43,j,m+12,4.45,j,.13)}for(let[m,j]of[[53,90],[209,133]]){t(12037004,m,8.7,28,j,11,30);for(let u of[-1,1])for(let A=0;A<8;A++)t(8885398,m,17.2-A*.34,28+u*(A+.5)*1.96,j+1,.55,2);for(let u=-j/2+6;u<j/2-4;u+=12)t(6774355,m+u,7.4,12.91,8,7.8,.3),t(R,m+u,12.28,12,10,.32,3)}}),z([115.748613,-32.04023],[115.739806,-32.049152],"North Quay",(t,O,D)=>{Y(t,D),t(9014666,D/2,2.07,102,D-60,2.4,116);let q=[11098938,3301509,4425085,14929041,11222834,3231836,9665892,11580850];for(let o=0;o<84;o++)for(let m=0;m<8;m++){if(o%12===11||(o+4*m)%17===0)continue;let j=65+13.7*o,u=56+10.5*m;for(let A=0;A<1+(m*7+o*3+Math.floor(o/4))%4;A++)t(q[(7*o+5*m+A)%8],j,4.62+A*2.65,u,12.1,2.59,7.25)}for(let o of[95,264,339,561,683,897,1120]){for(let j of[-1,1]){let u=o+j*8.5;for(let A of[5,34])t(f,u,5.1,A,11,3.5,3),O(13393989,u,5.5,A,u,37,15+(A-15)*.72,2.6);O(13393989,u,36,7,u,62,12,1.3),O(13393989,u,62,12,u,36,29,1.2),O(f,u,62,12,u,37,-49,.3),O(f,u,62,12,u,37,-20,.27),O(f,u,62,12,u,37,51,.3),t(13393989,u,36,1,1.5,2.8,109),t(13393989,u,39,1,.66,.67,109);for(let A=-51;A<54;A+=6)O(13393989,u,37,A,u,39,A+5,.42)}t(13393989,o,62,12,19,1.4,1.8),t(13393989,o,35,26,19,2.5,3.6),t(R,o,40,40,19,7,16),t(Q,o,40,31.9,15,1.7,.6),t(K,o,33,-18,15,2.1,7);for(let j of[-1,1])t(f,o+j*5,27,-18,.18,12,.18);t(K,o,21,-18,13,.76,3)}});for(let[t,O,D]of[["North Mole",[115.7245,-32.0539],[115.727566,-32.05364]],["North Mole \xB7 inner",[115.728685,-32.053532],[115.733773,-32.05315]],["South Mole",[115.7325,-32.0559],[115.73384,-32.055782]],["South Mole \xB7 inner",[115.73384,-32.055782],[115.7359,-32.055947]],["South Mole \xB7 base",[115.7359,-32.055947],[115.73736,-32.05621]]])z(O,D,t,(q,o,m)=>{q(7828844,m/2,1,0,m,3,6);for(let j=4;j<m-3;j+=4)for(let u of[-1,1]){let A=Math.sin(j*17+u);q(A>.4?10787721:8814444,j,1,u*4,4.6,2.45+A*.65,3+A,A*.45)}});return r}var je=Math.PI*2,Ae=e=>Math.max(0,Math.min(e,1));function Z(e,a=0){let r=Math.sin(e*12.9898+a*78.233)*43758.5453;return r-Math.floor(r)}function Qe(e,a){let r=document.createElement("canvas");r.width=1024,r.height=682;let P=r.getContext("2d"),B=e.geometry,F=B.attributes.position,S=B.index;P.fillStyle="white",P.scale(r.width/1536,r.height/1024),P.translate(888,512);let G=I=>S?S.getX(I):I;for(let I=0;I<(S?.count??F.count);I+=3){let R=G(I),f=G(I+1),Q=G(I+2),K=F.getX(R),Y=F.getZ(R),t=F.getX(f),O=F.getZ(f),D=F.getX(Q),q=F.getZ(Q);Math.abs((t-K)*(q-Y)-(O-Y)*(D-K))<.14||(P.beginPath(),P.moveTo(K,Y),P.lineTo(t,O),P.lineTo(D,q),P.fill())}let z=new a.CanvasTexture(r);return z.flipY=!1,z}function He(e,a,r,P,B){let F=e.geometry.attributes.position,S=e.geometry.attributes.normal,G=new Map,z=f=>[F.getX(f),F.getY(f),F.getZ(f)].join(",");for(let f=0;f<F.count;f++){if(Math.abs(S.getY(f))<.2)continue;let Q=z(f),K=G.get(Q)||new a.Vector3;K.add(new a.Vector3().fromBufferAttribute(S,f)),G.set(Q,K)}for(let f=0;f<F.count;f++){let Q=G.get(z(f));Q&&Math.abs(S.getY(f))>.2&&Q.lengthSq()>1e-8&&S.setXYZ(f,...Q.normalize().toArray())}let I=e.material=e.material.clone(),R=Qe(r,a);I.customProgramCacheKey=()=>"polar-terrain-3",I.onBeforeCompile=f=>{Object.assign(f.uniforms,P),f.uniforms.contactMask={value:R},f.uniforms.snowPrint={value:B?.atlas??null},f.uniforms.snowReady={value:B?1:0},f.vertexShader=`varying vec3 fieldPos;
`+f.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
fieldPos = position;`),f.fragmentShader=`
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
    `+f.fragmentShader.replace("#include <color_fragment>",`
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
      }`)}}async function Ke(e,{scene:a,readPack:r,decode:P,loadSurface:B,surfaceForms:F}){let[S,G]=await Promise.all([F?.("ice"),F?.("land"),typeof PIER_GLB>"u"?null:Ve(()=>P(PIER_GLB,r))]),z=new e.Group;z.name="Polar expedition",a.add(z);let I=B(),R={},f={};function Q(s,c){s.started||(s.started=!0,P(c,r).then(v=>{let V=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide});v.traverse(y=>{y.isMesh&&(y.geometry.computeVertexNormals(),y.material.dispose(),y.material=V,y.castShadow=s===R,y.receiveShadow=!1,y.name==="Rock_and_snow"&&He(y,e,v.getObjectByName("Syowa_research_station"),I,G))}),s.model=v}).catch(v=>{s.error=!0,console.warn("Polar model",v)}))}function K(s){return s.started&&!s.model&&!s.error}function Y(s,c=0,v=0,V=0){let y=new e.Group;return s.add(y),y.position.set(c,v,V),y}let t=(s,c,v)=>new e.Vector3(s,c,v),O=ge(e,"Cabinet"),D=ge(e,"Globe",.5,.5,.5),q=new Map;function o(s,c,v,V,y,w,M,b,E=O){q.has(c)||q.set(c,new e.MeshLambertMaterial({color:c}));let k=new e.Mesh(E,q.get(c));return k.position.set(v,V,y),k.scale.set(w,M,b),s.add(k),k}let m=15135221,j=16012060,u=1649977,A=6849166,de=1460066,fe=Y(z),ee=Y(fe);function ke(s,c){let v=[],V=[],y=(E,k,C,i,x)=>{v.push(...E,...k,...C);let n=new e.Color(i).multiplyScalar(x);for(let d=0;d<3;d++)V.push(n.r,n.g,n.b)},M;for(let[E,[k,C,i]]of[[-.3,1,3701143],[.04,1,5815504],[.14,.94,9360871],[.78,.83,13099755],[.93,.8,14283770],[1,.68,16120831],[1.02,.38,15332603],[1.01,.01,15530239]].entries()){let x=[];for(let n=0;n<37;n++){let d=je*n/37,_=Z(n,s),oe=C*(.82+_*.13+.12*Math.sin(3*d+s)+Z(n*12,s+E)*.07),J=c?1+.025*Math.sin(3*d)+_*.022:1+.36*Math.cos(3*d)+.14*Math.sin(9*d+s)+_*.16;x.push([oe*Math.cos(d),k*J,oe*Math.sin(d)])}if(M)for(let n=0;n<37;n++){let d=(n+1)%37,_=E>4?.98:.79+.21*Z(n,s);y(M[n],x[n],x[d],i,_),y(M[n],x[d],M[d],i,_)}M=x}let b=new e.BufferGeometry;return b.setAttribute("position",new e.Float32BufferAttribute(v,3)),b.setAttribute("color",new e.Float32BufferAttribute(V,3)),b.computeVertexNormals(),b}let ue=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide,flatShading:!0}),le=Array.from({length:5},(s,c)=>S?.meshes["Berg"+c]??ke(c+1,c%2===0));for(let s=0;s<32;s++){let c=new e.Mesh(le[s%5],ue);ee.add(c);let v=s===0?178:40+Z(s,12)*350;c.scale.set(v,28+Z(s,14)*64,v*.73),c.rotation.y=s*.47}let se="";function he(s){let c=Math.floor(s.x/3e3),v=Math.floor(s.z/3e3),V=c+","+v;if(se===V)return;se=V;let y=0;for(let w=c-2;w<=c+2;w++)for(let M=v-2;M<=v+2;M++){let b=ee.children[y++];b.position.set((w+.5+Z(w,M)*.65)*3e3,0,(M+.5+Z(M,w)*.65)*3e3),b.visible=Math.hypot(s.x-b.position.x,s.z-b.position.z)>500}for(;y<ee.children.length;y++)ee.children[y].visible=!1}let te=Y(fe);function me(){let s=Y(fe),c={...I,base:{value:new e.Vector2},nose:{value:new e.Vector2},dir:{value:new e.Vector2},pack:{value:0},day:{value:1},haze:{value:2e-4},sky:{value:a.fog.color}},v=new e.Mesh(S?.meshes.FastIce??new e.PlaneGeometry(22e3,22e3),new e.ShaderMaterial({uniforms:c,side:e.DoubleSide,vertexShader:`
        varying vec2 p; varying vec3 eyeVector;
        void main(){
          p=vec2(position.x,-position.y);
          vec4 a=modelViewMatrix * vec4(position,1.);
          eyeVector=a.xyz; gl_Position=projectionMatrix*a;
        }`,fragmentShader:`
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
        }`}));v.rotation.x=-Math.PI/2,s.add(v),v.receiveShadow=!1;let V=new e.Object3D,y=new e.Color,w=new e.InstancedMesh(S?.meshes.Brash??new e.DodecahedronGeometry(1,0),new e.MeshLambertMaterial({color:16777215,flatShading:!0}),2600);w.frustumCulled=!1,w.receiveShadow=!0,s.add(w);let M=new e.BufferGeometry,b=new Float32Array(3*2200);M.setAttribute("position",new e.BufferAttribute(b,3));let E=new e.Points(M,new e.PointsMaterial({size:.089,color:15990015,transparent:!0,opacity:.82,depthWrite:!1}));E.frustumCulled=!1,s.add(E);function k(C,i,x,n,d){if(s.visible=x.thickness>.02||x.blizzard,!s.visible)return;let _=x.iceExtent?Ae((x.iceExtent-2e6)/16e6):.5,oe=Ae(x.thickness/1.1+Math.min(.16,x.thickness)*(.7*_-.35));if(w.visible=v.visible=x.thickness>.02,E.visible=!!x.blizzard,E.visible){E.position.copy(d.position);for(let h=0;h<b.length;h+=3)b[h]=(Z(h)*100+C.time*28)%100-50,b[h+1]=32-(Z(h+1)*64+C.time*4.3)%64,b[h+2]=(Z(h+2)*100+C.time*7)%100-50;M.attributes.position.needsUpdate=!0}let J=x.manualRam&&x.ramCount<x.ramTotal?x.manualRam:null,U=J?J.fx:Math.sin(i.heading),$=J?J.fz:-Math.cos(i.heading),ne=J?Math.min(1200,J.gap/J.scale):x.autoRam?Math.max(0,x.autoRam.start-x.at):0,we=.21+Math.min(x.thickness,2.5)*.19,re=Math.round(i.x/512)*512,ie=Math.round(i.z/512)*512;v.position.set(re,we,ie),c.base.value.set(re,ie+1e6),c.nose.value.set(i.x-re+(62+ne)*U,i.z-ie+(62+ne)*$),c.dir.value.set(U,$),c.pack.value=oe,c.day.value=n,c.haze.value=a.fog.density,w.position.set(re,0,ie);let l=0;function p(h,N,W,X,T,ae,ce){V.position.set(h-re,N,W-ie),V.scale.set(X,T,X*(.55+Z(ce)*.63)),V.rotation.set(.1*ae,ce*.79,.09*ae),V.updateMatrix(),w.setMatrixAt(l,V.matrix),w.setColorAt(l++,y.setHex(ce%3?14873082:11392486).multiplyScalar(.86+.15*Z(ce,12)))}let g=Math.floor(i.x/19),L=Math.floor(i.z/19);for(let h=g-21;h<=g+21;h++)for(let N=L-21;N<=L+21;N++){let W=h*233+N,X=Math.sin(h*.43+Math.cos(N*.21))+Math.cos(N*.5+h*.12);if(Z(h,N)>Math.min(1,oe*1.6)||oe>.8&&X<1.37)continue;let T=(h+Z(W,21))*19,ae=(N+Z(W,6))*19,ce=(T-i.x)*$-(ae-i.z)*U;if((T-i.x)*U+(ae-i.z)*$<70+ne&&Math.abs(ce)<25)continue;let xe=Z(W,38);p(T,we*.56,ae,(1+xe*5)*(1.5-oe),.33+xe*.65,xe,W)}for(let h=0;h<370;h++){let N=Z(h,21)*(240+ne)-64-ne,W=Z(h,1),X=Z(h,15),T=(h%2?1:-1)*(12+8*W+(N>69?-12*W:0)),ae=x.ramState==="crush"?Math.max(0,1-Math.abs(N+57)/14)*Math.sin(x.ramProgress*Math.PI):0;p(i.x-$*T-U*N,.17+X*.22+ae*X*1.2,i.z+U*T-$*N,.68+X*2.8,.27+.62*W,3*W+ae*4,h)}w.count=l,w.instanceMatrix.needsUpdate=w.instanceColor.needsUpdate=!0}return k}function pe(){let s=Y(te,1000.1,0,0),c=[t(-14,7,7),t(-18,2,8),t(-25,.82,9),t(-120,.82,15),t(-216,.82,23)],v=f.model.getObjectByName("Rock_and_snow"),V=new e.Raycaster;for(let n=-224;n>=-490;n-=5){let d=23-44*(n+224)/266;V.set(t(n+1000.1,85,d),t(0,-1,0));let _=V.intersectObject(v,!1)[0];c.push(t(n,_?_.point.y+.39:.82,d))}let y=new e.CatmullRomCurve3(c),w=new e.InstancedMesh(Fe(e,"Cable",.22,.22,1),new e.MeshLambertMaterial({color:u}),120),M=y.getSpacedPoints(120),b=new e.Object3D,E=t(0,1,0);for(let n=0;n<120;n++){let d=M[n],_=M[n+1];b.position.lerpVectors(d,_,.5),b.quaternion.setFromUnitVectors(E,t(0,0,0).subVectors(_,d).normalize()),b.scale.y=d.distanceTo(_)+.03,b.updateMatrix(),w.setMatrixAt(n,b.matrix)}w.computeBoundingSphere(),s.add(w);let k=[];for(let n=1;n<=11;n++){let d=y.getPointAt(n/26),_=Y(s,d.x,d.y,d.z);o(_,u,0,.7,0,.085,1.9,.085),o(_,j,.57,1.36,0,1.16,.66,.08),k.push(_)}let C=Y(s);for(let n of[-1,1]){o(C,u,0,.79,n*1.09,6.9,1.11,.86);for(let d=0;d<5;d++)o(C,A,2.6-d*1.32,.82,n*1.51,.91,.92,.16,D);o(C,j,0,1.5,n*1.09,7,.18,1),o(C,de,-1.8,2.92,n*1.37,2.38,.93,.13),o(C,A,9,.54,n*1.22,8.77,.35,.5)}o(C,j,-1.7,2.59,0,3.28,2.21,2.67),o(C,m,-1.7,3.81,0,3.5,.17,2.91),o(C,de,-3.39,2.97,0,.19,.87,2.27),o(C,j,1.32,1.98,0,2.79,1.3,2.46),o(C,u,4.51,.87,0,3.1,.15,.18),o(C,A,9,.82,0,8,.22,3),o(C,14394946,9,2.1,0,6.1,2.53,2.44);for(let n=0;n<2;n++)o(C,u,7+n*4,2.12,0,.12,2.61,2.5);let i=Y(s);o(i,j,0,0,0,14,4.6,4.4,D),o(i,de,-4.62,.29,0,5.91,3.59,3.73,D),o(i,j,8,.82,0,11,1.12,1.36),o(i,m,12,2.72,0,1.74,4.64,.21).rotation.z=-.23,o(i,m,9,1.01,0,2.11,.16,5.3),o(i,u,0,2.07,0,.22,2.43,.22);for(let n of[-1,1]){o(i,m,0,.16,n*2.04,5.16,1.51,.31);for(let d=0;d<3;d++)o(i,de,d*1.53-1.78,.37,n*2.22,1.06,1,.21);o(i,u,-.61,-2.02,n*1.38,1.1,1.1,.68,D)}let x=Y(i,0,3.32,0);for(let n=0;n<3;n++)o(x,u,0,0,0,17,.08,.32).rotation.y=n*Math.PI/3;return o(i,u,0,-9,0,.09,15,.09),o(i,16428854,0,-17,0,3.61,2.3,2.18),(n,d)=>{if(s.visible=n.moored&&n.hose>0,!s.visible)return;w.count=Math.min(120,Math.floor(n.hose*120)),k.forEach(($,ne)=>$.visible=n.hose>(ne+1)/26);let _=d%150/150,oe=(1-Math.cos(_*je))/2;C.position.set(-45-153*oe,.51,-6-11*oe),C.rotation.y=_<.5?-.07:Math.PI-.07;let J=d%211/211,U=(1-Math.cos(je*J))/2;i.position.set(-31-1715*U,38+U*35+Math.sin(Math.PI*U)*101,34+343*U),i.rotation.y=J<.5?.19:Math.PI+.19,x.rotation.y=d*16}}function ve(s,c){let v=[],V=[],y=[],w=(E,k,C,i)=>(V.push(i.r,i.g,i.b),v.push(E,k,C),v.length/3-1),M=new e.Color(14083055);for(let E of s.polygons){let J=function(l,p){let g=1e8;for(let X of oe){let T=l-X.x,ae=p-X.y,ce=Ae((T*X.dx+ae*X.dy)*X.inv),Se=T-ce*X.dx,xe=ae-ce*X.dy;g=Math.min(g,Se*Se+xe*xe)}let L=Math.sin(l*.017+p*.012)+.52*Math.cos(p*.033-l*.011)+.28*Math.sin(l*.061+p*.022),h=x?74:33,N=(x?5:1.23)+L*.32,W=Math.sqrt(g);return N+Math.min(1,W/35)*L*1.7+h*(1-Math.exp(-W*.225/h))*(.85+.16*Math.cos(l*.013+p*.007))},we=function(l,p){let g=Math.min(l,p)*65536+Math.max(l,p);if(ne.has(g))return ne.get(g);let L=U[l].clone().lerp(U[p],.5),h=U.push(L)-1;return $.push(w(L.x,J(L.x,L.y),L.y,M)),ne.set(g,h),h},re=function(l,p,g){let L=U[l].distanceToSquared(U[p]),h=U[p].distanceToSquared(U[g]),N=U[g].distanceToSquared(U[l]),W=Math.max(L,h,N);if(W<=d*d){y.push($[l],$[g],$[p]);return}W===h?[l,p,g]=[p,g,l]:W===N&&([l,p,g]=[g,l,p]);let X=we(l,p);re(l,X,g),re(X,p,g)},ie=function(l,p){let g=U[l],L=U[p];if(g.distanceToSquared(L)>d*d){let T=we(l,p);ie(l,T),ie(T,p);return}let h=w(g.x,v[$[l]*3+1],g.y,_),N=w(L.x,v[$[p]*3+1],L.y,_),W=w(g.x,-2,g.y,_),X=w(L.x,-2,L.y,_);y.push(h,N,W,W,N,X)};if(E.length<3||Math.abs(E[0][0]-c.x)>3e4||Math.abs(E[0][1]-c.z)>3e4)continue;let k=E.map(([l,p])=>new e.Vector2(l-c.x,p-c.z)),C=!1;for(let l=0,p=k.length-1;l<k.length;p=l++){let g=k[l],L=k[p];g.y>0!=L.y>0&&g.x<g.y*(L.x-g.x)/(L.y-g.y)&&(C=!C)}if(C)continue;let i=e.ShapeUtils.triangulateShape(k,[]),x=k.some(l=>l.x>1e4),n=new e.Box2().setFromPoints(k).getSize(new e.Vector2),d=Math.max(13,n.length()/34),_=x?new e.Color(10406108):new e.Color(7564133),oe=k.map(({x:l,y:p},g)=>{let L=k[(g+1)%k.length],h=L.x-l,N=L.y-p;return{x:l,y:p,dx:h,dy:N,inv:1/Math.max(.001,h*h+N*N)}}),U=k.slice(),$=k.map(({x:l,y:p})=>w(l,J(l,p),p,M)),ne=new Map;for(let l of i)re(...l);for(let l=0;l<k.length;l++)ie(l,(l+1)%k.length)}let b=new e.BufferGeometry;b.setIndex(y),b.setAttribute("position",new e.Float32BufferAttribute(v,3)),b.setAttribute("color",new e.Float32BufferAttribute(V,3)),b.computeVertexNormals(),te.add(new e.Mesh(b,f.model.getObjectByName("Rock_and_snow").material))}let Ce,Pe,ye;function De(s,c,v,V,y,w){let M=s.syowa;if(z.visible=s.mode==="syowa"&&!!M&&!y,(z.visible||s.cover)&&c.spec.appearance==="icebreaker"&&V){if(Q(R,be),R.model&&R.model.parent!==V){for(let i of V.children)i.visible=!1;V.add(R.model)}if(!z.visible)return!!K(R)}if(!z.visible)return!1;let b=s.west.geography,E=b.toLocal,k=E(115.746,-32.045),C=Math.hypot(c.x-k.x,c.z-k.z)<12500;if(C&&!ye&&(ye=Re(e,b),z.add(ye)),ye&&(ye.visible=C),c.spec.appearance==="icebreaker"&&V){let i=M.ramState==="crush"?Math.sin(Math.PI*Math.min(1,M.ramProgress*2)):0;V.rotation.x+=M.slam*.084+i*.044,V.position.y+=M.slam*1.4+i*.8}if(fe.visible=!!M.leg&&["iceberg","ice","ramming","arrival","moored"].includes(M.phase),fe.visible){let i=E(39.59,-69.005),x=Math.hypot(c.x-i.x,c.z-i.z);te.visible=x<12500,te.visible&&(Q(f,Me),te.position.set(i.x,0,i.z),!Pe&&f.model&&(ve(b,i),Pe=pe()),Pe?.(M,s.time),f.model&&f.model.parent!==te&&te.add(f.model)),Ce??=me(),Ce(s,c,M,w,v),ee.visible=x>11e3,ee.visible&&he(c)}return!!(K(R)||K(f))}return{update:De}}

})();return module.exports.polarScene(T,ctx)};