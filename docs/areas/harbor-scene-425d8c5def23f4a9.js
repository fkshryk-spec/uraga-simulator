document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var $=Object.defineProperty;var fe=Object.getOwnPropertyDescriptor;var de=Object.getOwnPropertyNames;var pe=Object.prototype.hasOwnProperty;var ue=(r,i)=>{for(var x in i)$(r,x,{get:i[x],enumerable:!0})},me=(r,i,x,C)=>{if(i&&typeof i=="object"||typeof i=="function")for(let L of de(i))!pe.call(r,L)&&L!==x&&$(r,L,{get:()=>i[L],enumerable:!(C=fe(i,L))||C.enumerable});return r};var he=r=>me($({},"__esModule",{value:!0}),r);var we={};ue(we,{harborKit:()=>Se});module.exports=he(we);var V={file:"areas/harbor-kit-620208c75ef4feb5.js",integrity:"sha384-YgIIx170/rXbCLEhNrtCMm+6F8xeqYHDdph9yESWIW5pFjl682xUvdBhlTkTJyRN"};var X={file:"areas/harbor-materials-160d606425546115.js",integrity:"sha384-Fg1gZCVUYRWjkJhJxXXvut8vjJaBKJzA+hSskDdrd8hVtrjoM6Av0ZwwKACXSO5Q"};var J={file:"areas/harbor-uraga-95bfa8819531c50b.js",integrity:"sha384-lb+ogZUxxQsQRwnE3kzP8ZcBA2otMsZqyUH2LFcxa7yPdQkrveRAjX7XajzfxDEG"};function ae({row:r,area:i,seed:x,base:C,height:L}){let S=0,W,v;for(let b=3,U=r.length-2;b<r.length;U=b,b+=2){let d=r[b]-r[U],A=r[b+1]-r[U+1],F=Math.hypot(d,A);F>S&&(W=d/F,v=A/F,S=F)}if(!S)return null;let k=1/0,z=-1/0,D=1/0,q=-1/0;for(let b=3;b<r.length;b+=2){let U=(W*r[b]+v*r[b+1])*.5,d=(W*r[b+1]-v*r[b])*.5;k=Math.min(k,U),z=Math.max(z,U),D=Math.min(D,d),q=Math.max(q,d)}let E=r[1]+(W*(k+z)-v*(D+q))/2,R=r[2]+(v*(k+z)+W*(D+q))/2,B=Math.max(z-k,q-D),_=Math.min(z-k,q-D);if(B*_*.976>i||_<12||B/_>4||L<5||L>39)return null;let O=-Math.atan2(v,W)+(z-k<q-D?Math.PI/2:0),w=i>1050&&r[0]<20?ee(B,_,L,x):re(B,_,L);return w?{width:B*.994,depth:_*.994,height:L,base:C,x:E,z:R,angle:O,name:w,seed:x}:null}function re(r,i,x){return r>72||i>42||r/i>=3?null:x>=30&&r<=56&&i>=16?"PortTower":x>=11?"PortOffice":r<=36&&i<=23?"PortLoft":null}function ee(r,i,x,C){return r>=i&&i>=12&&r/i<=4&&x>=5&&x<=39?r>=83&&i>=37&&i<85&&r<=165&&x>=11&&x<=22&&C>.71?"SpanHall":r>36&&i>=17&&x<23&&r<180&&i<85?r>65&&i>30&&C<.28?"WarehouseSaw":C>.58?"WarehouseFlat":"WarehouseGable":re(r,i,x):null}function ne(r,i,x,{readPack:C,decode:L}={}){let S,W,v,k,z,D,q=!1;function E(){!S||!z||(k.visible=!1,S.add(z))}function R(){!L||D||(D=L(J,C).then(j=>{let w=j.getObjectByName("UragaFerry");if(!w?.isMesh)throw Error("Missing UragaFerry");if(w.material.dispose(),q){w.geometry.dispose();return}w.material=new r.MeshLambertMaterial({vertexColors:!0,side:r.DoubleSide}),w.layers.enable(12),w.receiveShadow=!0,w.position.set(-2792.15,0,912),z=w,E()}).catch(j=>console.warn("Uraga ferry",j)))}function B(){S=new r.Group,S.name="Uraga \xB7 ferry and brick dock",i.add(S);let j=[],w=[],b=new r.Object3D,U=(e,o)=>Math.max(1.1,W?.(e,o)??2),d=(e,o,c,s,h,g,P,I=0)=>{b.position.set(e,o,c),b.rotation.y=I,b.scale.set(s,h,g),b.updateMatrix(),j.push(b.matrix.clone()),w.push(P)},A=15327949,F=3489860,G=10763311,Q=8213824;function H(e,o,c,s,h,g,P,I){d((e+c)/2,g,(o+s)/2,h,P,Math.hypot(c-e,s-o),I,Math.atan2(c-e,s-o))}let T=Math.atan2(114,140),N=Math.sin(T),a=Math.cos(T),p=(e,o,c,s,h,g,P)=>d(-2960+a*e-N*c,o,358-N*e-a*c,s,h,g,P,T),f=U(-3018,289)+.3;p(0,f,90,25.7,.25,180.3,3752776);for(let e of[-1,1]){for(let o=0;o<5;o++)p(e*(9.7+o*.72),f+o*.5+.32,90,.8,o*.44+.6,180.3,10046779+o*525831);p(e*13.25,f+2.85,90,1.3,.32,182,11639427);for(let o=0;o<15;o++)p(e*13,f+3.32,4+o*12,.48,.72,.52,F)}p(0,f+1.3,179,26,3,2,9917252),p(0,2,0,27,6,3,5005660),p(0,5.15,0,27.8,.38,3.3,A);let u=5401701,l=(e,o,c,s,h,g,P=u)=>p(20+e,f+o,47+c,s,h,g,P);for(let e of[-1,1]){l(e*2,.55,0,.32,.22,48,F);for(let o of[-1,1])l(e*2,5.1,o*2,.49,9.2,.49);l(e*1.25,15,0,.52,11,1.5);for(let o=0;o<9;o++)l(0,10+o*1.25,e*.55,3.1,.2,.2)}l(0,9.4,0,5.8,1.6,5.8),l(0,20,0,5,1.4,4.5),l(-7,21.1,0,32,.45,2.4),l(-7,23.3,0,32,.32,2.4);for(let e=0;e<=16;e++)l(9-e*2,22.2,0,.22,2.2,1.94);l(6.7,22.8,0,4.6,3.9,4,6516852),l(-3.4,20.4,1.6,2.35,3,2.75,11906208),l(-3.4,21,3,2,1.1,.1,F),l(-19,16.7,0,.12,8.7,.12,F),l(-19,12.3,0,1.1,.85,.7,13471544);for(let e=-12;e<=12;e+=3)p(e,2,-1.55,.45,5.9,.43,F);H(-2949,305,-2621,713,2,1,4.4,8882561),H(-2950,306,-2622,714,1,3.22,.22,13682855);for(let e=0;e<38;e++){let o=(e+.5)/38,c=-2950+328*o,s=306+408*o;d(c-.61,1.15,s+.47,.9,3.3,1.4,F,T),e%2===0&&d(c+1.25,3.45,s-1,.7,.68,.72,12224818)}for(let[e,o,c]of[[-2811,912,1],[-2619,889,-1]]){d(e+7*c,.36,o,17,.96,3.4,8882054),d(e+15*c,.55,o,4,1.1,11,7430734);for(let h of[-4,4])d(e+16*c,1,o+h,.48,4.5,.48,F);for(let h of[-1,1])d(e+7*c,1.7,o+h*1.6,12,.11,.11,A);for(let h=1;h<=12;h+=2)for(let g of[-1,1])d(e+h*c,1.22,o+1.6*g,.11,1,.11,A);let s=U(e-5*c,o);d(e-5*c,s+1.35,o,6,2.7,4.8,14273959),d(e-5*c,s+2.85,o,7,.42,5.8,3562081),d(e-1.95*c,s+1.5,o,.17,1.9,3.45,F),d(e-1*c,s+2,o+4,.14,5,.14,F),d(e-1*c,s+3.66,o+4,.23,1.32,1,G)}let y=j.length,M=-2792.15,t=912;d(M,.28,t,3.2,1.17,10.8,3419180),d(M,1,t,3.42,.35,10.86,G),d(M,1.35,t,3,.56,8,14928272),d(M,2.06,t,2.7,1.18,7.6,2508112);for(let e=-3;e<=3;e++)for(let o of[-1,1])d(M+1.36*o,2.15,t+e*1.18,.12,1.42,.13,G);d(M,2.84,t,3.5,.22,8.5,12161355),d(M,3.06,t,2.6,.32,8.3,3361608),d(M,3.32,t,1.5,.25,8.2,5006689);let n=j.splice(y),m=w.splice(y);for(let[e,o,c]of[[0,-2630,722],[1,-2635,755],[2,-2640,786]]){H(o,c,o-58,c-14,2.8,.45,1.1,15590343);for(let s=0;s<5;s++){let h=o-10-s*10,g=c-s*2.5-10;d(h,.45,g,3.42,1.26,11.5,s===e?3559526:A,.24),d(h,1.5,g,2.72,1.12,4.8,15788247,.24),d(h,2,g,2.73,.47,3.5,4414312,.24),d(h,7.24,g,.185,14+e-s*.36,.185,13617860),d(h,3.4,g+2,.15,.19,4.6,A,.24)}}for(let[e,o]of[["WarehouseGable",[[-3057,322,17,38,8,T],[-2990,236,19,33,10,T]]],["WarehouseSaw",[[-2889,328,29,78,14,T]]],["PortOffice",[[-2816,404,14,26,10,T],[-2848,874,13,18,7,.08]]]])S.add(x(e,o.map(([c,s,h,g,P,I])=>({x:c,z:s,width:h,depth:g,height:P,angle:I,base:U(c,s)-.5}))));v=new r.InstancedMesh(new r.BoxGeometry,new r.MeshLambertMaterial,j.length);for(let e=0;e<j.length;e++)v.setMatrixAt(e,j[e]),v.setColorAt(e,new r.Color(w[e]));v.layers.enable(12),v.receiveShadow=!0,S.add(v),k=new r.InstancedMesh(v.geometry,v.material,n.length),n.forEach((e,o)=>{k.setMatrixAt(o,e),k.setColorAt(o,new r.Color(m[o]))}),S.add(k),E()}function _(){if(S){i.remove(S),z?.removeFromParent();for(let j of S.children)j.dispose();v.geometry.dispose(),v.material.dispose(),S=null}}function O(){q=!0,_(),z?.geometry.dispose(),z?.material.dispose()}return{dispose:O,update(j,w){if(j!=="tokyo"||Math.hypot(w.position.x+2760,w.position.z-790)>3600){S&&(S.visible=!1);return}let b=i.userData.uragaCity?.terrainAt?.();b!==W&&(_(),W=b),S||B(),Math.hypot(w.position.x+2792,w.position.z-912)<1200&&R(),S.visible=!0}}}var K=[31424,-38210],ie=970,se=({x:r,z:i})=>Math.hypot(r-K[0],i-K[1])<ie,ce=`
  if(distance(wp.xz,vec2(${K[0]}.,${K[1]}.))<${ie}. && id>=0.){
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
`,ve=`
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
`;function le(r,i){let x=i.clone();return x.name="\u5343\u8449\u4E2D\u592E\u30FB\u5EFA\u7269",x.onBeforeCompile=C=>{i.onBeforeCompile(C),C.vertexShader=`varying float cbSeed;
`+C.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      cbSeed=fract(dot(mod(floor(instanceMatrix[3].xz),251.),vec2(.317,.151)));
    `),C.fragmentShader=`varying float cbSeed;
`+C.fragmentShader.replace("void main()",ve+"void main()").replace("#include <opaque_fragment>",`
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
    `),r.userData.shadeChiba?.(C)},x}var te=`
uniform sampler2D portSurfaces;
vec3 portTex(vec2 p,vec2 tile){
  vec2 q=abs(fract(.5*p)*2.-1.);
  return texture2D(portSurfaces,tile*.5+.019+.462*q).rgb;
}
`,ye=`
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
`;async function Me(r){return Uint8Array.from(atob(await r),i=>i.charCodeAt(0))}async function Se(r,{scene:i,readPack:x,decode:C}){let[L,S]=await Promise.all([C(V,x),Me(x(X))]),W=await createImageBitmap(new Blob([S],{type:"image/webp"})),v=new r.Texture(W);v.flipY=!1,v.anisotropy=4,v.needsUpdate=!0;let k=new Map,z=new Map,D=new r.MeshLambertMaterial({vertexColors:!0});D.onBeforeCompile=a=>{a.uniforms.portSurfaces={value:v},a.vertexShader=`varying vec3 lotCoord;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lotCoord=position;`),a.fragmentShader=te+`varying vec3 lotCoord;
`+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);`)};let q=le(i,D);L.traverse(a=>{if(!a.isMesh)return;a.geometry.applyMatrix4(a.matrixWorld),a.geometry.computeBoundingBox();let p=a.geometry.boundingBox,f=p.getSize(new r.Vector3),u=p.getCenter(new r.Vector3);a.geometry.translate(-u.x,-p.min.y,-u.z),k.set(a.name,{geom:a.geometry,size:f}),a.material.dispose()});for(let a of["WarehouseGable","WarehouseFlat","WarehouseSaw","PortOffice","HabanaCasa","PortLoft","PortTower","SpanHall"])if(!k.has(a))throw Error("Missing model "+a);function E(a,p){let{geom:f,size:u}=k.get(a),l=new r.InstancedMesh(f,D,p.length),y=new r.Object3D,M=new r.Color;return l.name="Port \xB7 "+a,l.layers.enable(12),l.userData.aprons=p,l.receiveShadow=!0,p.forEach(({x:t,z:n,base:m,width:e,depth:o,height:c,angle:s,tint:h,seed:g=.5},P)=>{y.position.set(t,m,n),y.rotation.y=s,y.scale.set(e/u.x,c/u.y,o/u.z),y.updateMatrix(),l.setMatrixAt(P,y.matrix),h!=null?M.set(h).lerp(new r.Color(1,1,1),.46):M.setRGB(.88+g*.2,.94+g*.08,1.06-g*.21),l.setColorAt(P,M)}),l.computeBoundingSphere(),l}function R(a,p){let f=E("HabanaCasa",a);return f.material=D.clone(),f.material.onBeforeCompile=D.onBeforeCompile,p(f,7200),()=>f.material.dispose()}let B,_="",O=new r.Vector2;function j(a,p){if(!B)return;let f=Math.round(a/60)*60,u=Math.round(p/60)*60,l=[];i.traverseVisible(n=>{if(!n.userData.aprons)return;n.updateWorldMatrix(!0,!1);let m=n.matrixWorld.elements;for(let e of n.userData.aprons){let o=m[12]+e.x,c=m[14]+e.z;Math.abs(o-f)<525&&Math.abs(c-u)<525&&l.push([e,o,c])}});let y=i.userData.coastalShadow?.userData.roadTiles,M=f+"/"+u+"/"+[...y?.keys()??[]].join(",")+"/"+l.map(([,n,m])=>n+","+m).join("/");if(_===M)return;_=M,O.set(f,u);let t=B.image.getContext("2d");t.setTransform(1,0,0,1,0,0),t.fillStyle="black",t.fillRect(0,0,1024,1024),t.translate(512,512),t.scale(1.28,1.28);for(let[{width:n,depth:m,angle:e,name:o},c,s]of l){t.save(),t.translate(c-f,s-u),t.rotate(-e);let h=o==="SpanHall"||(o?.startsWith("Warehouse")??(n>36&&m>17)),g=n/2,P=m/2,I=h?Math.min(18,10+m*.18):2.5;t.fillStyle=h?"#e80000":"#960000";let oe=h?9:3;if(t.fillRect(-g-oe,-P-I,n+2*oe,m+2*I),h){t.lineWidth=.78,t.strokeStyle="#e8cf00";for(let Y of[-1,1]){t.beginPath(),t.moveTo(-g-1,Y*(P+3)),t.lineTo(g+1,Y*(P+3));for(let Z=-g+2;Z<g;Z+=10)t.moveTo(Z,Y*(P+3)),t.lineTo(Z,Y*(P+9));t.stroke()}}t.restore()}for(let{b:n,roads:m}of y?.values()??[])if(!(!m||f+400<n.x||f-400>n.x+n.w||u+400<n.z||u-400>n.z+n.h)){t.save(),t.translate(n.x-f,n.z-u),t.scale(n.w/512,n.h/512),t.beginPath(),t.rect(0,0,512,512),t.clip();for(let[e,o]of[["street",5],["main",11]])t.lineCap="round",t.lineJoin="round",t.lineWidth=(o+2.4)*512/n.w,t.strokeStyle="#990000",t.stroke(m[e]),t.lineWidth=o*512/n.w,t.strokeStyle="#ff005a",t.stroke(m[e]),e==="main"&&(t.setLineDash([5*512/n.w,6*512/n.w]),t.strokeStyle="#ff975a",t.lineWidth=.5*512/n.w,t.stroke(m[e]),t.setLineDash([]));t.restore()}t.globalCompositeOperation="lighter";for(let[{width:n,depth:m,angle:e},o,c]of l){t.save(),t.translate(o-f,c-u),t.rotate(-e);for(let s of[2.8,1.25,.4])t.fillStyle=s>2?"#00002b":"#000066",t.fillRect(-n/2-s,-m/2-s,n+2*s,m+2*s);t.restore()}t.globalCompositeOperation="source-over",B.needsUpdate=!0}function w(a){if(!a?.isShaderMaterial||z.has(a)||a.fragmentShader.includes("uniform sampler2D portSurfaces;"))return;let p=a.fragmentShader.includes("vec2 quayUV="),f=p?"vec2 quayUV=":"float d=dist*fogDensity;";if(!a.fragmentShader.includes(f)||!p&&!a.fragmentShader.includes("float id=meta.x"))return;if(p&&!B){let y=document.createElement("canvas");y.width=y.height=1024,B=new r.CanvasTexture(y),B.flipY=!1}let u=a.fragmentShader;if(a.uniforms.portSurfaces={value:v},p)a.uniforms.apronMap={value:B},a.uniforms.apronOrigin={value:O},a.fragmentShader=`uniform sampler2D apronMap;uniform vec2 apronOrigin;
`+te+u.replace(f,ye+`
  `+f);else{let y=a===i.userData.uragaCity?.material?ce:"";a.fragmentShader=te+u.replace(f,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
          ${y}
        }
        `+f)}a.needsUpdate=!0;let l=()=>{a.fragmentShader=u,delete a.uniforms.portSurfaces,delete a.uniforms.apronMap,delete a.uniforms.apronOrigin,a.needsUpdate=!0,z.delete(a),a.removeEventListener("dispose",l)};a.addEventListener("dispose",l),z.set(a,l)}let b=new Map;function U(a,p){let f=a.geometry.index;for(let[u,l]of p.hidden)f.array.set(l,u);f.needsUpdate=!0;for(let u of p.parts)u.removeFromParent(),u.dispose();b.delete(a)}function d(a,p){let f=p.map(n=>n.start).join("/"),u=b.get(a);if(u?.stamp===f)return;u&&U(a,u);let l=a.geometry.index,y=[],M=[],t=new Map;for(let n of p){let{start:m,end:e,pose:o}=n;t.has(o.name)||t.set(o.name,[]),t.get(o.name).push(o),y.push([m,l.array.slice(m,e)]),l.array.fill(l.array[m],m,e)}l.needsUpdate=!0;for(let[n,m]of t){let e=E(n,m);a.material===i.userData.uragaCity?.material&&m.every(se)&&(e.material=q),a.add(e),M.push(e)}b.set(a,{stamp:f,parts:M,hidden:y})}let A,F,G,Q=0,H=ne(r,i,E,{readPack:x,decode:C});function T(a,p){if(H.update(a,p),!a){if(A){for(let[t,n]of b)U(t,n);for(let t of[...z.values()])t();A=null}return}let{x:f,z:u}=p.position,l=performance.now();if(a===A&&l-Q<360&&Math.hypot(f-F,u-G)<48)return;F=f,G=u,Q=l,A=a;let y=[];i.traverseVisible(t=>{if(!t.isMesh)return;w(t.material);let n=t.userData.harborPlots;if(!n)return;t.updateWorldMatrix(!0,!1);let m=t.matrixWorld.elements,e=f-m[12],o=u-m[14],c=t.geometry.boundingSphere;if(!(c&&Math.hypot(e-c.center.x,o-c.center.z)>1150+c.radius))for(let s of n){let h=Math.hypot(s.row[1]-e,s.row[2]-o);if(h>1100||(s.pose===void 0&&(s.pose=ae(s)),!s.pose))continue;let g=h/Math.min(90,s.pose.width);g<=24&&y.push({mesh:t,lot:s,score:g})}});let M=new Map;y.sort((t,n)=>t.score-n.score);for(let{mesh:t,lot:n}of y.slice(0,30))M.has(t)||M.set(t,[]),M.get(t).push(n);for(let[t,n]of b)M.has(t)||U(t,n);for(let[t,n]of M)d(t,n.sort((m,e)=>m.start-e.start));j(f,u)}function N(){T(null),H.dispose(),D.dispose(),q.dispose();for(let a of k.values())a.geom.dispose();B?.dispose(),v.dispose(),W.close(),delete i.userData.harborKit}return i.userData.harborKit={update:T,dispose:N,oldTown:R,batch:E,fit:ee}}

})();return module.exports.harborKit(T,ctx)};