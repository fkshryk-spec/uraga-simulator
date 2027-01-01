document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var ze=Object.defineProperty;var Ie=Object.getOwnPropertyDescriptor;var _e=Object.getOwnPropertyNames;var Ge=Object.prototype.hasOwnProperty;var Le=(e,o)=>{for(var r in o)ze(e,r,{get:o[r],enumerable:!0})},Ne=(e,o,r,S)=>{if(o&&typeof o=="object"||typeof o=="function")for(let B of _e(o))!Ge.call(e,B)&&B!==r&&ze(e,B,{get:()=>o[B],enumerable:!(S=Ie(o,B))||S.enumerable});return e};var Oe=e=>Ne(ze({},"__esModule",{value:!0}),e);var Je={};Le(Je,{polarScene:()=>Ke});module.exports=Oe(Je);var Me={file:"areas/polar-syowa-2c6991ecf03c389b.js",integrity:"sha384-LGmR7PA8OJvBWIGrRSOjpC7pwGBWnSopzFLEMCAvbtvVxqyL4AsgfuNT3ckcXsy1"};var be={file:"areas/polar-icebreaker-78b8ecf3c115ec0a.js",integrity:"sha384-eLjs88EV7AocZgyFj8cYOXTb5Vs1g7h3ASL+71BuVk5x0s7n4nAkp8SO6FhKtWZo"};var Ue=`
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
`;function Be(e){let o=e.onBeforeCompile;return e.onBeforeCompile=function(r,...S){o?.call(this,r,...S),r.vertexShader=`varying vec3 jettyP;
`+r.vertexShader.replace("#include <project_vertex>",`
      vec4 quayObject=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      quayObject=instanceMatrix*quayObject;
      #endif
      jettyP=(modelMatrix*quayObject).xyz;
      #include <project_vertex>
    `),r.fragmentShader=`varying vec3 jettyP;
`+Ue+r.fragmentShader.replace("#include <color_fragment>",`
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
    `)},e}var Xe=Symbol.for("uraga.pier.v1"),H=globalThis[Xe]??={parts:new Map,waiting:[],sites:[]};function Ye(e){e.updateMatrixWorld(!0),e.traverse(o=>{if(!o.isMesh)return;let r=o.geometry.applyMatrix4(o.matrixWorld);r.name=o.name,r.userData.blender=o.name,H.parts.set(o.name,r),o.material.dispose()});for(let o of H.waiting.splice(0)){let r=o.ref.deref();r&&Fe(r,o)}for(let o of H.sites.splice(0)){let r=o.ref.deref();r&&!r.userData.closed&&Ze(r,o.rows,o.T)}}function Ve(e){return H.promise||(H.promise=e().then(Ye).catch(o=>{H.promise=null,console.warn("Pier models",o)})),H.promise}function Fe(e,o){let{name:r,x:S,y:B,z:R,top:z}=o,I=H.parts.get(r);if(!I)return;let F=e.getAttribute("plantPhase");e.dispose(),e.copy(I),F&&e.setAttribute("plantPhase",F),e.userData={blender:r};let G=e.attributes.position;if(z!=null){for(let g=0;g<G.count;g++){let c=R+(z-R)*(G.getY(g)+.5);G.setXYZ(g,G.getX(g)*c,G.getY(g)*B,G.getZ(g)*c)}e.computeVertexNormals()}else e.scale(S,B,R);e.computeBoundingBox(),e.computeBoundingSphere()}function ge(e,o,r=1,S=1,B=1,R){let z={name:o,x:r,y:S,z:B,top:R};if(H.parts.has(o)){let F=new e.BufferGeometry;return Fe(F,z),F}let I=R!=null?new e.CylinderGeometry(R,B,S,o==="Cable"?6:16):o==="Masonry"?new e.BoxGeometry(r,S,B,2,1,2):o==="Dome"||o==="Globe"||o==="Canopy"||o==="Grove"||o==="Basalt"||o==="Rock"?new e.SphereGeometry(r,14,10,0,Math.PI*2,0,o==="Dome"?Math.PI/2:Math.PI):new e.BoxGeometry(r,S,B);if(["Grove","Basalt","Revetment","WaveArmour"].includes(o)){let F=new Float32Array(I.attributes.position.count*3).fill(1);I.setAttribute("color",new e.Float32BufferAttribute(F,3))}return globalThis.document&&typeof WeakRef<"u"&&!H.parts.size&&(H.waiting.length>2500&&(H.waiting=H.waiting.filter(F=>F.ref.deref())),H.waiting.push({...z,ref:new WeakRef(I)})),I}var qe=(e,o,r,S,B)=>ge(e,o,1,B,S,r);function Ze(e,o,r){if(!o.size)return;if(!H.parts.size){globalThis.document&&typeof WeakRef<"u"&&H.sites.push({ref:new WeakRef(e),rows:o,T:r});return}let S=Be(new r.MeshLambertMaterial({vertexColors:!0,side:r.DoubleSide}));e.userData.pierMaterial=S;for(let[B,R]of o){let z=H.parts.get(B);if(!z)continue;let I=new r.InstancedMesh(z.clone(),S,R.length);I.name="Pier \xB7 "+B,I.castShadow=!0,I.receiveShadow=!0,I.layers.enable(12),R.forEach(([F,G,g,c,Q],K)=>{I.setMatrixAt(K,F);let Y=new r.Matrix4().makeScale(1e-4,1e-4,1e-4).setPosition(0,-100,0);for(let t=G;t<g;t++)e.userData.blocks.setMatrixAt(t,Y);for(let t=c;t<Q;t++)e.userData.drums.setMatrixAt(t,Y)}),e.add(I)}for(let B of[e.userData.blocks,e.userData.drums])B&&(B.instanceMatrix.needsUpdate=!0)}function Re(e,o){let r=new e.Group,S=ge(e,"Plate"),B=new e.Vector3(0,1,0),R=new e.MeshLambertMaterial,z=new e.Object3D,I=new e.Vector3,F=([t,O],[D,q],a,p)=>{let j=o.toLocal(t,O),u=o.toLocal(D,q),A=[];function de(ue,le,se,he,te,pe,me,ve=0){z.position.set(le,se,he),z.rotation.set(0,0,ve),z.scale.set(te,pe,me),z.updateMatrix(),A.push([z.matrix.clone(),ue])}function fe(ue,le,se,he,te,pe,me,ve){I.set(te-le,pe-se,me-he),z.position.set((le+te)/2,(se+pe)/2,(he+me)/2),z.scale.set(ve,I.length(),ve),z.quaternion.setFromUnitVectors(B,I.normalize()),z.updateMatrix(),A.push([z.matrix.clone(),ue])}p(de,fe,Math.hypot(u.x-j.x,u.z-j.z));let ee=new e.InstancedMesh(S,R,A.length),Pe=new e.Color;A.forEach(([ue,le],se)=>{ee.setMatrixAt(se,ue),ee.setColorAt(se,Pe.setHex(le))}),ee.position.set(j.x,0,j.z),ee.rotation.y=Math.atan2(j.z-u.z,u.x-j.x),ee.name=a,r.add(ee)},G=11775906,g=14933194,c=4476757,Q=3368050,K=15185725;function Y(t,O){t(9275776,O/2,1.2,22,O,4.3,44),t(G,O/2,3.44,1.4,O,.24,2.8);for(let D=8;D<O-3;D+=17)t(3290934,D,1.6,-.3,1.98,2.55,.76),t(K,D,3.86,1,.5,.6,.5),t(c,D,4.19,1,.89,.18,.48),t(g,D,3.38,8,6,.035,.16);for(let D=22;D<O-10;D+=80)t(c,D,10,4,.24,13.6,.24),t(12760736,D,16.72,4,2.6,.4,.5)}F([115.742507,-32.052302],[115.750789,-32.044006],"Victoria Quay",(t,O,D)=>{Y(t,D);let q=713,a=26.3;t(8095103,q,6,a,272,6,25),t(g,q,9.25,a-2,273,1.6,31),t(Q,q,13.1,a,272,6.2,27),t(1920092,q,10,a-17,272,1.12,.18),t(g,q,10.6,a-17,273,.16,.27);for(let p=-136;p<=136&&(t(g,q+p,6,a-16,.76,5,.76),t(g,q+p,13.3,a-13.6,.46,7.5,1.1),t(G,q+p,13.1,a-17,.21,6.8,.2),p!==136);p+=8)t(5661540,q+p+4,6,a-12.6,6,4.3,.2),t(g,q+p+4,13.1,a-13.6,.19,6.1,.23),t(12765381,q+p+2,16.86,a-1,4.1,.67,32,.21),t(g,q+p+6,16.86,a-1,4.1,.67,32,-.21);for(let p of[q-123,q-32,q+58,q+104]){t(g,p,16,a+6,9,6,9),t(8951185,p,19.2,a+6,10,.46,10),t(9938603,p+6,6.43,8,13.34,.56,3,.46);for(let j of[6.55,9.45])O(g,p,10.43,j,p+12,4.45,j,.13)}for(let[p,j]of[[53,90],[209,133]]){t(12037004,p,8.7,28,j,11,30);for(let u of[-1,1])for(let A=0;A<8;A++)t(8885398,p,17.2-A*.34,28+u*(A+.5)*1.96,j+1,.55,2);for(let u=-j/2+6;u<j/2-4;u+=12)t(6774355,p+u,7.4,12.91,8,7.8,.3),t(g,p+u,12.28,12,10,.32,3)}}),F([115.748613,-32.04023],[115.739806,-32.049152],"North Quay",(t,O,D)=>{Y(t,D),t(9014666,D/2,2.07,102,D-60,2.4,116);let q=[11098938,3301509,4425085,14929041,11222834,3231836,9665892,11580850];for(let a=0;a<84;a++)for(let p=0;p<8;p++){if(a%12===11||(a+4*p)%17===0)continue;let j=65+13.7*a,u=56+10.5*p;for(let A=0;A<1+(p*7+a*3+Math.floor(a/4))%4;A++)t(q[(7*a+5*p+A)%8],j,4.62+A*2.65,u,12.1,2.59,7.25)}for(let a of[95,264,339,561,683,897,1120]){for(let j of[-1,1]){let u=a+j*8.5;for(let A of[5,34])t(c,u,5.1,A,11,3.5,3),O(13393989,u,5.5,A,u,37,15+(A-15)*.72,2.6);O(13393989,u,36,7,u,62,12,1.3),O(13393989,u,62,12,u,36,29,1.2),O(c,u,62,12,u,37,-49,.3),O(c,u,62,12,u,37,-20,.27),O(c,u,62,12,u,37,51,.3),t(13393989,u,36,1,1.5,2.8,109),t(13393989,u,39,1,.66,.67,109);for(let A=-51;A<54;A+=6)O(13393989,u,37,A,u,39,A+5,.42)}t(13393989,a,62,12,19,1.4,1.8),t(13393989,a,35,26,19,2.5,3.6),t(g,a,40,40,19,7,16),t(Q,a,40,31.9,15,1.7,.6),t(K,a,33,-18,15,2.1,7);for(let j of[-1,1])t(c,a+j*5,27,-18,.18,12,.18);t(K,a,21,-18,13,.76,3)}});for(let[t,O,D]of[["North Mole",[115.7245,-32.0539],[115.727566,-32.05364]],["North Mole \xB7 inner",[115.728685,-32.053532],[115.733773,-32.05315]],["South Mole",[115.7325,-32.0559],[115.73384,-32.055782]],["South Mole \xB7 inner",[115.73384,-32.055782],[115.7359,-32.055947]],["South Mole \xB7 base",[115.7359,-32.055947],[115.73736,-32.05621]]])F(O,D,t,(q,a,p)=>{q(7828844,p/2,1,0,p,3,6);for(let j=4;j<p-3;j+=4)for(let u of[-1,1]){let A=Math.sin(j*17+u);q(A>.4?10787721:8814444,j,1,u*4,4.6,2.45+A*.65,3+A,A*.45)}});return r}var je=Math.PI*2,Ae=e=>Math.max(0,Math.min(e,1));function Z(e,o=0){let r=Math.sin(e*12.9898+o*78.233)*43758.5453;return r-Math.floor(r)}function Qe(e,o){let r=document.createElement("canvas");r.width=1024,r.height=682;let S=r.getContext("2d"),B=e.geometry,R=B.attributes.position,z=B.index;S.fillStyle="white",S.scale(r.width/1536,r.height/1024),S.translate(888,512);let I=G=>z?z.getX(G):G;for(let G=0;G<(z?.count??R.count);G+=3){let g=I(G),c=I(G+1),Q=I(G+2),K=R.getX(g),Y=R.getZ(g),t=R.getX(c),O=R.getZ(c),D=R.getX(Q),q=R.getZ(Q);Math.abs((t-K)*(q-Y)-(O-Y)*(D-K))<.14||(S.beginPath(),S.moveTo(K,Y),S.lineTo(t,O),S.lineTo(D,q),S.fill())}let F=new o.CanvasTexture(r);return F.flipY=!1,F}function He(e,o,r,S,B){let R=e.geometry.attributes.position,z=e.geometry.attributes.normal,I=new Map,F=c=>[R.getX(c),R.getY(c),R.getZ(c)].join(",");for(let c=0;c<R.count;c++){if(Math.abs(z.getY(c))<.2)continue;let Q=F(c),K=I.get(Q)||new o.Vector3;K.add(new o.Vector3().fromBufferAttribute(z,c)),I.set(Q,K)}for(let c=0;c<R.count;c++){let Q=I.get(F(c));Q&&Math.abs(z.getY(c))>.2&&Q.lengthSq()>1e-8&&z.setXYZ(c,...Q.normalize().toArray())}let G=e.material=e.material.clone(),g=Qe(r,o);G.customProgramCacheKey=()=>"polar-terrain-3",G.onBeforeCompile=c=>{Object.assign(c.uniforms,S),c.uniforms.contactMask={value:g},c.uniforms.snowPrint={value:B?.atlas??null},c.uniforms.snowReady={value:B?1:0},c.vertexShader=`varying vec3 fieldPos;
`+c.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
fieldPos = position;`),c.fragmentShader=`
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
    `+c.fragmentShader.replace("#include <color_fragment>",`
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
      }`)}}async function Ke(e,{scene:o,readPack:r,decode:S,loadSurface:B,surfaceForms:R}){let[z,I]=await Promise.all([R?.("ice"),R?.("land"),typeof PIER_GLB>"u"?null:Ve(()=>S(PIER_GLB,r))]),F=new e.Group;F.name="Polar expedition",o.add(F);let G=B(),g={},c={};function Q(s,l){s.started||(s.started=!0,S(l,r).then(v=>{let V=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide});v.traverse(w=>{w.isMesh&&(w.geometry.computeVertexNormals(),w.material.dispose(),w.material=V,w.castShadow=s===g,w.receiveShadow=!1,w.name==="Rock_and_snow"&&He(w,e,v.getObjectByName("Syowa_research_station"),G,I))}),s.model=v}).catch(v=>{s.error=!0,console.warn("Polar model",v)}))}function K(s){return s.started&&!s.model&&!s.error}function Y(s,l=0,v=0,V=0){let w=new e.Group;return s.add(w),w.position.set(l,v,V),w}let t=(s,l,v)=>new e.Vector3(s,l,v),O=ge(e,"Cabinet"),D=ge(e,"Globe",.5,.5,.5),q=new Map;function a(s,l,v,V,w,M,b,P,E=O){q.has(l)||q.set(l,new e.MeshLambertMaterial({color:l}));let k=new e.Mesh(E,q.get(l));return k.position.set(v,V,w),k.scale.set(M,b,P),s.add(k),k}let p=15135221,j=16012060,u=1649977,A=6849166,de=1460066,fe=Y(F),ee=Y(fe);function Pe(s,l){let v=[],V=[],w=(E,k,C,i,x)=>{v.push(...E,...k,...C);let n=new e.Color(i).multiplyScalar(x);for(let d=0;d<3;d++)V.push(n.r,n.g,n.b)},b;for(let[E,[k,C,i]]of[[-.3,1,3701143],[.04,1,5815504],[.14,.94,9360871],[.78,.83,13099755],[.93,.8,14283770],[1,.68,16120831],[1.02,.38,15332603],[1.01,.01,15530239]].entries()){let x=[];for(let n=0;n<37;n++){let d=je*n/37,_=Z(n,s),oe=C*(.82+_*.13+.12*Math.sin(3*d+s)+Z(n*12,s+E)*.07),J=l?1+.025*Math.sin(3*d)+_*.022:1+.36*Math.cos(3*d)+.14*Math.sin(9*d+s)+_*.16;x.push([oe*Math.cos(d),k*J,oe*Math.sin(d)])}if(b)for(let n=0;n<37;n++){let d=(n+1)%37,_=E>4?.98:.79+.21*Z(n,s);w(b[n],x[n],x[d],i,_),w(b[n],x[d],b[d],i,_)}b=x}let P=new e.BufferGeometry;return P.setAttribute("position",new e.Float32BufferAttribute(v,3)),P.setAttribute("color",new e.Float32BufferAttribute(V,3)),P.computeVertexNormals(),P}let ue=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide,flatShading:!0}),le=Array.from({length:5},(s,l)=>z?.meshes["Berg"+l]??Pe(l+1,l%2===0));for(let s=0;s<32;s++){let l=new e.Mesh(le[s%5],ue);ee.add(l);let v=s===0?178:40+Z(s,12)*350;l.scale.set(v,28+Z(s,14)*64,v*.73),l.rotation.y=s*.47}let se="";function he(s){let l=Math.floor(s.x/3e3),v=Math.floor(s.z/3e3),V=l+","+v;if(se===V)return;se=V;let w=0;for(let M=l-2;M<=l+2;M++)for(let b=v-2;b<=v+2;b++){let P=ee.children[w++];P.position.set((M+.5+Z(M,b)*.65)*3e3,0,(b+.5+Z(b,M)*.65)*3e3),P.visible=Math.hypot(s.x-P.position.x,s.z-P.position.z)>500}for(;w<ee.children.length;w++)ee.children[w].visible=!1}let te=Y(fe);function pe(){let s=Y(fe),l={...G,base:{value:new e.Vector2},nose:{value:new e.Vector2},dir:{value:new e.Vector2},pack:{value:0},day:{value:1},haze:{value:2e-4},sky:{value:o.fog.color}},v=new e.Mesh(z?.meshes.FastIce??new e.PlaneGeometry(22e3,22e3),new e.ShaderMaterial({uniforms:l,side:e.DoubleSide,vertexShader:`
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
        }`}));v.rotation.x=-Math.PI/2,s.add(v),v.receiveShadow=!1;let V=new e.Object3D,w=new e.Color,M=new e.InstancedMesh(z?.meshes.Brash??new e.DodecahedronGeometry(1,0),new e.MeshLambertMaterial({color:16777215,flatShading:!0}),2600);M.frustumCulled=!1,M.receiveShadow=!0,s.add(M);let b=new e.BufferGeometry,P=new Float32Array(3*2200);b.setAttribute("position",new e.BufferAttribute(P,3));let E=new e.Points(b,new e.PointsMaterial({size:.089,color:15990015,transparent:!0,opacity:.82,depthWrite:!1}));E.frustumCulled=!1,s.add(E);function k(C,i,x,n,d){if(s.visible=x.thickness>.02||x.blizzard,!s.visible)return;let _=x.iceExtent?Ae((x.iceExtent-2e6)/16e6):.5,oe=Ae(x.thickness/1.1+Math.min(.16,x.thickness)*(.7*_-.35));if(M.visible=v.visible=x.thickness>.02,E.visible=!!x.blizzard,E.visible){E.position.copy(d.position);for(let h=0;h<P.length;h+=3)P[h]=(Z(h)*100+C.time*28)%100-50,P[h+1]=32-(Z(h+1)*64+C.time*4.3)%64,P[h+2]=(Z(h+2)*100+C.time*7)%100-50;b.attributes.position.needsUpdate=!0}let J=x.manualRam&&x.ramCount<x.ramTotal?x.manualRam:null,W=J?J.fx:Math.sin(i.heading),$=J?J.fz:-Math.cos(i.heading),ne=J?Math.min(1200,J.gap/J.scale):x.autoRam?Math.max(0,x.autoRam.start-x.at):0,we=.21+Math.min(x.thickness,2.5)*.19,re=Math.round(i.x/512)*512,ie=Math.round(i.z/512)*512;v.position.set(re,we,ie),l.base.value.set(re,ie+1e6),l.nose.value.set(i.x-re+(62+ne)*W,i.z-ie+(62+ne)*$),l.dir.value.set(W,$),l.pack.value=oe,l.day.value=n,l.haze.value=o.fog.density,M.position.set(re,0,ie);let f=0;function m(h,N,U,X,T,ae,ce){V.position.set(h-re,N,U-ie),V.scale.set(X,T,X*(.55+Z(ce)*.63)),V.rotation.set(.1*ae,ce*.79,.09*ae),V.updateMatrix(),M.setMatrixAt(f,V.matrix),M.setColorAt(f++,w.setHex(ce%3?14873082:11392486).multiplyScalar(.86+.15*Z(ce,12)))}let y=Math.floor(i.x/19),L=Math.floor(i.z/19);for(let h=y-21;h<=y+21;h++)for(let N=L-21;N<=L+21;N++){let U=h*233+N,X=Math.sin(h*.43+Math.cos(N*.21))+Math.cos(N*.5+h*.12);if(Z(h,N)>Math.min(1,oe*1.6)||oe>.8&&X<1.37)continue;let T=(h+Z(U,21))*19,ae=(N+Z(U,6))*19,ce=(T-i.x)*$-(ae-i.z)*W;if((T-i.x)*W+(ae-i.z)*$<70+ne&&Math.abs(ce)<25)continue;let xe=Z(U,38);m(T,we*.56,ae,(1+xe*5)*(1.5-oe),.33+xe*.65,xe,U)}for(let h=0;h<370;h++){let N=Z(h,21)*(240+ne)-64-ne,U=Z(h,1),X=Z(h,15),T=(h%2?1:-1)*(12+8*U+(N>69?-12*U:0)),ae=x.ramState==="crush"?Math.max(0,1-Math.abs(N+57)/14)*Math.sin(x.ramProgress*Math.PI):0;m(i.x-$*T-W*N,.17+X*.22+ae*X*1.2,i.z+W*T-$*N,.68+X*2.8,.27+.62*U,3*U+ae*4,h)}M.count=f,M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=!0}return k}function me(){let s=Y(te,1000.1,0,0),l=[t(-14,7,7),t(-18,2,8),t(-25,.82,9),t(-120,.82,15),t(-216,.82,23)],v=c.model.getObjectByName("Rock_and_snow"),V=new e.Raycaster;for(let n=-224;n>=-490;n-=5){let d=23-44*(n+224)/266;V.set(t(n+1000.1,85,d),t(0,-1,0));let _=V.intersectObject(v,!1)[0];l.push(t(n,_?_.point.y+.39:.82,d))}let w=new e.CatmullRomCurve3(l),M=new e.InstancedMesh(qe(e,"Cable",.22,.22,1),new e.MeshLambertMaterial({color:u}),120),b=w.getSpacedPoints(120),P=new e.Object3D,E=t(0,1,0);for(let n=0;n<120;n++){let d=b[n],_=b[n+1];P.position.lerpVectors(d,_,.5),P.quaternion.setFromUnitVectors(E,t(0,0,0).subVectors(_,d).normalize()),P.scale.y=d.distanceTo(_)+.03,P.updateMatrix(),M.setMatrixAt(n,P.matrix)}M.computeBoundingSphere(),s.add(M);let k=[];for(let n=1;n<=11;n++){let d=w.getPointAt(n/26),_=Y(s,d.x,d.y,d.z);a(_,u,0,.7,0,.085,1.9,.085),a(_,j,.57,1.36,0,1.16,.66,.08),k.push(_)}let C=Y(s);for(let n of[-1,1]){a(C,u,0,.79,n*1.09,6.9,1.11,.86);for(let d=0;d<5;d++)a(C,A,2.6-d*1.32,.82,n*1.51,.91,.92,.16,D);a(C,j,0,1.5,n*1.09,7,.18,1),a(C,de,-1.8,2.92,n*1.37,2.38,.93,.13),a(C,A,9,.54,n*1.22,8.77,.35,.5)}a(C,j,-1.7,2.59,0,3.28,2.21,2.67),a(C,p,-1.7,3.81,0,3.5,.17,2.91),a(C,de,-3.39,2.97,0,.19,.87,2.27),a(C,j,1.32,1.98,0,2.79,1.3,2.46),a(C,u,4.51,.87,0,3.1,.15,.18),a(C,A,9,.82,0,8,.22,3),a(C,14394946,9,2.1,0,6.1,2.53,2.44);for(let n=0;n<2;n++)a(C,u,7+n*4,2.12,0,.12,2.61,2.5);let i=Y(s);a(i,j,0,0,0,14,4.6,4.4,D),a(i,de,-4.62,.29,0,5.91,3.59,3.73,D),a(i,j,8,.82,0,11,1.12,1.36),a(i,p,12,2.72,0,1.74,4.64,.21).rotation.z=-.23,a(i,p,9,1.01,0,2.11,.16,5.3),a(i,u,0,2.07,0,.22,2.43,.22);for(let n of[-1,1]){a(i,p,0,.16,n*2.04,5.16,1.51,.31);for(let d=0;d<3;d++)a(i,de,d*1.53-1.78,.37,n*2.22,1.06,1,.21);a(i,u,-.61,-2.02,n*1.38,1.1,1.1,.68,D)}let x=Y(i,0,3.32,0);for(let n=0;n<3;n++)a(x,u,0,0,0,17,.08,.32).rotation.y=n*Math.PI/3;return a(i,u,0,-9,0,.09,15,.09),a(i,16428854,0,-17,0,3.61,2.3,2.18),(n,d)=>{if(s.visible=n.moored&&n.hose>0,!s.visible)return;M.count=Math.min(120,Math.floor(n.hose*120)),k.forEach(($,ne)=>$.visible=n.hose>(ne+1)/26);let _=d%150/150,oe=(1-Math.cos(_*je))/2;C.position.set(-45-153*oe,.51,-6-11*oe),C.rotation.y=_<.5?-.07:Math.PI-.07;let J=d%211/211,W=(1-Math.cos(je*J))/2;i.position.set(-31-1715*W,38+W*35+Math.sin(Math.PI*W)*101,34+343*W),i.rotation.y=J<.5?.19:Math.PI+.19,x.rotation.y=d*16}}function ve(s,l){let v=[],V=[],w=[],M=(E,k,C,i)=>(V.push(i.r,i.g,i.b),v.push(E,k,C),v.length/3-1),b=new e.Color(14083055);for(let E of s.polygons){let J=function(f,m){let y=1e8;for(let X of oe){let T=f-X.x,ae=m-X.y,ce=Ae((T*X.dx+ae*X.dy)*X.inv),Se=T-ce*X.dx,xe=ae-ce*X.dy;y=Math.min(y,Se*Se+xe*xe)}let L=Math.sin(f*.017+m*.012)+.52*Math.cos(m*.033-f*.011)+.28*Math.sin(f*.061+m*.022),h=x?74:33,N=(x?5:1.23)+L*.32,U=Math.sqrt(y);return N+Math.min(1,U/35)*L*1.7+h*(1-Math.exp(-U*.225/h))*(.85+.16*Math.cos(f*.013+m*.007))},we=function(f,m){let y=Math.min(f,m)*65536+Math.max(f,m);if(ne.has(y))return ne.get(y);let L=W[f].clone().lerp(W[m],.5),h=W.push(L)-1;return $.push(M(L.x,J(L.x,L.y),L.y,b)),ne.set(y,h),h},re=function(f,m,y){let L=W[f].distanceToSquared(W[m]),h=W[m].distanceToSquared(W[y]),N=W[y].distanceToSquared(W[f]),U=Math.max(L,h,N);if(U<=d*d){w.push($[f],$[y],$[m]);return}U===h?[f,m,y]=[m,y,f]:U===N&&([f,m,y]=[y,f,m]);let X=we(f,m);re(f,X,y),re(X,m,y)},ie=function(f,m){let y=W[f],L=W[m];if(y.distanceToSquared(L)>d*d){let T=we(f,m);ie(f,T),ie(T,m);return}let h=M(y.x,v[$[f]*3+1],y.y,_),N=M(L.x,v[$[m]*3+1],L.y,_),U=M(y.x,-2,y.y,_),X=M(L.x,-2,L.y,_);w.push(h,N,U,U,N,X)};if(E.length<3||Math.abs(E[0][0]-l.x)>3e4||Math.abs(E[0][1]-l.z)>3e4)continue;let k=E.map(([f,m])=>new e.Vector2(f-l.x,m-l.z)),C=!1;for(let f=0,m=k.length-1;f<k.length;m=f++){let y=k[f],L=k[m];y.y>0!=L.y>0&&y.x<y.y*(L.x-y.x)/(L.y-y.y)&&(C=!C)}if(C)continue;let i=e.ShapeUtils.triangulateShape(k,[]),x=k.some(f=>f.x>1e4),n=new e.Box2().setFromPoints(k).getSize(new e.Vector2),d=Math.max(13,n.length()/34),_=x?new e.Color(10406108):new e.Color(7564133),oe=k.map(({x:f,y:m},y)=>{let L=k[(y+1)%k.length],h=L.x-f,N=L.y-m;return{x:f,y:m,dx:h,dy:N,inv:1/Math.max(.001,h*h+N*N)}}),W=k.slice(),$=k.map(({x:f,y:m})=>M(f,J(f,m),m,b)),ne=new Map;for(let f of i)re(...f);for(let f=0;f<k.length;f++)ie(f,(f+1)%k.length)}let P=new e.BufferGeometry;P.setIndex(w),P.setAttribute("position",new e.Float32BufferAttribute(v,3)),P.setAttribute("color",new e.Float32BufferAttribute(V,3)),P.computeVertexNormals(),te.add(new e.Mesh(P,c.model.getObjectByName("Rock_and_snow").material))}let Ce,ke,ye;function De(s,l,v,V,w,M){let b=s.syowa;if(F.visible=s.mode==="syowa"&&!!b&&!w,(F.visible||s.cover)&&l.spec.appearance==="icebreaker"&&V){if(Q(g,be),g.model&&g.model.parent!==V){for(let i of V.children)i.visible=!1;V.add(g.model)}if(!F.visible)return!!K(g)}if(!F.visible)return!1;let P=s.west.geography,E=P.toLocal,k=E(115.746,-32.045),C=Math.hypot(l.x-k.x,l.z-k.z)<12500;if(C&&!ye&&(ye=Re(e,P),F.add(ye)),ye&&(ye.visible=C),l.spec.appearance==="icebreaker"&&V){let i=b.ramState==="crush"?Math.sin(Math.PI*Math.min(1,b.ramProgress*2)):0;V.rotation.x+=b.slam*.084+i*.044,V.position.y+=b.slam*1.4+i*.8}if(fe.visible=!!b.leg&&["iceberg","ice","ramming","arrival","moored"].includes(b.phase),fe.visible){let i=E(39.59,-69.005),x=Math.hypot(l.x-i.x,l.z-i.z);te.visible=x<12500,te.visible&&(Q(c,Me),te.position.set(i.x,0,i.z),!ke&&c.model&&(ve(P,i),ke=me()),ke?.(b,s.time),c.model&&c.model.parent!==te&&te.add(c.model)),Ce??=pe(),Ce(s,l,b,M,v),ee.visible=x>11e3,ee.visible&&he(l)}return!!(K(g)||K(c))}return{update:De}}

})();return module.exports.polarScene(T,ctx)};