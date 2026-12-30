document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var n=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var d=Object.prototype.hasOwnProperty;var g=(s,r)=>{for(var e in r)n(s,e,{get:r[e],enumerable:!0})},S=(s,r,e,i)=>{if(r&&typeof r=="object"||typeof r=="function")for(let t of y(r))!d.call(s,t)&&t!==e&&n(s,t,{get:()=>r[t],enumerable:!(i=h(r,t))||i.enumerable});return s};var M=s=>S(n({},"__esModule",{value:!0}),s);var w={};g(w,{shibauraLayer:()=>p,shibauraModel:()=>B,wharfMaterial:()=>f});module.exports=M(w);var u={file:"areas/shibaura-loop-6c801e33638c2ac4.js",integrity:"sha384-bIAeM2OMKsTpCrb5DwWh6FUCGhBMLhI6fIJSUUY3subaNiABkmYSoceBUrbcteoE"};async function B(s,{scene:r,readPack:e,decode:i,loadSurface:t}){let o=await i(u,e);return p(s,r,o,t())}function f(s,r){let e=new s.MeshLambertMaterial({vertexColors:!0,side:s.DoubleSide});return e.onBeforeCompile=i=>{Object.assign(i.uniforms,r),i.vertexShader=`varying vec3 lpos;
`+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),i.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+i.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)},e}function p(s,r,e,i){let t=f(s,i),o=[],c=new Set;e.traverse(a=>{a.isMesh&&(a.geometry.hasAttribute("normal")||a.geometry.computeVertexNormals(),c.add(a.material),a.material=t,a.layers.enable(12),["Loop","Office"].includes(a.name)&&o.push([a,a.position.y]))});for(let a of c)a.dispose();return e.name="\u829D\u6D66\u30EB\u30FC\u30D7\u30FB\u6D6E\u685F\u6A4B\uFF08\u63A8\u5B9A\uFF09",e.visible=!1,r.add(e),{update(a,l,m,v){if(e.visible=a,!!a){e.position.set(l.x,0,l.z);for(let[x,b]of o)x.position.y=b-m;t.emissive.setScalar(.009*(1-v))}},dispose(){r.remove(e),e.traverse(a=>a.geometry?.dispose()),t.dispose()}}}

})();return module.exports.shibauraModel(T,ctx)};