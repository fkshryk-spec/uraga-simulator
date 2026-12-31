document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var P=Object.defineProperty;var N=Object.getOwnPropertyDescriptor;var R=Object.getOwnPropertyNames;var G=Object.prototype.hasOwnProperty;var O=(e,a)=>{for(var o in a)P(e,o,{get:a[o],enumerable:!0})},Y=(e,a,o,r)=>{if(a&&typeof a=="object"||typeof a=="function")for(let l of R(a))!G.call(e,l)&&l!==o&&P(e,l,{get:()=>a[l],enumerable:!(r=N(a,l))||r.enumerable});return e};var E=e=>Y(P({},"__esModule",{value:!0}),e);var te={};O(te,{tatsumiModel:()=>ee});module.exports=E(te);var v={file:"areas/tatsumi-quay-05c727dcbb805ee9.js",integrity:"sha384-Bccn3LuAXukXNVqOziSk92p7p3qXS0pNLTk+z9esykvf73Yihll9m3L8oIDncAeN"};var Q=Symbol.for("uraga.pier.v1"),x=globalThis[Q]??={parts:new Map,waiting:[],sites:[]};function V(e,a){let{name:o,x:r,y:l,z:c,top:n}=a,m=x.parts.get(o);if(!m)return;e.dispose(),e.copy(m),e.userData={blender:o};let i=e.attributes.position;if(n!=null){for(let s=0;s<i.count;s++){let f=c+(n-c)*(i.getY(s)+.5);i.setXYZ(s,i.getX(s)*f,i.getY(s)*l,i.getZ(s)*f)}e.computeVertexNormals()}else e.scale(r,l,c);e.computeBoundingBox(),e.computeBoundingSphere()}function j(e,a,o=1,r=1,l=1,c){let n={name:a,x:o,y:r,z:l,top:c};if(x.parts.has(a)){let i=new e.BufferGeometry;return V(i,n),i}let m=c!=null?new e.CylinderGeometry(c,l,r,a==="Cable"?6:16):a==="Masonry"?new e.BoxGeometry(o,r,l,2,1,2):a==="Dome"||a==="Globe"||a==="Canopy"||a==="Rock"?new e.SphereGeometry(o,14,10,0,Math.PI*2,0,a==="Dome"?Math.PI/2:Math.PI):new e.BoxGeometry(o,r,l);return globalThis.document&&typeof WeakRef<"u"&&!x.parts.size&&(x.waiting.length>2500&&(x.waiting=x.waiting.filter(i=>i.ref.deref())),x.waiting.push({...n,ref:new WeakRef(m)})),m}function z(e,a){let o=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide});return o.onBeforeCompile=r=>{Object.assign(r.uniforms,a),r.vertexShader=`varying vec3 lpos;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),r.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)},o}var k={x:5289.1,z:-43340.2},A=Math.hypot(1119.5,130.6),W=1119.5/A,X=130.6/A,F=Math.atan2(X,W),S=[[-166,49.4,7.1],[-104,50,7.7],[-79,52,7.4],[-52,56.5,6.7],[-25,62,5.8],[-4,68.7,4.9],[24.2,79.6,3.6]];var H=277.3,Z=-42781.3,B=438.1-H,C=-43165.1-Z,D=Math.hypot(B,C),T=B/D,K=C/D;var pe=Math.atan2(-T,K)+2*Math.PI;function J(e){let a=[[125,186,291.8,398.1,516.2,586.4,697.6,867.2,1018],[118,219,302,395,441,531,634,730,842,942,1081]],o=new Uint8Array(1024*2);a.forEach((l,c)=>{for(let n=0;n<1024;n++){let m=Math.min(...l.map(i=>Math.abs(i-(n+.5)*1127/1024)));o[c*1024+n]=Math.round(255*Math.exp(-m*m/350))}});let r=new e.DataTexture(o,1024,2,e.RedFormat);return r.minFilter=r.magFilter=e.LinearFilter,r.needsUpdate=!0,r}function $(e,a){let o=[],r=new e.Object3D,l=new e.Color,c=(s,f,p,u,h,t,b,d=0,g=0)=>{r.rotation.order="YXZ",r.rotation.set(0,d,g),r.position.set(s,f,p),r.scale.set(u,h,t),r.updateMatrix(),o.push([r.matrix.clone(),b])};for(let s=1;s<S.length;s++){let[f,p,u]=S[s-1],[h,t,b]=S[s],d=Math.atan2(t-p,h-f),g=Math.hypot(h-f,t-p),M=Math.atan2(b-u,g),w=(y,L,I,_,q)=>c((f+h)/2+y*Math.sin(d),(u+b)/2+L,-(p+t)/2+y*Math.cos(d),g+1,_,I,q,d,M);w(0,.82,18,1.64,6977916),w(0,1.71,18,.17,5462363);for(let y of[-8.65,0,8.65])w(y,2.18,.5,.86,12895674);for(let y of[-7.3,7.3])w(y,1.81,.17,.02,15391404);for(let y of[-8.3,8.3])w(y,.61,.45,1.2,6063503);(s===1||s===4||s===6)&&(c(f,(u-2)/2,-p,3.8,u+2,11,9606546,d),c(f,u-.66,-p,5,1.4,16,8687246,d)),s%2===1&&(c(f,u+5.6,-p+8,.17,8,.17,10989489),c(f,u+9.6,-p+7,.46,.21,2.35,14212048))}let n=j(e,"Steel"),m=new e.BufferAttribute(new Float32Array(n.attributes.position.count*3).fill(1),3);n.setAttribute("color",m);let i=new e.InstancedMesh(n,a,o.length);return o.forEach(([s,f],p)=>{i.setMatrixAt(p,s),i.setColorAt(p,l.setHex(f))}),i.name="\u65B0\u672B\u5E83\u6A4B",i.layers.enable(12),i}async function ee(e,{scene:a,readPack:o,decode:r,loadSurface:l}){let c=await r(v,o),n=z(e,l()),m=new Set,i=n.onBeforeCompile,s=J(e),f={value:0};n.customProgramCacheKey=()=>"tatsumi-yard-1",n.onBeforeCompile=t=>{i(t),t.uniforms.yardLamps={value:s},t.uniforms.yardNight=f,t.fragmentShader=`uniform sampler2D yardLamps; uniform float yardNight;
`+t.fragmentShader,t.fragmentShader=t.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 yard=vec2(lpos.x,-lpos.z);
      vec2 pixel=max(fwidth(yard),vec2(.001));
      vec2 wall=abs(yard-vec2(344.125,54.675))-vec2(46.625,25.625);
      float inset=length(max(wall,vec2(0.)));
      float ground=1.-smoothstep(.1,1.65,lpos.y);
      float shade=(1.-smoothstep(.0,6.,inset))*ground;
      float under=(1.-smoothstep(45.,48.,abs(yard.x-344.)))*
        smoothstep(24.,30.,yard.y)*(1.-smoothstep(32.,35.,yard.y))*
        (1.-smoothstep(5.2,6.1,lpos.y));
      vec2 seam=abs(fract(yard/5.+.5)-.5)*5.;
      vec2 joint=(1.-smoothstep(vec2(.01),pixel+.02,seam))/(1.+9.*pixel);
      float dirt=ground*(1.-smoothstep(3.1,5.7,yard.y));
      diffuseColor.rgb*=1.-.30*shade-.31*under-.17*dirt-.24*ground*max(joint.x,joint.y);
    `),t.fragmentShader=t.fragmentShader.replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      if(yardNight>.001 && yard.x>0. && yard.y>0. && yard.y<120.){
        float row=step(51.,yard.y);
        float dy=yard.y-mix(16.2,89.1,row);
        float beam=texture2D(yardLamps,vec2(yard.x/1127.,.25+.5*row)).r;
        float lamp=step(13.78,lpos.y)*step(lpos.y,14.43)*step(abs(dy+.506),.05)*step(.97,beam);
        float pool=beam*exp(-dy*dy/370.)*(1.-smoothstep(6.,14.,lpos.y));
        float canopy=(1.-smoothstep(45.,48.,abs(yard.x-344.)))*exp(-pow(abs(yard.y-26.)/6.,2.))*
          (1.-smoothstep(5.,6.2,lpos.y))*(.78+.21*cos((yard.x-344.)*.741));
        totalEmissiveRadiance+=yardNight*vec3(1.,.84,.57)*
          (vec3(lamp*2.)+diffuseColor.rgb*(.56*pool+canopy));
      }
    `)};let p=[];c.traverse(t=>{t.isMesh&&(t.geometry.hasAttribute("normal")||t.geometry.computeVertexNormals(),m.add(t.material),t.material=n,t.layers.enable(12),["IslandFreight","Vehicles"].includes(t.name)&&p.push(t),t.castShadow=t.name==="TransitShed"||t.name==="IslandFreight"||t.name==="Vehicles",t.receiveShadow=!0)});for(let t of m)t.dispose();let u=new e.Group,h=$(e,n);return u.name="\u8FB0\u5DF3\u3075\u982D",u.add(c,h),c.position.y=3,u.rotation.y=F,u.visible=!1,a.add(u),{update(t,b,d,g){if(u.visible=t,!!t){u.position.set(k.x,-b,k.z);for(let M of p)M.visible=g<1750;f.value=1-e.MathUtils.smoothstep(d,.12,.7),n.emissive.setScalar(.01*(1-d))}},dispose(){a.remove(u),u.traverse(t=>t.geometry?.dispose()),h.dispose(),s.dispose(),n.dispose()}}}

})();return module.exports.tatsumiModel(T,ctx)};