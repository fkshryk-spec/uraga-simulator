document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var w=Object.defineProperty;var j=Object.getOwnPropertyDescriptor;var B=Object.getOwnPropertyNames;var D=Object.prototype.hasOwnProperty;var G=(a,n)=>{for(var l in n)w(a,l,{get:n[l],enumerable:!0})},N=(a,n,l,t)=>{if(n&&typeof n=="object"||typeof n=="function")for(let r of B(n))!D.call(a,r)&&r!==l&&w(a,r,{get:()=>n[r],enumerable:!(t=j(n,r))||t.enumerable});return a};var _=a=>N(w({},"__esModule",{value:!0}),a);var E={};G(E,{atata:()=>F});module.exports=_(E);var P={file:"areas/atata-atata-6ab714423e33a923.js",integrity:"sha384-arcUQj4zqSP9kJyblugEiezYbxdBV1yHKN2R99wVmbU314PS+3r1XOaXBYEpQk7o"};function M(a){let n=a.onBeforeCompile,l=a.customProgramCacheKey();return a.customProgramCacheKey=()=>l+"-crown-v1",a.onBeforeCompile=function(t,...r){n.call(this,t,...r),t.vertexShader=`varying vec4 crownPatch;
`+t.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 branchP=position;
      #ifdef USE_INSTANCING
        branchP=(instanceMatrix*vec4(branchP,1.)).xyz;
      #endif
      // No changes to the local trunk anchor, projected footprint or bounds.
      crownPatch=vec4(branchP.x+.69*branchP.z,branchP.y-.52*branchP.z,
        .48+.52*normal.y,.5+.5*sin(dot(branchP.xz,vec2(.127,.174))));
    `),t.fragmentShader=`varying vec4 crownPatch;
`+t.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      // Use the existing paint to keep timber, rocks and railings untouched.
      float crownGreen=smoothstep(.005,.043,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
      vec2 branchUv=crownPatch.xy;
      vec2 texel=fwidth(branchUv);
      float fadeLeaves=1.-smoothstep(.12,.73,max(texel.x,texel.y));
      float crownTone=crownPatch.w;
      float dapple=sin(branchUv.x*1.79+branchUv.y*1.32)*cos(2.61*branchUv.y-.75*branchUv.x);
      float tips=sin(7.6*branchUv.y+2.8*branchUv.x)*cos(8.7*branchUv.x-5.11*branchUv.y);
      float grain=dapple*fadeLeaves+.68*tips*fadeLeaves*fadeLeaves;
      vec3 leafColor=mix(vec3(.74,.96,1.08),vec3(1.38,1.,.72),crownTone);
      diffuseColor.rgb*=mix(vec3(1.),leafColor*(.55+.72*crownPatch.z+.26*grain),crownGreen);
    `)},a}async function F(a,{scene:n,readPack:l,decode:t}){let r=await t(P,l),u=new a.MeshLambertMaterial({vertexColors:!0,side:a.DoubleSide}),x=u.clone(),C=M(u.clone()),y=new Map;r.traverse(e=>{e.isMesh&&(e.material.dispose(),y.set(e.name,e),e.material=e.name==="Lamps"?x:e.name==="Trees"?C:u,e.castShadow=!["Ridges","Trestles","Oysters","FishPens"].includes(e.name),e.receiveShadow=!0,e.geometry.hasAttribute("normal")||e.geometry.computeVertexNormals())}),n.add(r);let p;function U(){p&&p===n.userData.coastalLand&&p.refine?.(null),p=null}function L(e){let i=e(132.2915,34.2011),s=e(132.321,34.1839);return{intersects:(h,f,o)=>h<s.x&&h+o>i.x&&f<s.z&&f+o>i.z,spacing:()=>256,sample:h=>(f,o,v)=>f>i.x&&f<s.x&&o>i.z&&o<s.z?.59:h(f,o,v)}}return{draw(e,i=0){if(r.visible=!!e,!e){U();return}let s=e.projection(132.308349609375,34.19817309627724),h=e.projection(e.lon,e.lat),f=Math.hypot(h.x-s.x,h.z-s.z);r.position.set(s.x,-(e.offset||0),s.z);let o=n.userData.coastalLand;o&&p!==o&&(o.refine?.(L(e.projection)),p=o);let v=new Date((e.epoch||0)+(i+32400)*1e3),b=v.getUTCMonth()+1,z=v.getUTCDate(),m=v.getUTCHours(),S=b===11&&z>=24||b===12||b<=2,k=b===12&&z>=28,g=1-(e.day??1);x.emissive.setRGB(1.6*g,1.19*g,.63*g);for(let[d,c]of y){if(["FishPens","Pond","Oysters","Trestles","Skiffs","Fishers"].includes(d)&&(c.position.y=(e.offset||0)+.085*Math.sin(i*1.21)),d==="Fishers"&&(c.visible=m>=10&&m<13),d==="Dispatch"&&(c.visible=S),d==="YearEnd"&&(c.visible=k),d==="Crew"){c.visible=S&&m>=6&&m<18;let T=Math.sin(i*.58);c.position.x=1.27*T,c.position.z=-5.2*T,c.position.y=.048*Math.cos(9*i)}(d==="Trees"||d==="Village")&&(c.visible=f<7300)}},dispose(){U(),r.removeFromParent();for(let e of y.values())e.geometry.dispose();u.dispose(),x.dispose(),C.dispose()}}}

})();return module.exports.atata(T,ctx)};