document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var x=Object.defineProperty;var R=Object.getOwnPropertyDescriptor;var T=Object.getOwnPropertyNames;var W=Object.prototype.hasOwnProperty;var q=(r,n)=>{for(var e in n)x(r,e,{get:n[e],enumerable:!0})},J=(r,n,e,s)=>{if(n&&typeof n=="object"||typeof n=="function")for(let a of T(n))!W.call(r,a)&&a!==e&&x(r,a,{get:()=>n[a],enumerable:!(s=R(n,a))||s.enumerable});return r};var V=r=>J(x({},"__esModule",{value:!0}),r);var F={};q(F,{sandLevel:()=>_,shodoSights:()=>Z,sights:()=>O});module.exports=V(F);var y={file:"areas/shodosights-sights-26a4e57a4411b65e.js",integrity:"sha384-JqTlekQRtl6GnjiHenQh7KuZ0M+pVojE3iaQUcsjw7NAoU85tGDvXOm1fchN3n/w"};function L(r){let n=r.onBeforeCompile,e=r.customProgramCacheKey();return r.customProgramCacheKey=()=>e+"-crown-v1",r.onBeforeCompile=function(s,...a){n.call(this,s,...a),s.vertexShader=`varying vec4 crownPatch;
`+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 branchP=position;
      #ifdef USE_INSTANCING
        branchP=(instanceMatrix*vec4(branchP,1.)).xyz;
      #endif
      // No changes to the local trunk anchor, projected footprint or bounds.
      crownPatch=vec4(branchP.x+.69*branchP.z,branchP.y-.52*branchP.z,
        .48+.52*normal.y,.5+.5*sin(dot(branchP.xz,vec2(.127,.174))));
    `),s.fragmentShader=`varying vec4 crownPatch;
`+s.fragmentShader.replace("#include <color_fragment>",`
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
    `)},r}var O={angel:[134.188385,34.477031],maze:[134.18684,34.483752],olive:[134.272542,34.471494],gorge:[134.298978,34.513523],soy:[134.31932,34.467186],film:[134.28576,34.445618]},k=Math.PI/180;function _(r){return r.tide==="high"?1.15:r.tide==="low"?-1.15:Math.max(-1.15,Math.min(1.15,r.sandOffset??r.offset??0))}function Y(){let r=[],n=(e,s,a,o)=>r.push({part:e,place:s,range:a,rows:o});for(let e of["Tombolo","Yoshima","Shore"])n(e,"angel",8e3,[[0,0]]);n("Temple","maze",7500,[[0,0]]),n("Windmill","olive",7400,[[0,0,-18]]),n("Movie","film",6100,[[0,0]]);for(let e=0;e<3;e++){let s=[];for(let a=-3;a<=3;a++)for(let o=-3;o<=2;o++)(o+2*a+12)%3!==e||Math.hypot(o*34,a*21)<29||s.push([o*31+a*11,a*21-o*8,((o+a)%2?73:9)+6*e,.85+(o*a+12)%5*.06]);n("Street"+e,"maze",5100,s),n("Store"+e,"soy",7200,[[0,-71+34*e,-1],[-83,-65+35*e,1],[60,-32+31*e,4,.85]])}for(let e=0;e<4;e++){let s=[];for(let o=-10;o<=10;o++)for(let i=-5;i<=6;i++)(o*7+i+90)%4!==e||Math.hypot(o,i)<3.3||s.push([9*o+2*i+1.3*Math.cos(o*73+i),9*i-2*o+.8*Math.sin(o-i*113),13*o+23*i,.93+.16*Math.cos(o*21-i)]);n("Olive"+e,"olive",3700,s);let a=[];for(let o=0;o<5;o++){let i=e+4*o,f=i%2===0;a.push([(f?-1:1)*(105+43*Math.cos(i*1.1))+(i-9)*12,-183+(i>>1)*49,f?14:-15,.67+.24*Math.sin(i*.83)])}n("Ridge"+e,"gorge",19e3,a)}return r}async function Z(r,{scene:n,decode:e,readPack:s}){let a=await e(y,s),o=new Map,i=new r.MeshLambertMaterial({vertexColors:!0,side:r.DoubleSide}),f=L(i.clone());a.traverse(t=>{t.isMesh&&(o.set(t.name,t.geometry),t.material.dispose())});let h=new r.Group,d=new r.Object3D,M=Y();h.name="Shodoshima coastal views",h.visible=!1;for(let t of M){let g=o.get(t.part);if(!g?.attributes.color)throw Error("Shodoshima GLB: "+t.part);let l=t.rows.length===1?new r.Mesh(g,i):new r.InstancedMesh(g,i,t.rows.length);t.part.startsWith("Olive")&&(l.material=f),l.name=t.part,l.receiveShadow=!0,l.visible=!1,h.add(l),t.obj=l}n.add(h);let S=-1/0,P;function D(t,g=0){if(h.visible=!!t,!t)return;let l=t.projection,U=l(t.lon,t.lat),N=_(t),m=t.offset??0,C=performance.now(),j=C-S>720||P!==t.ground;j&&(S=C,P=t.ground);for(let{place:b,rows:z,range:B,obj:c,part:E}of M){let{x:p,z:u}=l(...O[b]),G=Math.hypot(p-U.x,u-U.z)<=B,A=j||!c.visible;if(c.visible=G,!!G){if(b==="angel"){c.position.set(p,E==="Shore"?-m:-N,u);continue}if(c.position.set(p,(c.userData.level??0)-m,u),!!A){if(!c.isInstancedMesh){let v=t.ground?.(p,u)??2.1;c.rotation.y=(z[0][2]??0)*k,c.position.y=v-m,c.userData.level=v;continue}z.forEach(([v,I,H=0,K=1],Q)=>{let w=t.ground?.(p+v,u+I)??2.1;b==="gorge"&&w<80&&(w=-250),d.position.set(v,w,I),d.rotation.y=H*k,d.scale.setScalar(K),d.updateMatrix(),c.setMatrixAt(Q,d.matrix)}),c.instanceMatrix.needsUpdate=!0,c.computeBoundingSphere()}}}}return{draw:D,dispose(){n.remove(h);for(let t of h.children)t.isInstancedMesh&&t.dispose();for(let t of o.values())t.dispose();i.dispose(),f.dispose()}}}

})();return module.exports.shodoSights(T,ctx)};