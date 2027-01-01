document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var $=Object.defineProperty;var fe=Object.getOwnPropertyDescriptor;var de=Object.getOwnPropertyNames;var pe=Object.prototype.hasOwnProperty;var ue=(o,n)=>{for(var d in n)$(o,d,{get:n[d],enumerable:!0})},me=(o,n,d,w)=>{if(n&&typeof n=="object"||typeof n=="function")for(let P of de(n))!pe.call(o,P)&&P!==d&&$(o,P,{get:()=>n[P],enumerable:!(w=fe(n,P))||w.enumerable});return o};var he=o=>me($({},"__esModule",{value:!0}),o);var ke={};ue(ke,{harborKit:()=>Pe});module.exports=he(ke);var R={file:"areas/harbor-kit-620208c75ef4feb5.js",integrity:"sha384-YgIIx170/rXbCLEhNrtCMm+6F8xeqYHDdph9yESWIW5pFjl682xUvdBhlTkTJyRN"};var O={file:"areas/harbor-materials-160d606425546115.js",integrity:"sha384-Fg1gZCVUYRWjkJhJxXXvut8vjJaBKJzA+hSskDdrd8hVtrjoM6Av0ZwwKACXSO5Q"};var T={file:"areas/harbor-uraga-95bfa8819531c50b.js",integrity:"sha384-lb+ogZUxxQsQRwnE3kzP8ZcBA2otMsZqyUH2LFcxa7yPdQkrveRAjX7XajzfxDEG"};function ae({row:o,area:n,seed:d,base:w,height:P}){let x=0,F,b;for(let S=3,W=o.length-2;S<o.length;W=S,S+=2){let p=o[S]-o[W],U=o[S+1]-o[W+1],L=Math.hypot(p,U);L>x&&(F=p/L,b=U/L,x=L)}if(!x)return null;let v=1/0,M=-1/0,j=1/0,q=-1/0;for(let S=3;S<o.length;S+=2){let W=(F*o[S]+b*o[S+1])*.5,p=(F*o[S+1]-b*o[S])*.5;v=Math.min(v,W),M=Math.max(M,W),j=Math.min(j,p),q=Math.max(q,p)}let I=o[1]+(F*(v+M)-b*(j+q))/2,Q=o[2]+(b*(v+M)+F*(j+q))/2,E=Math.max(M-v,q-j),A=Math.min(M-v,q-j);if(E*A*.976>n||A<12||E/A>4||P<5||P>39)return null;let N=-Math.atan2(b,F)+(M-v<q-j?Math.PI/2:0),z=n>1050&&o[0]<20?ee(E,A,P,d):re(E,A,P);return z?{width:E*.994,depth:A*.994,height:P,base:w,x:I,z:Q,angle:N,name:z,seed:d}:null}function re(o,n,d){return o>72||n>42||o/n>=3?null:d>=30&&o<=56&&n>=16?"PortTower":d>=11?"PortOffice":o<=36&&n<=23?"PortLoft":null}function ee(o,n,d,w){return o>=n&&n>=12&&o/n<=4&&d>=5&&d<=39?o>=83&&n>=37&&n<85&&o<=165&&d>=11&&d<=22&&w>.71?"SpanHall":o>36&&n>=17&&d<23&&o<180&&n<85?o>65&&n>30&&w<.28?"WarehouseSaw":w>.58?"WarehouseFlat":"WarehouseGable":re(o,n,d):null}var ve=Symbol.for("uraga.pier.v1"),H=globalThis[ve]??={parts:new Map,waiting:[],sites:[]};function ye(o,n){let{name:d,x:w,y:P,z:x,top:F}=n,b=H.parts.get(d);if(!b)return;o.dispose(),o.copy(b),o.userData={blender:d};let v=o.attributes.position;if(F!=null){for(let M=0;M<v.count;M++){let j=x+(F-x)*(v.getY(M)+.5);v.setXYZ(M,v.getX(M)*j,v.getY(M)*P,v.getZ(M)*j)}o.computeVertexNormals()}else o.scale(w,P,x);o.computeBoundingBox(),o.computeBoundingSphere()}function ne(o,n,d=1,w=1,P=1,x){let F={name:n,x:d,y:w,z:P,top:x};if(H.parts.has(n)){let v=new o.BufferGeometry;return ye(v,F),v}let b=x!=null?new o.CylinderGeometry(x,P,w,n==="Cable"?6:16):n==="Masonry"?new o.BoxGeometry(d,w,P,2,1,2):n==="Dome"||n==="Globe"||n==="Canopy"||n==="Rock"?new o.SphereGeometry(d,14,10,0,Math.PI*2,0,n==="Dome"?Math.PI/2:Math.PI):new o.BoxGeometry(d,w,P);return globalThis.document&&typeof WeakRef<"u"&&!H.parts.size&&(H.waiting.length>2500&&(H.waiting=H.waiting.filter(v=>v.ref.deref())),H.waiting.push({...F,ref:new WeakRef(b)})),b}function se(o,n,d,{readPack:w,decode:P}={}){let x,F,b,v,M,j,q=!1;function I(){!x||!M||(v.visible=!1,x.add(M))}function Q(){!P||j||(j=P(T,w).then(B=>{let z=B.getObjectByName("UragaFerry");if(!z?.isMesh)throw Error("Missing UragaFerry");if(z.material.dispose(),q){z.geometry.dispose();return}z.material=new o.MeshLambertMaterial({vertexColors:!0,side:o.DoubleSide}),z.layers.enable(12),z.receiveShadow=!0,z.position.set(-2792.15,0,912),M=z,I()}).catch(B=>console.warn("Uraga ferry",B)))}function E(){x=new o.Group,x.name="Uraga \xB7 ferry and brick dock",n.add(x);let B=[],z=[],S=new o.Object3D,W=(e,a)=>Math.max(1.1,F?.(e,a)??2),p=(e,a,c,i,g,y,D,G=0)=>{S.position.set(e,a,c),S.rotation.y=G,S.scale.set(i,g,y),S.updateMatrix(),B.push(S.matrix.clone()),z.push(D)},U=15327949,L=3489860,V=10763311,K=8213824;function X(e,a,c,i,g,y,D,G){p((e+c)/2,y,(a+i)/2,g,D,Math.hypot(c-e,i-a),G,Math.atan2(c-e,i-a))}let _=Math.atan2(114,140),Y=Math.sin(_),r=Math.cos(_),u=(e,a,c,i,g,y,D)=>p(-2960+r*e-Y*c,a,358-Y*e-r*c,i,g,y,D,_),f=W(-3018,289)+.3;u(0,f,90,25.7,.25,180.3,3752776);for(let e of[-1,1]){for(let a=0;a<5;a++)u(e*(9.7+a*.72),f+a*.5+.32,90,.8,a*.44+.6,180.3,10046779+a*525831);u(e*13.25,f+2.85,90,1.3,.32,182,11639427);for(let a=0;a<15;a++)u(e*13,f+3.32,4+a*12,.48,.72,.52,L)}u(0,f+1.3,179,26,3,2,9917252),u(0,2,0,27,6,3,5005660),u(0,5.15,0,27.8,.38,3.3,U);let m=5401701,l=(e,a,c,i,g,y,D=m)=>u(20+e,f+a,47+c,i,g,y,D);for(let e of[-1,1]){l(e*2,.55,0,.32,.22,48,L);for(let a of[-1,1])l(e*2,5.1,a*2,.49,9.2,.49);l(e*1.25,15,0,.52,11,1.5);for(let a=0;a<9;a++)l(0,10+a*1.25,e*.55,3.1,.2,.2)}l(0,9.4,0,5.8,1.6,5.8),l(0,20,0,5,1.4,4.5),l(-7,21.1,0,32,.45,2.4),l(-7,23.3,0,32,.32,2.4);for(let e=0;e<=16;e++)l(9-e*2,22.2,0,.22,2.2,1.94);l(6.7,22.8,0,4.6,3.9,4,6516852),l(-3.4,20.4,1.6,2.35,3,2.75,11906208),l(-3.4,21,3,2,1.1,.1,L),l(-19,16.7,0,.12,8.7,.12,L),l(-19,12.3,0,1.1,.85,.7,13471544);for(let e=-12;e<=12;e+=3)u(e,2,-1.55,.45,5.9,.43,L);X(-2949,305,-2621,713,2,1,4.4,8882561),X(-2950,306,-2622,714,1,3.22,.22,13682855);for(let e=0;e<38;e++){let a=(e+.5)/38,c=-2950+328*a,i=306+408*a;p(c-.61,1.15,i+.47,.9,3.3,1.4,L,_),e%2===0&&p(c+1.25,3.45,i-1,.7,.68,.72,12224818)}for(let[e,a,c]of[[-2811,912,1],[-2619,889,-1]]){p(e+7*c,.36,a,17,.96,3.4,8882054),p(e+15*c,.55,a,4,1.1,11,7430734);for(let g of[-4,4])p(e+16*c,1,a+g,.48,4.5,.48,L);for(let g of[-1,1])p(e+7*c,1.7,a+g*1.6,12,.11,.11,U);for(let g=1;g<=12;g+=2)for(let y of[-1,1])p(e+g*c,1.22,a+1.6*y,.11,1,.11,U);let i=W(e-5*c,a);p(e-5*c,i+1.35,a,6,2.7,4.8,14273959),p(e-5*c,i+2.85,a,7,.42,5.8,3562081),p(e-1.95*c,i+1.5,a,.17,1.9,3.45,L),p(e-1*c,i+2,a+4,.14,5,.14,L),p(e-1*c,i+3.66,a+4,.23,1.32,1,V)}let k=B.length,C=-2792.15,t=912;p(C,.28,t,3.2,1.17,10.8,3419180),p(C,1,t,3.42,.35,10.86,V),p(C,1.35,t,3,.56,8,14928272),p(C,2.06,t,2.7,1.18,7.6,2508112);for(let e=-3;e<=3;e++)for(let a of[-1,1])p(C+1.36*a,2.15,t+e*1.18,.12,1.42,.13,V);p(C,2.84,t,3.5,.22,8.5,12161355),p(C,3.06,t,2.6,.32,8.3,3361608),p(C,3.32,t,1.5,.25,8.2,5006689);let s=B.splice(k),h=z.splice(k);for(let[e,a,c]of[[0,-2630,722],[1,-2635,755],[2,-2640,786]]){X(a,c,a-58,c-14,2.8,.45,1.1,15590343);for(let i=0;i<5;i++){let g=a-10-i*10,y=c-i*2.5-10;p(g,.45,y,3.42,1.26,11.5,i===e?3559526:U,.24),p(g,1.5,y,2.72,1.12,4.8,15788247,.24),p(g,2,y,2.73,.47,3.5,4414312,.24),p(g,7.24,y,.185,14+e-i*.36,.185,13617860),p(g,3.4,y+2,.15,.19,4.6,U,.24)}}for(let[e,a]of[["WarehouseGable",[[-3057,322,17,38,8,_],[-2990,236,19,33,10,_]]],["WarehouseSaw",[[-2889,328,29,78,14,_]]],["PortOffice",[[-2816,404,14,26,10,_],[-2848,874,13,18,7,.08]]]])x.add(d(e,a.map(([c,i,g,y,D,G])=>({x:c,z:i,width:g,depth:y,height:D,angle:G,base:W(c,i)-.5}))));b=new o.InstancedMesh(ne(o,"PierCap"),new o.MeshLambertMaterial,B.length);for(let e=0;e<B.length;e++)b.setMatrixAt(e,B[e]),b.setColorAt(e,new o.Color(z[e]));b.layers.enable(12),b.receiveShadow=!0,x.add(b),v=new o.InstancedMesh(b.geometry,b.material,s.length),s.forEach((e,a)=>{v.setMatrixAt(a,e),v.setColorAt(a,new o.Color(h[a]))}),x.add(v),I()}function A(){if(x){n.remove(x),M?.removeFromParent();for(let B of x.children)B.dispose();b.geometry.dispose(),b.material.dispose(),x=null}}function N(){q=!0,A(),M?.geometry.dispose(),M?.material.dispose()}return{dispose:N,update(B,z){if(B!=="tokyo"||Math.hypot(z.position.x+2760,z.position.z-790)>3600){x&&(x.visible=!1);return}let S=n.userData.uragaCity?.terrainAt?.();S!==F&&(A(),F=S),x||E(),Math.hypot(z.position.x+2792,z.position.z-912)<1200&&Q(),x.visible=!0}}}var ie=({x:o,z:n})=>n>=-49950&&n<-5100&&o>4500+Math.max(0,-n-31e3)*.69&&o<39500,ce=`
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
`;async function Se(o){return Uint8Array.from(atob(await o),n=>n.charCodeAt(0))}async function Pe(o,{scene:n,readPack:d,decode:w}){let[P,x]=await Promise.all([w(R,d),Se(d(O))]),F=await createImageBitmap(new Blob([x],{type:"image/webp"})),b=new o.Texture(F);b.flipY=!1,b.anisotropy=4,b.needsUpdate=!0;let v=new Map,M=new Map,j=new o.MeshLambertMaterial({vertexColors:!0});j.onBeforeCompile=r=>{r.uniforms.portSurfaces={value:b},r.vertexShader=`varying vec3 lotCoord;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lotCoord=position;`),r.fragmentShader=te+`varying vec3 lotCoord;
`+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);
      vec3 wash=portTex(coord*vec2(.24,.023),vec2(1.));
      diffuseColor.rgb*=.92+.16*wash;`)};let q=le(n,j);P.traverse(r=>{if(!r.isMesh)return;r.geometry.applyMatrix4(r.matrixWorld),r.geometry.computeBoundingBox();let u=r.geometry.boundingBox,f=u.getSize(new o.Vector3),m=u.getCenter(new o.Vector3);r.geometry.translate(-m.x,-u.min.y,-m.z),v.set(r.name,{geom:r.geometry,size:f}),r.material.dispose()});for(let r of["WarehouseGable","WarehouseFlat","WarehouseSaw","PortOffice","HabanaCasa","PortLoft","PortTower","SpanHall"])if(!v.has(r))throw Error("Missing model "+r);function I(r,u){let{geom:f,size:m}=v.get(r),l=new o.InstancedMesh(f,j,u.length),k=new o.Object3D,C=new o.Color;return l.name="Port \xB7 "+r,l.layers.enable(12),l.userData.aprons=u,l.receiveShadow=!0,u.forEach(({x:t,z:s,base:h,width:e,depth:a,height:c,angle:i,tint:g,seed:y=.5},D)=>{k.position.set(t,h,s),k.rotation.y=i,k.scale.set(e/m.x,c/m.y,a/m.z),k.updateMatrix(),l.setMatrixAt(D,k.matrix),g!=null?C.set(g).lerp(new o.Color(1,1,1),.46):C.setRGB(.88+y*.2,.94+y*.08,1.06-y*.21),l.setColorAt(D,C)}),l.computeBoundingSphere(),l}function Q(r,u){let f=I("HabanaCasa",r);return f.material=j.clone(),f.material.onBeforeCompile=j.onBeforeCompile,u(f,7200),()=>f.material.dispose()}let E,A="",N=new o.Vector2;function B(r,u){if(!E)return;let f=Math.round(r/60)*60,m=Math.round(u/60)*60,l=[];n.traverseVisible(s=>{if(!s.userData.aprons)return;s.updateWorldMatrix(!0,!1);let h=s.matrixWorld.elements;for(let e of s.userData.aprons){let a=h[12]+e.x,c=h[14]+e.z;Math.abs(a-f)<525&&Math.abs(c-m)<525&&l.push([e,a,c])}});let k=n.userData.coastalShadow?.userData.roadTiles,C=f+"/"+m+"/"+[...k?.keys()??[]].join(",")+"/"+l.map(([,s,h])=>s+","+h).join("/");if(A===C)return;A=C,N.set(f,m);let t=E.image.getContext("2d");t.setTransform(1,0,0,1,0,0),t.fillStyle="black",t.fillRect(0,0,1024,1024),t.translate(512,512),t.scale(1.28,1.28);for(let[{width:s,depth:h,angle:e,name:a},c,i]of l){t.save(),t.translate(c-f,i-m),t.rotate(-e);let g=a==="SpanHall"||(a?.startsWith("Warehouse")??(s>36&&h>17)),y=s/2,D=h/2,G=g?Math.min(18,10+h*.18):2.5;t.fillStyle=g?"#e80000":"#960000";let oe=g?9:3;if(t.fillRect(-y-oe,-D-G,s+2*oe,h+2*G),g){t.lineWidth=.78,t.strokeStyle="#e8cf00";for(let Z of[-1,1]){t.beginPath(),t.moveTo(-y-1,Z*(D+3)),t.lineTo(y+1,Z*(D+3));for(let J=-y+2;J<y;J+=10)t.moveTo(J,Z*(D+3)),t.lineTo(J,Z*(D+9));t.stroke()}}t.restore()}for(let{b:s,roads:h}of k?.values()??[])if(!(!h||f+400<s.x||f-400>s.x+s.w||m+400<s.z||m-400>s.z+s.h)){t.save(),t.translate(s.x-f,s.z-m),t.scale(s.w/512,s.h/512),t.beginPath(),t.rect(0,0,512,512),t.clip();for(let[e,a]of[["street",5],["main",11]])t.lineCap="round",t.lineJoin="round",t.lineWidth=(a+2.4)*512/s.w,t.strokeStyle="#990000",t.stroke(h[e]),t.lineWidth=a*512/s.w,t.strokeStyle="#ff005a",t.stroke(h[e]),e==="main"&&(t.setLineDash([5*512/s.w,6*512/s.w]),t.strokeStyle="#ff975a",t.lineWidth=.5*512/s.w,t.stroke(h[e]),t.setLineDash([]));t.restore()}t.globalCompositeOperation="lighter";for(let[{width:s,depth:h,angle:e},a,c]of l){t.save(),t.translate(a-f,c-m),t.rotate(-e);for(let i of[2.8,1.25,.4])t.fillStyle=i>2?"#00002b":"#000066",t.fillRect(-s/2-i,-h/2-i,s+2*i,h+2*i);t.restore()}t.globalCompositeOperation="source-over",E.needsUpdate=!0}function z(r){if(!r?.isShaderMaterial||M.has(r)||r.fragmentShader.includes("uniform sampler2D portSurfaces;"))return;let u=r.fragmentShader.includes("vec2 quayUV="),f=u?"vec2 quayUV=":"float d=dist*fogDensity;";if(!r.fragmentShader.includes(f)||!u&&!r.fragmentShader.includes("float id=meta.x"))return;if(u&&!E){let k=document.createElement("canvas");k.width=k.height=1024,E=new o.CanvasTexture(k),E.flipY=!1}let m=r.fragmentShader;if(r.uniforms.portSurfaces={value:b},u)r.uniforms.apronMap={value:E},r.uniforms.apronOrigin={value:N},r.fragmentShader=`uniform sampler2D apronMap;uniform vec2 apronOrigin;
`+te+m.replace(f,Me+`
  `+f);else{let k=r===n.userData.uragaCity?.material?ce:"";r.fragmentShader=te+m.replace(f,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
          ${k}
        }
        `+f)}r.needsUpdate=!0;let l=()=>{r.fragmentShader=m,delete r.uniforms.portSurfaces,delete r.uniforms.apronMap,delete r.uniforms.apronOrigin,r.needsUpdate=!0,M.delete(r),r.removeEventListener("dispose",l)};r.addEventListener("dispose",l),M.set(r,l)}let S=new Map;function W(r,u){let f=r.geometry.index;for(let[m,l]of u.hidden)f.array.set(l,m);f.needsUpdate=!0;for(let m of u.parts)m.removeFromParent(),m.dispose();S.delete(r)}function p(r,u){let f=u.map(s=>s.start).join("/"),m=S.get(r);if(m?.stamp===f)return;m&&W(r,m);let l=r.geometry.index,k=[],C=[],t=new Map;for(let s of u){let{start:h,end:e,pose:a}=s;t.has(a.name)||t.set(a.name,[]),t.get(a.name).push(a),k.push([h,l.array.slice(h,e)]),l.array.fill(l.array[h],h,e)}l.needsUpdate=!0;for(let[s,h]of t){let e=I(s,h);r.material===n.userData.uragaCity?.material&&h.every(ie)&&(e.material=q),r.add(e),C.push(e)}S.set(r,{stamp:f,parts:C,hidden:k})}let U,L,V,K=0,X=se(o,n,I,{readPack:d,decode:w});function _(r,u){if(X.update(r,u),!r){if(U){for(let[t,s]of S)W(t,s);for(let t of[...M.values()])t();U=null}return}let{x:f,z:m}=u.position,l=performance.now();if(r===U&&l-K<360&&Math.hypot(f-L,m-V)<48)return;L=f,V=m,K=l,U=r;let k=[];n.traverseVisible(t=>{if(!t.isMesh)return;z(t.material);let s=t.userData.harborPlots;if(!s)return;t.updateWorldMatrix(!0,!1);let h=t.matrixWorld.elements,e=f-h[12],a=m-h[14],c=t.geometry.boundingSphere;if(!(c&&Math.hypot(e-c.center.x,a-c.center.z)>1150+c.radius))for(let i of s){let g=Math.hypot(i.row[1]-e,i.row[2]-a);if(g>1100||(i.pose===void 0&&(i.pose=ae(i)),!i.pose))continue;let y=g/Math.min(90,i.pose.width);y<=24&&k.push({mesh:t,lot:i,score:y})}});let C=new Map;k.sort((t,s)=>t.score-s.score);for(let{mesh:t,lot:s}of k.slice(0,30))C.has(t)||C.set(t,[]),C.get(t).push(s);for(let[t,s]of S)C.has(t)||W(t,s);for(let[t,s]of C)p(t,s.sort((h,e)=>h.start-e.start));B(f,m)}function Y(){_(null),X.dispose(),j.dispose(),q.dispose();for(let r of v.values())r.geom.dispose();E?.dispose(),b.dispose(),F.close(),delete n.userData.harborKit}return n.userData.harborKit={update:_,dispose:Y,oldTown:Q,batch:I,fit:ee}}

})();return module.exports.harborKit(T,ctx)};