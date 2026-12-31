document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var n=Object.defineProperty;var v=Object.getOwnPropertyDescriptor;var d=Object.getOwnPropertyNames;var y=Object.prototype.hasOwnProperty;var x=(a,e)=>{for(var s in e)n(a,s,{get:e[s],enumerable:!0})},b=(a,e,s,t)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of d(e))!y.call(a,i)&&i!==s&&n(a,i,{get:()=>e[i],enumerable:!(t=v(e,i))||t.enumerable});return a};var g=a=>b(n({},"__esModule",{value:!0}),a);var w={};x(w,{tokyoWorks:()=>S});module.exports=g(w);var c={file:"areas/shibaura-tokyo-port-5a4a0f0576a53d1f.js",integrity:"sha384-WkoPBXalPR/i7nZFA2+UDKvTTJW2ZPg3M8EwvbbyGuqtCkB5rxQWxvJzzPAg0TJp"};function f(a,e){let s=new a.MeshLambertMaterial({vertexColors:!0,side:a.DoubleSide});return s.onBeforeCompile=t=>{Object.assign(t.uniforms,e),t.vertexShader=`varying vec3 lpos;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lpos=position;`),t.fragmentShader=`uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;
`+t.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`)},s}async function S(a,{scene:e,decode:s,readPack:t,loadSurface:i}){let o=await s(c,t),l=f(a,i()),u=new Set;o.traverse(r=>{r.isMesh&&(r.geometry.hasAttribute("normal")||r.geometry.computeVertexNormals(),u.add(r.material),r.material=l,r.layers.enable(12),r.castShadow=!0,r.receiveShadow=!0)});for(let r of u)r.dispose();return o.visible=!1,e.add(o),{update(r,p,m){o.visible=r,o.position.y=-p,l.emissive.setScalar(.009*(1-m))},dispose(){e.remove(o),o.traverse(r=>r.geometry?.dispose()),l.dispose()}}}

})();return module.exports.tokyoWorks(T,ctx)};