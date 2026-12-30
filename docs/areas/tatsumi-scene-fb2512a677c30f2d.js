document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var A=Object.defineProperty;var P=Object.getOwnPropertyDescriptor;var I=Object.getOwnPropertyNames;var N=Object.prototype.hasOwnProperty;var _=(e,a)=>{for(var o in a)A(e,o,{get:a[o],enumerable:!0})},G=(e,a,o,r)=>{if(a&&typeof a=="object"||typeof a=="function")for(let l of I(a))!N.call(e,l)&&l!==o&&A(e,l,{get:()=>a[l],enumerable:!(r=P(a,l))||r.enumerable});return e};var Y=e=>G(A({},"__esModule",{value:!0}),e);var H={};_(H,{tatsumiModel:()=>Z});module.exports=Y(H);var w={file:"areas/tatsumi-quay-05c727dcbb805ee9.js",integrity:"sha384-Bccn3LuAXukXNVqOziSk92p7p3qXS0pNLTk+z9esykvf73Yihll9m3L8oIDncAeN"};var E=Symbol.for("uraga.pier.v1"),x=globalThis[E]??={parts:new Map,waiting:[],sites:[]};function O(e,a){let{name:o,x:r,y:l,z:c,top:i}=a,f=x.parts.get(o);if(!f)return;e.dispose(),e.copy(f),e.userData={blender:o};let n=e.attributes.position;if(i!=null){for(let s=0;s<n.count;s++){let p=c+(i-c)*(n.getY(s)+.5);n.setXYZ(s,n.getX(s)*p,n.getY(s)*l,n.getZ(s)*p)}e.computeVertexNormals()}else e.scale(r,l,c);e.computeBoundingBox(),e.computeBoundingSphere()}function k(e,a,o=1,r=1,l=1,c){let i={name:a,x:o,y:r,z:l,top:c};if(x.parts.has(a)){let n=new e.BufferGeometry;return O(n,i),n}let f=c!=null?new e.CylinderGeometry(c,l,r,a==="Cable"?6:16):a==="Masonry"?new e.BoxGeometry(o,r,l,2,1,2):a==="Dome"||a==="Globe"||a==="Canopy"||a==="Rock"?new e.SphereGeometry(o,14,10,0,Math.PI*2,0,a==="Dome"?Math.PI/2:Math.PI):new e.BoxGeometry(o,r,l);return globalThis.document&&typeof WeakRef<"u"&&!x.parts.size&&(x.waiting.length>2500&&(x.waiting=x.waiting.filter(n=>n.ref.deref())),x.waiting.push({...i,ref:new WeakRef(f)})),f}function z(e,a){let o=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide});return o.onBeforeCompile=r=>{Object.assign(r.uniforms,a),r.vertexShader=`varying vec3 lpos;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),r.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)},o}var D={x:5289.1,z:-43340.2},B=Math.hypot(1119.5,130.6),U=1119.5/B,V=130.6/B,C=Math.atan2(V,U),M=[[-166,49.4,7.1],[-104,50,7.7],[-79,52,7.4],[-52,56.5,6.7],[-25,62,5.8],[-4,68.7,4.9],[24.2,79.6,3.6]];function W(e){let a=[[125,186,291.8,398.1,516.2,586.4,697.6,867.2,1018],[118,219,302,395,441,531,634,730,842,942,1081]],o=new Uint8Array(1024*2);a.forEach((l,c)=>{for(let i=0;i<1024;i++){let f=Math.min(...l.map(n=>Math.abs(n-(i+.5)*1127/1024)));o[c*1024+i]=Math.round(255*Math.exp(-f*f/350))}});let r=new e.DataTexture(o,1024,2,e.RedFormat);return r.minFilter=r.magFilter=e.LinearFilter,r.needsUpdate=!0,r}function X(e,a){let o=[],r=new e.Object3D,l=new e.Color,c=(s,p,m,u,y,t,g,d=0,b=0)=>{r.rotation.order="YXZ",r.rotation.set(0,d,b),r.position.set(s,p,m),r.scale.set(u,y,t),r.updateMatrix(),o.push([r.matrix.clone(),g])};for(let s=1;s<M.length;s++){let[p,m,u]=M[s-1],[y,t,g]=M[s],d=Math.atan2(t-m,y-p),b=Math.hypot(y-p,t-m),S=Math.atan2(g-u,b),v=(h,L,R,j,F)=>c((p+y)/2+h*Math.sin(d),(u+g)/2+L,-(m+t)/2+h*Math.cos(d),b+1,j,R,F,d,S);v(0,.82,18,1.64,6977916),v(0,1.71,18,.17,5462363);for(let h of[-8.65,0,8.65])v(h,2.18,.5,.86,12895674);for(let h of[-7.3,7.3])v(h,1.81,.17,.02,15391404);for(let h of[-8.3,8.3])v(h,.61,.45,1.2,6063503);(s===1||s===4||s===6)&&(c(p,(u-2)/2,-m,3.8,u+2,11,9606546,d),c(p,u-.66,-m,5,1.4,16,8687246,d)),s%2===1&&(c(p,u+5.6,-m+8,.17,8,.17,10989489),c(p,u+9.6,-m+7,.46,.21,2.35,14212048))}let i=k(e,"Steel"),f=new e.BufferAttribute(new Float32Array(i.attributes.position.count*3).fill(1),3);i.setAttribute("color",f);let n=new e.InstancedMesh(i,a,o.length);return o.forEach(([s,p],m)=>{n.setMatrixAt(m,s),n.setColorAt(m,l.setHex(p))}),n.name="\u65B0\u672B\u5E83\u6A4B",n.layers.enable(12),n}async function Z(e,{scene:a,readPack:o,decode:r,loadSurface:l}){let c=await r(w,o),i=z(e,l()),f=new Set,n=i.onBeforeCompile,s=W(e),p={value:0};i.customProgramCacheKey=()=>"tatsumi-yard-1",i.onBeforeCompile=t=>{n(t),t.uniforms.yardLamps={value:s},t.uniforms.yardNight=p,t.fragmentShader=`uniform sampler2D yardLamps; uniform float yardNight;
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
    `)};let m=[];c.traverse(t=>{t.isMesh&&(t.geometry.hasAttribute("normal")||t.geometry.computeVertexNormals(),f.add(t.material),t.material=i,t.layers.enable(12),["IslandFreight","Vehicles"].includes(t.name)&&m.push(t),t.castShadow=t.name==="TransitShed"||t.name==="IslandFreight"||t.name==="Vehicles",t.receiveShadow=!0)});for(let t of f)t.dispose();let u=new e.Group,y=X(e,i);return u.name="\u8FB0\u5DF3\u3075\u982D",u.add(c,y),c.position.y=3,u.rotation.y=C,u.visible=!1,a.add(u),{update(t,g,d,b){if(u.visible=t,!!t){u.position.set(D.x,-g,D.z);for(let S of m)S.visible=b<1750;p.value=1-e.MathUtils.smoothstep(d,.12,.7),i.emissive.setScalar(.01*(1-d))}},dispose(){a.remove(u),u.traverse(t=>t.geometry?.dispose()),y.dispose(),s.dispose(),i.dispose()}}}

})();return module.exports.tatsumiModel(T,ctx)};