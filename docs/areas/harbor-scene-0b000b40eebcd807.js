document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var ee=Object.defineProperty;var pe=Object.getOwnPropertyDescriptor;var de=Object.getOwnPropertyNames;var me=Object.prototype.hasOwnProperty;var he=(o,n)=>{for(var u in n)ee(o,u,{get:n[u],enumerable:!0})},ge=(o,n,u,M)=>{if(n&&typeof n=="object"||typeof n=="function")for(let C of de(n))!me.call(o,C)&&C!==u&&ee(o,C,{get:()=>n[C],enumerable:!(M=pe(n,C))||M.enumerable});return o};var xe=o=>ge(ee({},"__esModule",{value:!0}),o);var Pe={};he(Pe,{harborKit:()=>ze});module.exports=xe(Pe);var V={file:"areas/harbor-kit-620208c75ef4feb5.js",integrity:"sha384-YgIIx170/rXbCLEhNrtCMm+6F8xeqYHDdph9yESWIW5pFjl682xUvdBhlTkTJyRN"};var X={file:"areas/harbor-materials-160d606425546115.js",integrity:"sha384-Fg1gZCVUYRWjkJhJxXXvut8vjJaBKJzA+hSskDdrd8hVtrjoM6Av0ZwwKACXSO5Q"};var Y={file:"areas/harbor-uraga-95bfa8819531c50b.js",integrity:"sha384-lb+ogZUxxQsQRwnE3kzP8ZcBA2otMsZqyUH2LFcxa7yPdQkrveRAjX7XajzfxDEG"};function ae({row:o,area:n,seed:u,base:M,height:C}){let x=0,j,b;for(let S=3,U=o.length-2;S<o.length;U=S,S+=2){let p=o[S]-o[U],R=o[S+1]-o[U+1],L=Math.hypot(p,R);L>x&&(j=p/L,b=R/L,x=L)}if(!x)return null;let v=1/0,w=-1/0,D=1/0,A=-1/0;for(let S=3;S<o.length;S+=2){let U=(j*o[S]+b*o[S+1])*.5,p=(j*o[S+1]-b*o[S])*.5;v=Math.min(v,U),w=Math.max(w,U),D=Math.min(D,p),A=Math.max(A,p)}let I=o[1]+(j*(v+w)-b*(D+A))/2,N=o[2]+(b*(v+w)+j*(D+A))/2,W=Math.max(w-v,A-D),q=Math.min(w-v,A-D);if(W*q*.976>n||q<12||W/q>4||C<5||C>39)return null;let O=-Math.atan2(b,j)+(w-v<A-D?Math.PI/2:0),P=n>1050&&o[0]<20?te(W,q,C,u):ne(W,q,C);return P?{width:W*.994,depth:q*.994,height:C,base:M,x:I,z:N,angle:O,name:P,seed:u}:null}function ne(o,n,u){return o>72||n>42||o/n>=3?null:u>=30&&o<=56&&n>=16?"PortTower":u>=11?"PortOffice":o<=36&&n<=23?"PortLoft":null}function te(o,n,u,M){return o>=n&&n>=12&&o/n<=4&&u>=5&&u<=39?o>=83&&n>=37&&n<85&&o<=165&&u>=11&&u<=22&&M>.71?"SpanHall":o>36&&n>=17&&u<23&&o<180&&n<85?o>65&&n>30&&M<.28?"WarehouseSaw":M>.58?"WarehouseFlat":"WarehouseGable":ne(o,n,u):null}var Me=Symbol.for("uraga.pier.v1"),E=globalThis[Me]??={parts:new Map,waiting:[],sites:[]};function we(o,n){let{name:u,x:M,y:C,z:x,top:j}=n,b=E.parts.get(u);if(!b)return;o.dispose(),o.copy(b),o.userData={blender:u};let v=o.attributes.position;if(j!=null){for(let w=0;w<v.count;w++){let D=x+(j-x)*(v.getY(w)+.5);v.setXYZ(w,v.getX(w)*D,v.getY(w)*C,v.getZ(w)*D)}o.computeVertexNormals()}else o.scale(M,C,x);o.computeBoundingBox(),o.computeBoundingSphere()}function se(o,n,u=1,M=1,C=1,x){let j={name:n,x:u,y:M,z:C,top:x};if(E.parts.has(n)){let v=new o.BufferGeometry;return we(v,j),v}let b=x!=null?new o.CylinderGeometry(x,C,M,n==="Cable"?6:16):n==="Masonry"?new o.BoxGeometry(u,M,C,2,1,2):n==="Dome"||n==="Globe"||n==="Canopy"||n==="Rock"?new o.SphereGeometry(u,14,10,0,Math.PI*2,0,n==="Dome"?Math.PI/2:Math.PI):new o.BoxGeometry(u,M,C);return globalThis.document&&typeof WeakRef<"u"&&!E.parts.size&&(E.waiting.length>2500&&(E.waiting=E.waiting.filter(v=>v.ref.deref())),E.waiting.push({...j,ref:new WeakRef(b)})),b}function ie(o,n,u,{readPack:M,decode:C}={}){let x,j,b,v,w,D,A=!1;function I(){!x||!w||(v.visible=!1,x.add(w))}function N(){!C||D||(D=C(Y,M).then(B=>{let P=B.getObjectByName("UragaFerry");if(!P?.isMesh)throw Error("Missing UragaFerry");if(P.material.dispose(),A){P.geometry.dispose();return}P.material=new o.MeshLambertMaterial({vertexColors:!0,side:o.DoubleSide}),P.layers.enable(12),P.receiveShadow=!0,P.position.set(-2792.15,0,912),w=P,I()}).catch(B=>console.warn("Uraga ferry",B)))}function W(){x=new o.Group,x.name="Uraga \xB7 ferry and brick dock",n.add(x);let B=[],P=[],S=new o.Object3D,U=(e,r)=>Math.max(1.1,j?.(e,r)??2),p=(e,r,c,i,g,y,F,_=0)=>{S.position.set(e,r,c),S.rotation.y=_,S.scale.set(i,g,y),S.updateMatrix(),B.push(S.matrix.clone()),P.push(F)},R=15327949,L=3489860,H=10763311,$=8213824;function T(e,r,c,i,g,y,F,_){p((e+c)/2,y,(r+i)/2,g,F,Math.hypot(c-e,i-r),_,Math.atan2(c-e,i-r))}let G=Math.atan2(114,140),Z=Math.sin(G),a=Math.cos(G),d=(e,r,c,i,g,y,F)=>p(-2960+a*e-Z*c,r,358-Z*e-a*c,i,g,y,F,G),f=U(-3018,289)+.3;d(0,f,90,25.7,.25,180.3,3752776);for(let e of[-1,1]){for(let r=0;r<5;r++)d(e*(9.7+r*.72),f+r*.5+.32,90,.8,r*.44+.6,180.3,10046779+r*525831);d(e*13.25,f+2.85,90,1.3,.32,182,11639427);for(let r=0;r<15;r++)d(e*13,f+3.32,4+r*12,.48,.72,.52,L)}d(0,f+1.3,179,26,3,2,9917252),d(0,2,0,27,6,3,5005660),d(0,5.15,0,27.8,.38,3.3,R);let m=5401701,l=(e,r,c,i,g,y,F=m)=>d(20+e,f+r,47+c,i,g,y,F);for(let e of[-1,1]){l(e*2,.55,0,.32,.22,48,L);for(let r of[-1,1])l(e*2,5.1,r*2,.49,9.2,.49);l(e*1.25,15,0,.52,11,1.5);for(let r=0;r<9;r++)l(0,10+r*1.25,e*.55,3.1,.2,.2)}l(0,9.4,0,5.8,1.6,5.8),l(0,20,0,5,1.4,4.5),l(-7,21.1,0,32,.45,2.4),l(-7,23.3,0,32,.32,2.4);for(let e=0;e<=16;e++)l(9-e*2,22.2,0,.22,2.2,1.94);l(6.7,22.8,0,4.6,3.9,4,6516852),l(-3.4,20.4,1.6,2.35,3,2.75,11906208),l(-3.4,21,3,2,1.1,.1,L),l(-19,16.7,0,.12,8.7,.12,L),l(-19,12.3,0,1.1,.85,.7,13471544);for(let e=-12;e<=12;e+=3)d(e,2,-1.55,.45,5.9,.43,L);T(-2949,305,-2621,713,2,1,4.4,8882561),T(-2950,306,-2622,714,1,3.22,.22,13682855);for(let e=0;e<38;e++){let r=(e+.5)/38,c=-2950+328*r,i=306+408*r;p(c-.61,1.15,i+.47,.9,3.3,1.4,L,G),e%2===0&&p(c+1.25,3.45,i-1,.7,.68,.72,12224818)}for(let[e,r,c]of[[-2811,912,1],[-2619,889,-1]]){p(e+7*c,.36,r,17,.96,3.4,8882054),p(e+15*c,.55,r,4,1.1,11,7430734);for(let g of[-4,4])p(e+16*c,1,r+g,.48,4.5,.48,L);for(let g of[-1,1])p(e+7*c,1.7,r+g*1.6,12,.11,.11,R);for(let g=1;g<=12;g+=2)for(let y of[-1,1])p(e+g*c,1.22,r+1.6*y,.11,1,.11,R);let i=U(e-5*c,r);p(e-5*c,i+1.35,r,6,2.7,4.8,14273959),p(e-5*c,i+2.85,r,7,.42,5.8,3562081),p(e-1.95*c,i+1.5,r,.17,1.9,3.45,L),p(e-1*c,i+2,r+4,.14,5,.14,L),p(e-1*c,i+3.66,r+4,.23,1.32,1,H)}let k=B.length,z=-2792.15,t=912;p(z,.28,t,3.2,1.17,10.8,3419180),p(z,1,t,3.42,.35,10.86,H),p(z,1.35,t,3,.56,8,14928272),p(z,2.06,t,2.7,1.18,7.6,2508112);for(let e=-3;e<=3;e++)for(let r of[-1,1])p(z+1.36*r,2.15,t+e*1.18,.12,1.42,.13,H);p(z,2.84,t,3.5,.22,8.5,12161355),p(z,3.06,t,2.6,.32,8.3,3361608),p(z,3.32,t,1.5,.25,8.2,5006689);let s=B.splice(k),h=P.splice(k);for(let[e,r,c]of[[0,-2630,722],[1,-2635,755],[2,-2640,786]]){T(r,c,r-58,c-14,2.8,.45,1.1,15590343);for(let i=0;i<5;i++){let g=r-10-i*10,y=c-i*2.5-10;p(g,.45,y,3.42,1.26,11.5,i===e?3559526:R,.24),p(g,1.5,y,2.72,1.12,4.8,15788247,.24),p(g,2,y,2.73,.47,3.5,4414312,.24),p(g,7.24,y,.185,14+e-i*.36,.185,13617860),p(g,3.4,y+2,.15,.19,4.6,R,.24)}}for(let[e,r]of[["WarehouseGable",[[-3057,322,17,38,8,G],[-2990,236,19,33,10,G]]],["WarehouseSaw",[[-2889,328,29,78,14,G]]],["PortOffice",[[-2816,404,14,26,10,G],[-2848,874,13,18,7,.08]]]])x.add(u(e,r.map(([c,i,g,y,F,_])=>({x:c,z:i,width:g,depth:y,height:F,angle:_,base:U(c,i)-.5}))));b=new o.InstancedMesh(se(o,"PierCap"),new o.MeshLambertMaterial,B.length);for(let e=0;e<B.length;e++)b.setMatrixAt(e,B[e]),b.setColorAt(e,new o.Color(P[e]));b.layers.enable(12),b.receiveShadow=!0,x.add(b),v=new o.InstancedMesh(b.geometry,b.material,s.length),s.forEach((e,r)=>{v.setMatrixAt(r,e),v.setColorAt(r,new o.Color(h[r]))}),x.add(v),I()}function q(){if(x){n.remove(x),w?.removeFromParent();for(let B of x.children)B.dispose();b.geometry.dispose(),b.material.dispose(),x=null}}function O(){A=!0,q(),w?.geometry.dispose(),w?.material.dispose()}return{dispose:O,update(B,P){if(B!=="tokyo"||Math.hypot(P.position.x+2760,P.position.z-790)>3600){x&&(x.visible=!1);return}let S=n.userData.uragaCity?.terrainAt?.();S!==j&&(q(),j=S),x||W(),Math.hypot(P.position.x+2792,P.position.z-912)<1200&&N(),x.visible=!0}}}var Q=[31424,-38210],ce=970,le=({x:o,z:n})=>Math.hypot(o-Q[0],n-Q[1])<ce,fe=`
  if(distance(wp.xz,vec2(${Q[0]}.,${Q[1]}.))<${ce}. && id>=0.){
    float weight=1.-smoothstep(550.,1330.,dist);
    float base=smoothstep(.0,2.6,st.y);
    float variation=fract(id*53.);
    if(N.y>.5){
      vec3 coat=mix(vec3(.79,.92,1.),vec3(1.08,.97,.87),variation);
      c*=mix(vec3(1.),coat*(.92+.13*sun),weight);
    }else{
      float eave=1.-smoothstep(.15,1.4,h-st.y);
      c*=1.-weight*(.16*(1.-base)+.15*eave);
      if(id>2.)c*=mix(vec3(1.),mix(vec3(.95,1.,1.03),vec3(1.1,1.04,.96),variation),weight);
    }
  }
`,Se=`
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
`;function ue(o,n){let u=n.clone();return u.name="\u5343\u8449\u4E2D\u592E\u30FB\u5EFA\u7269",u.onBeforeCompile=M=>{n.onBeforeCompile(M),M.vertexShader=`varying float cbSeed;
`+M.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      cbSeed=fract(dot(mod(floor(instanceMatrix[3].xz),251.),vec2(.317,.151)));
    `),M.fragmentShader=`varying float cbSeed;
`+M.fragmentShader.replace("void main()",Se+"void main()").replace("#include <opaque_fragment>",`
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
    `),o.userData.shadeChiba?.(M)},u}var oe=`
uniform sampler2D portSurfaces;
vec3 portTex(vec2 p,vec2 tile){
  vec2 q=abs(fract(.5*p)*2.-1.);
  return texture2D(portSurfaces,tile*.5+.019+.462*q).rgb;
}
`,Ce=`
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
`;async function ke(o){return Uint8Array.from(atob(await o),n=>n.charCodeAt(0))}async function ze(o,{scene:n,readPack:u,decode:M}){let[C,x]=await Promise.all([M(V,u),ke(u(X))]),j=await createImageBitmap(new Blob([x],{type:"image/webp"})),b=new o.Texture(j);b.flipY=!1,b.anisotropy=4,b.needsUpdate=!0;let v=new Map,w=new Map,D=new o.MeshLambertMaterial({vertexColors:!0});D.onBeforeCompile=a=>{a.uniforms.portSurfaces={value:b},a.vertexShader=`varying vec3 lotCoord;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lotCoord=position;`),a.fragmentShader=oe+`varying vec3 lotCoord;
`+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);`)};let A=ue(n,D);C.traverse(a=>{if(!a.isMesh)return;a.geometry.applyMatrix4(a.matrixWorld),a.geometry.computeBoundingBox();let d=a.geometry.boundingBox,f=d.getSize(new o.Vector3),m=d.getCenter(new o.Vector3);a.geometry.translate(-m.x,-d.min.y,-m.z),v.set(a.name,{geom:a.geometry,size:f}),a.material.dispose()});for(let a of["WarehouseGable","WarehouseFlat","WarehouseSaw","PortOffice","HabanaCasa","PortLoft","PortTower","SpanHall"])if(!v.has(a))throw Error("Missing model "+a);function I(a,d){let{geom:f,size:m}=v.get(a),l=new o.InstancedMesh(f,D,d.length),k=new o.Object3D,z=new o.Color;return l.name="Port \xB7 "+a,l.layers.enable(12),l.userData.aprons=d,l.receiveShadow=!0,d.forEach(({x:t,z:s,base:h,width:e,depth:r,height:c,angle:i,tint:g,seed:y=.5},F)=>{k.position.set(t,h,s),k.rotation.y=i,k.scale.set(e/m.x,c/m.y,r/m.z),k.updateMatrix(),l.setMatrixAt(F,k.matrix),g!=null?z.set(g).lerp(new o.Color(1,1,1),.46):z.setRGB(.88+y*.2,.94+y*.08,1.06-y*.21),l.setColorAt(F,z)}),l.computeBoundingSphere(),l}function N(a,d){let f=I("HabanaCasa",a);return f.material=D.clone(),f.material.onBeforeCompile=D.onBeforeCompile,d(f,7200),()=>f.material.dispose()}let W,q="",O=new o.Vector2;function B(a,d){if(!W)return;let f=Math.round(a/60)*60,m=Math.round(d/60)*60,l=[];n.traverseVisible(s=>{if(!s.userData.aprons)return;s.updateWorldMatrix(!0,!1);let h=s.matrixWorld.elements;for(let e of s.userData.aprons){let r=h[12]+e.x,c=h[14]+e.z;Math.abs(r-f)<525&&Math.abs(c-m)<525&&l.push([e,r,c])}});let k=n.userData.coastalShadow?.userData.roadTiles,z=f+"/"+m+"/"+[...k?.keys()??[]].join(",")+"/"+l.map(([,s,h])=>s+","+h).join("/");if(q===z)return;q=z,O.set(f,m);let t=W.image.getContext("2d");t.setTransform(1,0,0,1,0,0),t.fillStyle="black",t.fillRect(0,0,1024,1024),t.translate(512,512),t.scale(1.28,1.28);for(let[{width:s,depth:h,angle:e,name:r},c,i]of l){t.save(),t.translate(c-f,i-m),t.rotate(-e);let g=r==="SpanHall"||(r?.startsWith("Warehouse")??(s>36&&h>17)),y=s/2,F=h/2,_=g?Math.min(18,10+h*.18):2.5;t.fillStyle=g?"#e80000":"#960000";let re=g?9:3;if(t.fillRect(-y-re,-F-_,s+2*re,h+2*_),g){t.lineWidth=.78,t.strokeStyle="#e8cf00";for(let J of[-1,1]){t.beginPath(),t.moveTo(-y-1,J*(F+3)),t.lineTo(y+1,J*(F+3));for(let K=-y+2;K<y;K+=10)t.moveTo(K,J*(F+3)),t.lineTo(K,J*(F+9));t.stroke()}}t.restore()}for(let{b:s,roads:h}of k?.values()??[])if(!(!h||f+400<s.x||f-400>s.x+s.w||m+400<s.z||m-400>s.z+s.h)){t.save(),t.translate(s.x-f,s.z-m),t.scale(s.w/512,s.h/512),t.beginPath(),t.rect(0,0,512,512),t.clip();for(let[e,r]of[["street",5],["main",11]])t.lineCap="round",t.lineJoin="round",t.lineWidth=(r+2.4)*512/s.w,t.strokeStyle="#990000",t.stroke(h[e]),t.lineWidth=r*512/s.w,t.strokeStyle="#ff005a",t.stroke(h[e]),e==="main"&&(t.setLineDash([5*512/s.w,6*512/s.w]),t.strokeStyle="#ff975a",t.lineWidth=.5*512/s.w,t.stroke(h[e]),t.setLineDash([]));t.restore()}t.globalCompositeOperation="lighter";for(let[{width:s,depth:h,angle:e},r,c]of l){t.save(),t.translate(r-f,c-m),t.rotate(-e);for(let i of[2.8,1.25,.4])t.fillStyle=i>2?"#00002b":"#000066",t.fillRect(-s/2-i,-h/2-i,s+2*i,h+2*i);t.restore()}t.globalCompositeOperation="source-over",W.needsUpdate=!0}function P(a){if(!a?.isShaderMaterial||w.has(a)||a.fragmentShader.includes("uniform sampler2D portSurfaces;"))return;let d=a.fragmentShader.includes("vec2 quayUV="),f=d?"vec2 quayUV=":"float d=dist*fogDensity;";if(!a.fragmentShader.includes(f)||!d&&!a.fragmentShader.includes("float id=meta.x"))return;if(d&&!W){let k=document.createElement("canvas");k.width=k.height=1024,W=new o.CanvasTexture(k),W.flipY=!1}let m=a.fragmentShader;if(a.uniforms.portSurfaces={value:b},d)a.uniforms.apronMap={value:W},a.uniforms.apronOrigin={value:O},a.fragmentShader=`uniform sampler2D apronMap;uniform vec2 apronOrigin;
`+oe+m.replace(f,Ce+`
  `+f);else{let k=a===n.userData.uragaCity?.material?fe:"";a.fragmentShader=oe+m.replace(f,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
          ${k}
        }
        `+f)}a.needsUpdate=!0;let l=()=>{a.fragmentShader=m,delete a.uniforms.portSurfaces,delete a.uniforms.apronMap,delete a.uniforms.apronOrigin,a.needsUpdate=!0,w.delete(a),a.removeEventListener("dispose",l)};a.addEventListener("dispose",l),w.set(a,l)}let S=new Map;function U(a,d){let f=a.geometry.index;for(let[m,l]of d.hidden)f.array.set(l,m);f.needsUpdate=!0;for(let m of d.parts)m.removeFromParent(),m.dispose();S.delete(a)}function p(a,d){let f=d.map(s=>s.start).join("/"),m=S.get(a);if(m?.stamp===f)return;m&&U(a,m);let l=a.geometry.index,k=[],z=[],t=new Map;for(let s of d){let{start:h,end:e,pose:r}=s;t.has(r.name)||t.set(r.name,[]),t.get(r.name).push(r),k.push([h,l.array.slice(h,e)]),l.array.fill(l.array[h],h,e)}l.needsUpdate=!0;for(let[s,h]of t){let e=I(s,h);a.material===n.userData.uragaCity?.material&&h.every(le)&&(e.material=A),a.add(e),z.push(e)}S.set(a,{stamp:f,parts:z,hidden:k})}let R,L,H,$=0,T=ie(o,n,I,{readPack:u,decode:M});function G(a,d){if(T.update(a,d),!a){if(R){for(let[t,s]of S)U(t,s);for(let t of[...w.values()])t();R=null}return}let{x:f,z:m}=d.position,l=performance.now();if(a===R&&l-$<360&&Math.hypot(f-L,m-H)<48)return;L=f,H=m,$=l,R=a;let k=[];n.traverseVisible(t=>{if(!t.isMesh)return;P(t.material);let s=t.userData.harborPlots;if(!s)return;t.updateWorldMatrix(!0,!1);let h=t.matrixWorld.elements,e=f-h[12],r=m-h[14],c=t.geometry.boundingSphere;if(!(c&&Math.hypot(e-c.center.x,r-c.center.z)>1150+c.radius))for(let i of s){let g=Math.hypot(i.row[1]-e,i.row[2]-r);if(g>1100||(i.pose===void 0&&(i.pose=ae(i)),!i.pose))continue;let y=g/Math.min(90,i.pose.width);y<=24&&k.push({mesh:t,lot:i,score:y})}});let z=new Map;k.sort((t,s)=>t.score-s.score);for(let{mesh:t,lot:s}of k.slice(0,30))z.has(t)||z.set(t,[]),z.get(t).push(s);for(let[t,s]of S)z.has(t)||U(t,s);for(let[t,s]of z)p(t,s.sort((h,e)=>h.start-e.start));B(f,m)}function Z(){G(null),T.dispose(),D.dispose(),A.dispose();for(let a of v.values())a.geom.dispose();W?.dispose(),b.dispose(),j.close(),delete n.userData.harborKit}return n.userData.harborKit={update:G,dispose:Z,oldTown:N,batch:I,fit:te}}

})();return module.exports.harborKit(T,ctx)};