document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var $=Object.defineProperty;var fe=Object.getOwnPropertyDescriptor;var de=Object.getOwnPropertyNames;var pe=Object.prototype.hasOwnProperty;var ue=(o,n)=>{for(var d in n)$(o,d,{get:n[d],enumerable:!0})},me=(o,n,d,w)=>{if(n&&typeof n=="object"||typeof n=="function")for(let k of de(n))!pe.call(o,k)&&k!==d&&$(o,k,{get:()=>n[k],enumerable:!(w=fe(n,k))||w.enumerable});return o};var he=o=>me($({},"__esModule",{value:!0}),o);var ke={};ue(ke,{harborKit:()=>Pe});module.exports=he(ke);var R={file:"areas/harbor-kit-620208c75ef4feb5.js",integrity:"sha384-YgIIx170/rXbCLEhNrtCMm+6F8xeqYHDdph9yESWIW5pFjl682xUvdBhlTkTJyRN"};var O={file:"areas/harbor-materials-160d606425546115.js",integrity:"sha384-Fg1gZCVUYRWjkJhJxXXvut8vjJaBKJzA+hSskDdrd8hVtrjoM6Av0ZwwKACXSO5Q"};var H={file:"areas/harbor-uraga-95bfa8819531c50b.js",integrity:"sha384-lb+ogZUxxQsQRwnE3kzP8ZcBA2otMsZqyUH2LFcxa7yPdQkrveRAjX7XajzfxDEG"};function ae({row:o,area:n,seed:d,base:w,height:k}){let b=0,F,x;for(let M=3,E=o.length-2;M<o.length;E=M,M+=2){let p=o[M]-o[E],q=o[M+1]-o[E+1],A=Math.hypot(p,q);A>b&&(F=p/A,x=q/A,b=A)}if(!b)return null;let y=1/0,S=-1/0,P=1/0,L=-1/0;for(let M=3;M<o.length;M+=2){let E=(F*o[M]+x*o[M+1])*.5,p=(F*o[M+1]-x*o[M])*.5;y=Math.min(y,E),S=Math.max(S,E),P=Math.min(P,p),L=Math.max(L,p)}let _=o[1]+(F*(y+S)-x*(P+L))/2,Q=o[2]+(x*(y+S)+F*(P+L))/2,W=Math.max(S-y,L-P),U=Math.min(S-y,L-P);if(W*U*.976>n||U<12||W/U>4||k<5||k>39)return null;let N=-Math.atan2(x,F)+(S-y<L-P?Math.PI/2:0),j=n>1050&&o[0]<20?ee(W,U,k,d):re(W,U,k);return j?{width:W*.994,depth:U*.994,height:k,base:w,x:_,z:Q,angle:N,name:j,seed:d}:null}function re(o,n,d){return o>72||n>42||o/n>=3?null:d>=30&&o<=56&&n>=16?"PortTower":d>=11?"PortOffice":o<=36&&n<=23?"PortLoft":null}function ee(o,n,d,w){return o>=n&&n>=12&&o/n<=4&&d>=5&&d<=39?o>=83&&n>=37&&n<85&&o<=165&&d>=11&&d<=22&&w>.71?"SpanHall":o>36&&n>=17&&d<23&&o<180&&n<85?o>65&&n>30&&w<.28?"WarehouseSaw":w>.58?"WarehouseFlat":"WarehouseGable":re(o,n,d):null}var ve=Symbol.for("uraga.pier.v1"),T=globalThis[ve]??={parts:new Map,waiting:[],sites:[]};function ye(o,n){let{name:d,x:w,y:k,z:b,top:F}=n,x=T.parts.get(d);if(!x)return;let y=o.getAttribute("plantPhase");o.dispose(),o.copy(x),y&&o.setAttribute("plantPhase",y),o.userData={blender:d};let S=o.attributes.position;if(F!=null){for(let P=0;P<S.count;P++){let L=b+(F-b)*(S.getY(P)+.5);S.setXYZ(P,S.getX(P)*L,S.getY(P)*k,S.getZ(P)*L)}o.computeVertexNormals()}else o.scale(w,k,b);o.computeBoundingBox(),o.computeBoundingSphere()}function ne(o,n,d=1,w=1,k=1,b){let F={name:n,x:d,y:w,z:k,top:b};if(T.parts.has(n)){let y=new o.BufferGeometry;return ye(y,F),y}let x=b!=null?new o.CylinderGeometry(b,k,w,n==="Cable"?6:16):n==="Masonry"?new o.BoxGeometry(d,w,k,2,1,2):n==="Dome"||n==="Globe"||n==="Canopy"||n==="Grove"||n==="Basalt"||n==="Rock"?new o.SphereGeometry(d,14,10,0,Math.PI*2,0,n==="Dome"?Math.PI/2:Math.PI):new o.BoxGeometry(d,w,k);if(["Grove","Basalt","Revetment","WaveArmour"].includes(n)){let y=new Float32Array(x.attributes.position.count*3).fill(1);x.setAttribute("color",new o.Float32BufferAttribute(y,3))}return globalThis.document&&typeof WeakRef<"u"&&!T.parts.size&&(T.waiting.length>2500&&(T.waiting=T.waiting.filter(y=>y.ref.deref())),T.waiting.push({...F,ref:new WeakRef(x)})),x}function se(o,n,d,{readPack:w,decode:k}={}){let b,F,x,y,S,P,L=!1;function _(){!b||!S||(y.visible=!1,b.add(S))}function Q(){!k||P||(P=k(H,w).then(B=>{let j=B.getObjectByName("UragaFerry");if(!j?.isMesh)throw Error("Missing UragaFerry");if(j.material.dispose(),L){j.geometry.dispose();return}j.material=new o.MeshLambertMaterial({vertexColors:!0,side:o.DoubleSide}),j.layers.enable(12),j.receiveShadow=!0,j.position.set(-2792.15,0,912),S=j,_()}).catch(B=>console.warn("Uraga ferry",B)))}function W(){b=new o.Group,b.name="Uraga \xB7 ferry and brick dock",n.add(b);let B=[],j=[],M=new o.Object3D,E=(e,a)=>Math.max(1.1,F?.(e,a)??2),p=(e,a,c,i,g,v,D,I=0)=>{M.position.set(e,a,c),M.rotation.y=I,M.scale.set(i,g,v),M.updateMatrix(),B.push(M.matrix.clone()),j.push(D)},q=15327949,A=3489860,V=10763311,K=8213824;function X(e,a,c,i,g,v,D,I){p((e+c)/2,v,(a+i)/2,g,D,Math.hypot(c-e,i-a),I,Math.atan2(c-e,i-a))}let G=Math.atan2(114,140),Y=Math.sin(G),r=Math.cos(G),u=(e,a,c,i,g,v,D)=>p(-2960+r*e-Y*c,a,358-Y*e-r*c,i,g,v,D,G),f=E(-3018,289)+.3;u(0,f,90,25.7,.25,180.3,3752776);for(let e of[-1,1]){for(let a=0;a<5;a++)u(e*(9.7+a*.72),f+a*.5+.32,90,.8,a*.44+.6,180.3,10046779+a*525831);u(e*13.25,f+2.85,90,1.3,.32,182,11639427);for(let a=0;a<15;a++)u(e*13,f+3.32,4+a*12,.48,.72,.52,A)}u(0,f+1.3,179,26,3,2,9917252),u(0,2,0,27,6,3,5005660),u(0,5.15,0,27.8,.38,3.3,q);let m=5401701,l=(e,a,c,i,g,v,D=m)=>u(20+e,f+a,47+c,i,g,v,D);for(let e of[-1,1]){l(e*2,.55,0,.32,.22,48,A);for(let a of[-1,1])l(e*2,5.1,a*2,.49,9.2,.49);l(e*1.25,15,0,.52,11,1.5);for(let a=0;a<9;a++)l(0,10+a*1.25,e*.55,3.1,.2,.2)}l(0,9.4,0,5.8,1.6,5.8),l(0,20,0,5,1.4,4.5),l(-7,21.1,0,32,.45,2.4),l(-7,23.3,0,32,.32,2.4);for(let e=0;e<=16;e++)l(9-e*2,22.2,0,.22,2.2,1.94);l(6.7,22.8,0,4.6,3.9,4,6516852),l(-3.4,20.4,1.6,2.35,3,2.75,11906208),l(-3.4,21,3,2,1.1,.1,A),l(-19,16.7,0,.12,8.7,.12,A),l(-19,12.3,0,1.1,.85,.7,13471544);for(let e=-12;e<=12;e+=3)u(e,2,-1.55,.45,5.9,.43,A);X(-2949,305,-2621,713,2,1,4.4,8882561),X(-2950,306,-2622,714,1,3.22,.22,13682855);for(let e=0;e<38;e++){let a=(e+.5)/38,c=-2950+328*a,i=306+408*a;p(c-.61,1.15,i+.47,.9,3.3,1.4,A,G),e%2===0&&p(c+1.25,3.45,i-1,.7,.68,.72,12224818)}for(let[e,a,c]of[[-2811,912,1],[-2619,889,-1]]){p(e+7*c,.36,a,17,.96,3.4,8882054),p(e+15*c,.55,a,4,1.1,11,7430734);for(let g of[-4,4])p(e+16*c,1,a+g,.48,4.5,.48,A);for(let g of[-1,1])p(e+7*c,1.7,a+g*1.6,12,.11,.11,q);for(let g=1;g<=12;g+=2)for(let v of[-1,1])p(e+g*c,1.22,a+1.6*v,.11,1,.11,q);let i=E(e-5*c,a);p(e-5*c,i+1.35,a,6,2.7,4.8,14273959),p(e-5*c,i+2.85,a,7,.42,5.8,3562081),p(e-1.95*c,i+1.5,a,.17,1.9,3.45,A),p(e-1*c,i+2,a+4,.14,5,.14,A),p(e-1*c,i+3.66,a+4,.23,1.32,1,V)}let C=B.length,z=-2792.15,t=912;p(z,.28,t,3.2,1.17,10.8,3419180),p(z,1,t,3.42,.35,10.86,V),p(z,1.35,t,3,.56,8,14928272),p(z,2.06,t,2.7,1.18,7.6,2508112);for(let e=-3;e<=3;e++)for(let a of[-1,1])p(z+1.36*a,2.15,t+e*1.18,.12,1.42,.13,V);p(z,2.84,t,3.5,.22,8.5,12161355),p(z,3.06,t,2.6,.32,8.3,3361608),p(z,3.32,t,1.5,.25,8.2,5006689);let s=B.splice(C),h=j.splice(C);for(let[e,a,c]of[[0,-2630,722],[1,-2635,755],[2,-2640,786]]){X(a,c,a-58,c-14,2.8,.45,1.1,15590343);for(let i=0;i<5;i++){let g=a-10-i*10,v=c-i*2.5-10;p(g,.45,v,3.42,1.26,11.5,i===e?3559526:q,.24),p(g,1.5,v,2.72,1.12,4.8,15788247,.24),p(g,2,v,2.73,.47,3.5,4414312,.24),p(g,7.24,v,.185,14+e-i*.36,.185,13617860),p(g,3.4,v+2,.15,.19,4.6,q,.24)}}for(let[e,a]of[["WarehouseGable",[[-3057,322,17,38,8,G],[-2990,236,19,33,10,G]]],["WarehouseSaw",[[-2889,328,29,78,14,G]]],["PortOffice",[[-2816,404,14,26,10,G],[-2848,874,13,18,7,.08]]]])b.add(d(e,a.map(([c,i,g,v,D,I])=>({x:c,z:i,width:g,depth:v,height:D,angle:I,base:E(c,i)-.5}))));x=new o.InstancedMesh(ne(o,"PierCap"),new o.MeshLambertMaterial,B.length);for(let e=0;e<B.length;e++)x.setMatrixAt(e,B[e]),x.setColorAt(e,new o.Color(j[e]));x.layers.enable(12),x.receiveShadow=!0,b.add(x),y=new o.InstancedMesh(x.geometry,x.material,s.length),s.forEach((e,a)=>{y.setMatrixAt(a,e),y.setColorAt(a,new o.Color(h[a]))}),b.add(y),_()}function U(){if(b){n.remove(b),S?.removeFromParent();for(let B of b.children)B.dispose();x.geometry.dispose(),x.material.dispose(),b=null}}function N(){L=!0,U(),S?.geometry.dispose(),S?.material.dispose()}return{dispose:N,update(B,j){if(B!=="tokyo"||Math.hypot(j.position.x+2760,j.position.z-790)>3600){b&&(b.visible=!1);return}let M=n.userData.uragaCity?.terrainAt?.();M!==F&&(U(),F=M),b||W(),Math.hypot(j.position.x+2792,j.position.z-912)<1200&&Q(),b.visible=!0}}}var ie=({x:o,z:n})=>n>=-49950&&n<-5100&&o>4500+Math.max(0,-n-31e3)*.69&&o<39500,ce=`
  if(wp.z>=-49950. && wp.z<-5100. && wp.x<39500. && wp.x>4500.+max(0.,-wp.z-31000.)*.69){
    float weight=1.-smoothstep(550.,1330.,dist);
    float base=smoothstep(.0,2.6,st.y);
    float variation=fract(id*53.);
    if(id<0.){
      // Ring welds, a sun-faded shoulder and runoff streaks below the rim.
      float span=max(.001,fwidth(st.y));
      float seam=band((st.y+.45)/2.4,.021,span/2.4);
      float runoff=rand2(floor(wp.xz*1.7))*exp(-abs(h-st.y)*.4);
      float rim=smoothstep(h-2.2,h-.45,st.y);
      vec3 enamel=mix(vec3(.86,.94,1.04),vec3(1.05,1.01,.895),variation);
      if(N.y>.5)c*=mix(vec3(1.),enamel*(.87+.072*band(st.x*.25,.06,metre.x*.25)),weight);
      else c*=mix(vec3(1.),enamel*(1.-.14*seam-.15*rim-.19*runoff*closeFace),weight);
    }else if(N.y>.5){
      vec3 coat=mix(vec3(.79,.92,1.),vec3(1.08,.97,.87),variation);
      float rib=band(st.x*.4,.06,metre.x*.4);
      float bay=band(st.y*.1,.018,metre.y*.1);
      c*=mix(vec3(1.),coat*(.92+.13*sun+closeFace*(.058*rib-.135*bay)),weight);
    }else{
      float eave=1.-smoothstep(.15,1.4,h-st.y);
      c*=1.-weight*(.16*(1.-base)+.15*eave);
      if(id>2.){
        float seam=band(st.x/8.,.014,metre.x/8.);
        float salt=rand2(vec2(floor(st.x*.63),floor(id*127.)))*(1.-smoothstep(.15,3.,st.y));
        c*=mix(vec3(1.),mix(vec3(.95,1.,1.03),vec3(1.1,1.04,.96),variation)*(1.-closeFace*(.2*seam+.16*salt)),weight);
      }
    }
  }
`,we=`
  float cbFold(float cycles){
    float span=max(fwidth(cycles),.001);
    return cos(cycles*6.2831853)*(1.-smoothstep(.10,.44,span));
  }
  float cbGlint(vec3 n,vec3 eye){
    #if NUM_DIR_LIGHTS > 0
      vec3 halfDir=normalize(eye+directionalLights[0].direction);
      return pow(clamp(dot(n,halfDir),.0,1.),18.);
    #else
      return .0;
    #endif
  }
`;function le(o,n){let d=n.clone();return d.name="\u5343\u8449\u4E2D\u592E\u30FB\u5EFA\u7269",d.onBeforeCompile=w=>{n.onBeforeCompile(w),w.vertexShader=`varying float cbSeed;
`+w.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      cbSeed=fract(dot(mod(floor(instanceMatrix[3].xz),251.),vec2(.317,.151)));
    `),w.fragmentShader=`varying float cbSeed;
`+w.fragmentShader.replace("void main()",we+"void main()").replace("#include <opaque_fragment>",`
      vec3 cbEye=normalize(vViewPosition);
      float cbUp=inverseTransformDirection(normal,viewMatrix).y;
      float cbSheen=cbGlint(normal,cbEye);
      float cbSky=1.-abs(dot(cbEye,normal));
      float cbH=lotCoord.y;
      if(cbUp>.66){
        // Broad zinc sheets, repeated raised ribs and lighter sunlit ridges.
        float ridge=cbFold(lotCoord.x*1.25);
        float span=cbFold(lotCoord.x*.25+.2);
        vec3 pigment=mix(vec3(.79,.93,1.08),vec3(1.12,1.03,.92),cbSeed);
        outgoingLight*=pigment*(.94+.13*ridge+.064*span+.36*cbSheen+.13*cbSky);
      }else if(abs(cbUp)<.4){
        float u=lotCoord.x+lotCoord.z;
        float rib=cbFold(u*2.);
        float streak=.5+.5*cbFold(u*.63+.12*cos(u*1.38));
        float foot=1.-smoothstep(.12,2.45,cbH);
        float glass=(1.-smoothstep(.042,.097,vColor.r))*smoothstep(.01,.034,vColor.b);
        float lintel=exp(-2.65*abs(cbH-9.10));
        vec3 paint=mix(vec3(.95,1.01,1.05),vec3(1.15,1.08,.98),cbSeed);
        outgoingLight*=paint*(1.12+.14*rib-.26*lintel-.28*foot-.12*streak*(foot+.3));
        // Sky reflected in recessed glass. Scale with ambient light so that
        // dark panes remain dark at night. Leave door panels and mullions dry.
        #if NUM_HEMI_LIGHTS > 0
          outgoingLight+=glass*vec3(.028,.049,.062)*(.72+cbSky+.61*cbSheen)*hemisphereLights[0].skyColor;
        #endif
      }
      #include <opaque_fragment>
    `),o.userData.shadeChiba?.(w)},d}var te=`
uniform sampler2D portSurfaces;
vec3 portTex(vec2 p,vec2 tile){
  vec2 q=abs(fract(.5*p)*2.-1.);
  return texture2D(portSurfaces,tile*.5+.019+.462*q).rgb;
}
`,Me=`
  if(d<1500.){
    float nearPort=1.-smoothstep(240.,1500.,d);
    vec2 q=wp.xz;
    float green=smoothstep(.018,.095,col.g-max(col.b,col.r*.96));
    float lightness=dot(col,vec3(.27,.61,.12));
    float street=1.-smoothstep(.26,.51,lightness);
    vec3 coat=mix(portTex(q/21.,vec2(0.)),portTex(q/14.,vec2(1.,0.)),street);
    coat*=.74+.17*max(sun,0.)+.1*n.y;
    vec3 turf=portTex(q/16.,vec2(0.,1.))*.84;
    vec3 mottling=portTex(mat2(.8,.6,-.6,.8)*q/85.,vec2(0.,1.));
    turf*=clamp(.65+.83*mottling,vec3(.8),vec3(1.18));
    vec3 surf=mix(coat,turf,green);
    float amount=mix(.35,.42,green);
    // Preserve natural cliffs. Only low, nearly vertical cut faces get salt stains.
    if(abs(n.y)<.14 && wp.y<3.6){
      float edge=abs(n.x)>abs(n.z)?wp.z:wp.x;
      surf=portTex(vec2(edge/12.,1.-wp.y/5.),vec2(1.))*(.45+.27*max(sun,0.)+.2*smoothstep(.16,1.,wp.y));
      amount=.62;
    }else amount*=smoothstep(.35,.91,n.y);
    col=mix(col,surf,nearPort*amount);
    vec2 apronST=(wp.xz-apronOrigin)*.00125+.5;
    vec2 apronMargin=min(apronST,1.-apronST);
    float focus=smoothstep(.0,.095,min(apronMargin.x,apronMargin.y))*smoothstep(.46,.94,n.y);
    if(focus>.001){
      vec3 lotMask=texture2D(apronMap,apronST).rgb;
      vec3 paved=mix(portTex(q/23.,vec2(0.)),portTex(q/17.,vec2(1.,0.)),.62);
      // Joint detail belongs to the concrete yard only, and fades to a
      // smooth average well before a joint drops below a pixel.
      vec2 jointST=q*vec2(.155,.21);
      vec2 aa=max(fwidth(jointST),.0001);
      vec2 seam=1.-smoothstep(vec2(0.),aa+.004,abs(fract(jointST+.5)-.5));
      vec2 weight=(1.-smoothstep(vec2(.012),vec2(.085),aa))*seam;
      paved*=1.-.14*max(weight.x,weight.y)*(1.-smoothstep(.0,.28,lotMask.b));
      col=mix(col,paved*(.77+.22*max(sun,0.)),focus*lotMask.r*.87);
      col=mix(col,vec3(.83,.76,.51),focus*lotMask.g*.56);
      col*=1.-vec3(.40,.36,.29)*lotMask.b*focus;
    }
  }
`;async function Se(o){return Uint8Array.from(atob(await o),n=>n.charCodeAt(0))}async function Pe(o,{scene:n,readPack:d,decode:w}){let[k,b]=await Promise.all([w(R,d),Se(d(O))]),F=await createImageBitmap(new Blob([b],{type:"image/webp"})),x=new o.Texture(F);x.flipY=!1,x.anisotropy=4,x.needsUpdate=!0;let y=new Map,S=new Map,P=new o.MeshLambertMaterial({vertexColors:!0});P.onBeforeCompile=r=>{r.uniforms.portSurfaces={value:x},r.vertexShader=`varying vec3 lotCoord;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lotCoord=position;`),r.fragmentShader=te+`varying vec3 lotCoord;
`+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);
      vec3 wash=portTex(coord*vec2(.24,.023),vec2(1.));
      diffuseColor.rgb*=.92+.16*wash;`)};let L=le(n,P);k.traverse(r=>{if(!r.isMesh)return;r.geometry.applyMatrix4(r.matrixWorld),r.geometry.computeBoundingBox();let u=r.geometry.boundingBox,f=u.getSize(new o.Vector3),m=u.getCenter(new o.Vector3);r.geometry.translate(-m.x,-u.min.y,-m.z),y.set(r.name,{geom:r.geometry,size:f}),r.material.dispose()});for(let r of["WarehouseGable","WarehouseFlat","WarehouseSaw","PortOffice","HabanaCasa","PortLoft","PortTower","SpanHall"])if(!y.has(r))throw Error("Missing model "+r);function _(r,u){let{geom:f,size:m}=y.get(r),l=new o.InstancedMesh(f,P,u.length),C=new o.Object3D,z=new o.Color;return l.name="Port \xB7 "+r,l.layers.enable(12),l.userData.aprons=u,l.receiveShadow=!0,u.forEach(({x:t,z:s,base:h,width:e,depth:a,height:c,angle:i,tint:g,seed:v=.5},D)=>{C.position.set(t,h,s),C.rotation.y=i,C.scale.set(e/m.x,c/m.y,a/m.z),C.updateMatrix(),l.setMatrixAt(D,C.matrix),g!=null?z.set(g).lerp(new o.Color(1,1,1),.46):z.setRGB(.88+v*.2,.94+v*.08,1.06-v*.21),l.setColorAt(D,z)}),l.computeBoundingSphere(),l}function Q(r,u){let f=_("HabanaCasa",r);return f.material=P.clone(),f.material.onBeforeCompile=P.onBeforeCompile,u(f,7200),()=>f.material.dispose()}let W,U="",N=new o.Vector2;function B(r,u){if(!W)return;let f=Math.round(r/60)*60,m=Math.round(u/60)*60,l=[];n.traverseVisible(s=>{if(!s.userData.aprons)return;s.updateWorldMatrix(!0,!1);let h=s.matrixWorld.elements;for(let e of s.userData.aprons){let a=h[12]+e.x,c=h[14]+e.z;Math.abs(a-f)<525&&Math.abs(c-m)<525&&l.push([e,a,c])}});let C=n.userData.coastalShadow?.userData.roadTiles,z=f+"/"+m+"/"+[...C?.keys()??[]].join(",")+"/"+l.map(([,s,h])=>s+","+h).join("/");if(U===z)return;U=z,N.set(f,m);let t=W.image.getContext("2d");t.setTransform(1,0,0,1,0,0),t.fillStyle="black",t.fillRect(0,0,1024,1024),t.translate(512,512),t.scale(1.28,1.28);for(let[{width:s,depth:h,angle:e,name:a},c,i]of l){t.save(),t.translate(c-f,i-m),t.rotate(-e);let g=a==="SpanHall"||(a?.startsWith("Warehouse")??(s>36&&h>17)),v=s/2,D=h/2,I=g?Math.min(18,10+h*.18):2.5;t.fillStyle=g?"#e80000":"#960000";let oe=g?9:3;if(t.fillRect(-v-oe,-D-I,s+2*oe,h+2*I),g){t.lineWidth=.78,t.strokeStyle="#e8cf00";for(let Z of[-1,1]){t.beginPath(),t.moveTo(-v-1,Z*(D+3)),t.lineTo(v+1,Z*(D+3));for(let J=-v+2;J<v;J+=10)t.moveTo(J,Z*(D+3)),t.lineTo(J,Z*(D+9));t.stroke()}}t.restore()}for(let{b:s,roads:h}of C?.values()??[])if(!(!h||f+400<s.x||f-400>s.x+s.w||m+400<s.z||m-400>s.z+s.h)){t.save(),t.translate(s.x-f,s.z-m),t.scale(s.w/512,s.h/512),t.beginPath(),t.rect(0,0,512,512),t.clip();for(let[e,a]of[["street",5],["main",11]])t.lineCap="round",t.lineJoin="round",t.lineWidth=(a+2.4)*512/s.w,t.strokeStyle="#990000",t.stroke(h[e]),t.lineWidth=a*512/s.w,t.strokeStyle="#ff005a",t.stroke(h[e]),e==="main"&&(t.setLineDash([5*512/s.w,6*512/s.w]),t.strokeStyle="#ff975a",t.lineWidth=.5*512/s.w,t.stroke(h[e]),t.setLineDash([]));t.restore()}t.globalCompositeOperation="lighter";for(let[{width:s,depth:h,angle:e},a,c]of l){t.save(),t.translate(a-f,c-m),t.rotate(-e);for(let i of[2.8,1.25,.4])t.fillStyle=i>2?"#00002b":"#000066",t.fillRect(-s/2-i,-h/2-i,s+2*i,h+2*i);t.restore()}t.globalCompositeOperation="source-over",W.needsUpdate=!0}function j(r){if(!r?.isShaderMaterial||S.has(r)||r.fragmentShader.includes("uniform sampler2D portSurfaces;"))return;let u=r.fragmentShader.includes("vec2 quayUV="),f=u?"vec2 quayUV=":"float d=dist*fogDensity;";if(!r.fragmentShader.includes(f)||!u&&!r.fragmentShader.includes("float id=meta.x"))return;if(u&&!W){let C=document.createElement("canvas");C.width=C.height=1024,W=new o.CanvasTexture(C),W.flipY=!1}let m=r.fragmentShader;if(r.uniforms.portSurfaces={value:x},u)r.uniforms.apronMap={value:W},r.uniforms.apronOrigin={value:N},r.fragmentShader=`uniform sampler2D apronMap;uniform vec2 apronOrigin;
`+te+m.replace(f,Me+`
  `+f);else{let C=r===n.userData.uragaCity?.material?ce:"";r.fragmentShader=te+m.replace(f,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
          ${C}
        }
        `+f)}r.needsUpdate=!0;let l=()=>{r.fragmentShader=m,delete r.uniforms.portSurfaces,delete r.uniforms.apronMap,delete r.uniforms.apronOrigin,r.needsUpdate=!0,S.delete(r),r.removeEventListener("dispose",l)};r.addEventListener("dispose",l),S.set(r,l)}let M=new Map;function E(r,u){let f=r.geometry.index;for(let[m,l]of u.hidden)f.array.set(l,m);f.needsUpdate=!0;for(let m of u.parts)m.removeFromParent(),m.dispose();M.delete(r)}function p(r,u){let f=u.map(s=>s.start).join("/"),m=M.get(r);if(m?.stamp===f)return;m&&E(r,m);let l=r.geometry.index,C=[],z=[],t=new Map;for(let s of u){let{start:h,end:e,pose:a}=s;t.has(a.name)||t.set(a.name,[]),t.get(a.name).push(a),C.push([h,l.array.slice(h,e)]),l.array.fill(l.array[h],h,e)}l.needsUpdate=!0;for(let[s,h]of t){let e=_(s,h);r.material===n.userData.uragaCity?.material&&h.every(ie)&&(e.material=L),r.add(e),z.push(e)}M.set(r,{stamp:f,parts:z,hidden:C})}let q,A,V,K=0,X=se(o,n,_,{readPack:d,decode:w});function G(r,u){if(X.update(r,u),!r){if(q){for(let[t,s]of M)E(t,s);for(let t of[...S.values()])t();q=null}return}let{x:f,z:m}=u.position,l=performance.now();if(r===q&&l-K<360&&Math.hypot(f-A,m-V)<48)return;A=f,V=m,K=l,q=r;let C=[];n.traverseVisible(t=>{if(!t.isMesh)return;j(t.material);let s=t.userData.harborPlots;if(!s)return;t.updateWorldMatrix(!0,!1);let h=t.matrixWorld.elements,e=f-h[12],a=m-h[14],c=t.geometry.boundingSphere;if(!(c&&Math.hypot(e-c.center.x,a-c.center.z)>1150+c.radius))for(let i of s){let g=Math.hypot(i.row[1]-e,i.row[2]-a);if(g>1100||(i.pose===void 0&&(i.pose=ae(i)),!i.pose))continue;let v=g/Math.min(90,i.pose.width);v<=24&&C.push({mesh:t,lot:i,score:v})}});let z=new Map;C.sort((t,s)=>t.score-s.score);for(let{mesh:t,lot:s}of C.slice(0,30))z.has(t)||z.set(t,[]),z.get(t).push(s);for(let[t,s]of M)z.has(t)||E(t,s);for(let[t,s]of z)p(t,s.sort((h,e)=>h.start-e.start));B(f,m)}function Y(){G(null),X.dispose(),P.dispose(),L.dispose();for(let r of y.values())r.geom.dispose();W?.dispose(),x.dispose(),F.close(),delete n.userData.harborKit}return n.userData.harborKit={update:G,dispose:Y,oldTown:Q,batch:_,fit:ee}}

})();return module.exports.harborKit(T,ctx)};