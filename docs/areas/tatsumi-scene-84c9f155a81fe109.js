document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var M=Object.defineProperty;var R=Object.getOwnPropertyDescriptor;var G=Object.getOwnPropertyNames;var N=Object.prototype.hasOwnProperty;var O=(e,a)=>{for(var o in a)M(e,o,{get:a[o],enumerable:!0})},Y=(e,a,o,r)=>{if(a&&typeof a=="object"||typeof a=="function")for(let l of G(a))!N.call(e,l)&&l!==o&&M(e,l,{get:()=>a[l],enumerable:!(r=R(a,l))||r.enumerable});return e};var E=e=>Y(M({},"__esModule",{value:!0}),e);var te={};O(te,{tatsumiModel:()=>ee});module.exports=E(te);var g={file:"areas/tatsumi-quay-05c727dcbb805ee9.js",integrity:"sha384-Bccn3LuAXukXNVqOziSk92p7p3qXS0pNLTk+z9esykvf73Yihll9m3L8oIDncAeN"};var W=Symbol.for("uraga.pier.v1"),b=globalThis[W]??={parts:new Map,waiting:[],sites:[]};function Q(e,a){let{name:o,x:r,y:l,z:c,top:s}=a,m=b.parts.get(o);if(!m)return;let u=e.getAttribute("plantPhase");e.dispose(),e.copy(m),u&&e.setAttribute("plantPhase",u),e.userData={blender:o};let n=e.attributes.position;if(s!=null){for(let i=0;i<n.count;i++){let p=c+(s-c)*(n.getY(i)+.5);n.setXYZ(i,n.getX(i)*p,n.getY(i)*l,n.getZ(i)*p)}e.computeVertexNormals()}else e.scale(r,l,c);e.computeBoundingBox(),e.computeBoundingSphere()}function j(e,a,o=1,r=1,l=1,c){let s={name:a,x:o,y:r,z:l,top:c};if(b.parts.has(a)){let u=new e.BufferGeometry;return Q(u,s),u}let m=c!=null?new e.CylinderGeometry(c,l,r,a==="Cable"?6:16):a==="Masonry"?new e.BoxGeometry(o,r,l,2,1,2):a==="Dome"||a==="Globe"||a==="Canopy"||a==="Grove"||a==="Basalt"||a==="Rock"?new e.SphereGeometry(o,14,10,0,Math.PI*2,0,a==="Dome"?Math.PI/2:Math.PI):new e.BoxGeometry(o,r,l);if(["Grove","Basalt","Revetment","WaveArmour"].includes(a)){let u=new Float32Array(m.attributes.position.count*3).fill(1);m.setAttribute("color",new e.Float32BufferAttribute(u,3))}return globalThis.document&&typeof WeakRef<"u"&&!b.parts.size&&(b.waiting.length>2500&&(b.waiting=b.waiting.filter(u=>u.ref.deref())),b.waiting.push({...s,ref:new WeakRef(m)})),m}function z(e,a){let o=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide});return o.onBeforeCompile=r=>{Object.assign(r.uniforms,a),r.vertexShader=`varying vec3 lpos;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),r.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)},o}var k={x:5289.1,z:-43340.2},A=Math.hypot(1119.5,130.6),V=1119.5/A,X=130.6/A,F=Math.atan2(X,V),S=[[-166,49.4,7.1],[-104,50,7.7],[-79,52,7.4],[-52,56.5,6.7],[-25,62,5.8],[-4,68.7,4.9],[24.2,79.6,3.6]];var H=277.3,Z=-42781.3,B=438.1-H,C=-43165.1-Z,D=Math.hypot(B,C),K=B/D,T=C/D;var pe=Math.atan2(-K,T)+2*Math.PI;function J(e){let a=[[125,186,291.8,398.1,516.2,586.4,697.6,867.2,1018],[118,219,302,395,441,531,634,730,842,942,1081]],o=new Uint8Array(1024*2);a.forEach((l,c)=>{for(let s=0;s<1024;s++){let m=Math.min(...l.map(u=>Math.abs(u-(s+.5)*1127/1024)));o[c*1024+s]=Math.round(255*Math.exp(-m*m/350))}});let r=new e.DataTexture(o,1024,2,e.RedFormat);return r.minFilter=r.magFilter=e.LinearFilter,r.needsUpdate=!0,r}function $(e,a){let o=[],r=new e.Object3D,l=new e.Color,c=(n,i,p,f,h,t,x,d=0,v=0)=>{r.rotation.order="YXZ",r.rotation.set(0,d,v),r.position.set(n,i,p),r.scale.set(f,h,t),r.updateMatrix(),o.push([r.matrix.clone(),x])};for(let n=1;n<S.length;n++){let[i,p,f]=S[n-1],[h,t,x]=S[n],d=Math.atan2(t-p,h-i),v=Math.hypot(h-i,t-p),P=Math.atan2(x-f,v),w=(y,L,I,_,q)=>c((i+h)/2+y*Math.sin(d),(f+x)/2+L,-(p+t)/2+y*Math.cos(d),v+1,_,I,q,d,P);w(0,.82,18,1.64,6977916),w(0,1.71,18,.17,5462363);for(let y of[-8.65,0,8.65])w(y,2.18,.5,.86,12895674);for(let y of[-7.3,7.3])w(y,1.81,.17,.02,15391404);for(let y of[-8.3,8.3])w(y,.61,.45,1.2,6063503);(n===1||n===4||n===6)&&(c(i,(f-2)/2,-p,3.8,f+2,11,9606546,d),c(i,f-.66,-p,5,1.4,16,8687246,d)),n%2===1&&(c(i,f+5.6,-p+8,.17,8,.17,10989489),c(i,f+9.6,-p+7,.46,.21,2.35,14212048))}let s=j(e,"Steel"),m=new e.BufferAttribute(new Float32Array(s.attributes.position.count*3).fill(1),3);s.setAttribute("color",m);let u=new e.InstancedMesh(s,a,o.length);return o.forEach(([n,i],p)=>{u.setMatrixAt(p,n),u.setColorAt(p,l.setHex(i))}),u.name="\u65B0\u672B\u5E83\u6A4B",u.layers.enable(12),u}async function ee(e,{scene:a,readPack:o,decode:r,loadSurface:l}){let c=await r(g,o),s=z(e,l()),m=new Set,u=s.onBeforeCompile,n=J(e),i={value:0};s.customProgramCacheKey=()=>"tatsumi-yard-1",s.onBeforeCompile=t=>{u(t),t.uniforms.yardLamps={value:n},t.uniforms.yardNight=i,t.fragmentShader=`uniform sampler2D yardLamps; uniform float yardNight;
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
    `)};let p=[];c.traverse(t=>{t.isMesh&&(t.geometry.hasAttribute("normal")||t.geometry.computeVertexNormals(),m.add(t.material),t.material=s,t.layers.enable(12),["IslandFreight","Vehicles"].includes(t.name)&&p.push(t),t.castShadow=t.name==="TransitShed"||t.name==="IslandFreight"||t.name==="Vehicles",t.receiveShadow=!0)});for(let t of m)t.dispose();let f=new e.Group,h=$(e,s);return f.name="\u8FB0\u5DF3\u3075\u982D",f.add(c,h),c.position.y=3,f.rotation.y=F,f.visible=!1,a.add(f),{update(t,x,d,v){if(f.visible=t,!!t){f.position.set(k.x,-x,k.z);for(let P of p)P.visible=v<1750;i.value=1-e.MathUtils.smoothstep(d,.12,.7),s.emissive.setScalar(.01*(1-d))}},dispose(){a.remove(f),f.traverse(t=>t.geometry?.dispose()),h.dispose(),n.dispose(),s.dispose()}}}

})();return module.exports.tatsumiModel(T,ctx)};