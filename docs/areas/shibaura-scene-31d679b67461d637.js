document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var h=Object.prototype.hasOwnProperty;var d=(s,a)=>{for(var r in a)n(s,r,{get:a[r],enumerable:!0})},g=(s,a,r,t)=>{if(a&&typeof a=="object"||typeof a=="function")for(let i of y(a))!h.call(s,i)&&i!==r&&n(s,i,{get:()=>a[i],enumerable:!(t=x(a,i))||t.enumerable});return s};var S=s=>g(n({},"__esModule",{value:!0}),s);var B={};d(B,{shibauraLayer:()=>u,shibauraModel:()=>M});module.exports=S(B);var p={file:"areas/shibaura-loop-6c801e33638c2ac4.js",integrity:"sha384-bIAeM2OMKsTpCrb5DwWh6FUCGhBMLhI6fIJSUUY3subaNiABkmYSoceBUrbcteoE"};async function M(s,{scene:a,readPack:r,decode:t,loadSurface:i}){let o=await t(p,r);return u(s,a,o,i())}function u(s,a,r,t){let i=new s.MeshLambertMaterial({vertexColors:!0,side:s.DoubleSide});i.onBeforeCompile=e=>{Object.assign(e.uniforms,t),e.vertexShader=`varying vec3 lpos;
`+e.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),e.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+e.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)};let o=[],c=new Set;r.traverse(e=>{e.isMesh&&(e.geometry.hasAttribute("normal")||e.geometry.computeVertexNormals(),c.add(e.material),e.material=i,e.layers.enable(12),["Loop","Office"].includes(e.name)&&o.push([e,e.position.y]))});for(let e of c)e.dispose();return r.name="\u829D\u6D66\u30EB\u30FC\u30D7\u30FB\u6D6E\u685F\u6A4B\uFF08\u63A8\u5B9A\uFF09",r.visible=!1,a.add(r),{update(e,l,f,v){if(r.visible=e,!!e){r.position.set(l.x,0,l.z);for(let[m,b]of o)m.position.y=b-f;i.emissive.setScalar(.009*(1-v))}},dispose(){a.remove(r),r.traverse(e=>e.geometry?.dispose()),i.dispose()}}}

})();return module.exports.shibauraModel(T,ctx)};