document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var S=Object.defineProperty;var F=Object.getOwnPropertyDescriptor;var N=Object.getOwnPropertyNames;var D=Object.prototype.hasOwnProperty;var q=(e,o)=>{for(var s in o)S(e,s,{get:o[s],enumerable:!0})},I=(e,o,s,a)=>{if(o&&typeof o=="object"||typeof o=="function")for(let m of N(o))!D.call(e,m)&&m!==s&&S(e,m,{get:()=>o[m],enumerable:!(a=F(o,m))||a.enumerable});return e};var O=e=>I(S({},"__esModule",{value:!0}),e);var X={};q(X,{tatsumiModel:()=>G});module.exports=O(X);var v={file:"areas/tatsumi-quay-05c727dcbb805ee9.js",integrity:"sha384-Bccn3LuAXukXNVqOziSk92p7p3qXS0pNLTk+z9esykvf73Yihll9m3L8oIDncAeN"};function A(e,o){let s=new e.MeshLambertMaterial({vertexColors:!0,side:e.DoubleSide});return s.onBeforeCompile=a=>{Object.assign(a.uniforms,o),a.vertexShader=`varying vec3 lpos;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),a.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)},s}var z={x:5289.1,z:-43340.2},B=Math.hypot(1119.5,130.6),E=1119.5/B,U=130.6/B,L=Math.atan2(U,E),w=[[-166,49.4,7.1],[-104,50,7.7],[-79,52,7.4],[-52,56.5,6.7],[-25,62,5.8],[-4,68.7,4.9],[24.2,79.6,3.6]];function V(e){let o=[[125,186,291.8,398.1,516.2,586.4,697.6,867.2,1018],[118,219,302,395,441,531,634,730,842,942,1081]],s=new Uint8Array(1024*2);o.forEach((m,p)=>{for(let i=0;i<1024;i++){let h=Math.min(...m.map(f=>Math.abs(f-(i+.5)*1127/1024)));s[p*1024+i]=Math.round(255*Math.exp(-h*h/350))}});let a=new e.DataTexture(s,1024,2,e.RedFormat);return a.minFilter=a.magFilter=e.LinearFilter,a.needsUpdate=!0,a}function Y(e,o){let s=[],a=new e.Object3D,m=new e.Color,p=(n,c,l,r,d,t,x,u=0,g=0)=>{a.rotation.order="YXZ",a.rotation.set(0,u,g),a.position.set(n,c,l),a.scale.set(r,d,t),a.updateMatrix(),s.push([a.matrix.clone(),x])};for(let n=1;n<w.length;n++){let[c,l,r]=w[n-1],[d,t,x]=w[n],u=Math.atan2(t-l,d-c),g=Math.hypot(d-c,t-l),M=Math.atan2(x-r,g),b=(y,C,_,j,k)=>p((c+d)/2+y*Math.sin(u),(r+x)/2+C,-(l+t)/2+y*Math.cos(u),g+1,j,_,k,u,M);b(0,.82,18,1.64,6977916),b(0,1.71,18,.17,5462363);for(let y of[-8.65,0,8.65])b(y,2.18,.5,.86,12895674);for(let y of[-7.3,7.3])b(y,1.81,.17,.02,15391404);for(let y of[-8.3,8.3])b(y,.61,.45,1.2,6063503);(n===1||n===4||n===6)&&(p(c,(r-2)/2,-l,3.8,r+2,11,9606546,u),p(c,r-.66,-l,5,1.4,16,8687246,u)),n%2===1&&(p(c,r+5.6,-l+8,.17,8,.17,10989489),p(c,r+9.6,-l+7,.46,.21,2.35,14212048))}let i=new e.BoxGeometry,h=new e.BufferAttribute(new Float32Array(i.attributes.position.count*3).fill(1),3);i.setAttribute("color",h);let f=new e.InstancedMesh(i,o,s.length);return s.forEach(([n,c],l)=>{f.setMatrixAt(l,n),f.setColorAt(l,m.setHex(c))}),f.name="\u65B0\u672B\u5E83\u6A4B",f.layers.enable(12),f}async function G(e,{scene:o,readPack:s,decode:a,loadSurface:m}){let p=await a(v,s),i=A(e,m()),h=new Set,f=i.onBeforeCompile,n=V(e),c={value:0};i.customProgramCacheKey=()=>"tatsumi-yard-1",i.onBeforeCompile=t=>{f(t),t.uniforms.yardLamps={value:n},t.uniforms.yardNight=c,t.fragmentShader=`uniform sampler2D yardLamps; uniform float yardNight;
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
    `)};let l=[];p.traverse(t=>{t.isMesh&&(t.geometry.hasAttribute("normal")||t.geometry.computeVertexNormals(),h.add(t.material),t.material=i,t.layers.enable(12),["IslandFreight","Vehicles"].includes(t.name)&&l.push(t),t.castShadow=t.name==="TransitShed"||t.name==="IslandFreight"||t.name==="Vehicles",t.receiveShadow=!0)});for(let t of h)t.dispose();let r=new e.Group,d=Y(e,i);return r.name="\u8FB0\u5DF3\u3075\u982D",r.add(p,d),p.position.y=3,r.rotation.y=L,r.visible=!1,o.add(r),{update(t,x,u,g){if(r.visible=t,!!t){r.position.set(z.x,-x,z.z);for(let M of l)M.visible=g<1750;c.value=1-e.MathUtils.smoothstep(u,.12,.7),i.emissive.setScalar(.01*(1-u))}},dispose(){o.remove(r),r.traverse(t=>t.geometry?.dispose()),d.dispose(),n.dispose(),i.dispose()}}}

})();return module.exports.tatsumiModel(T,ctx)};