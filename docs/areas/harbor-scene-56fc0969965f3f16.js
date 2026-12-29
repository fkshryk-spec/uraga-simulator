document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
(function(){
var G=Object.defineProperty;var se=Object.getOwnPropertyDescriptor;var ce=Object.getOwnPropertyNames;var le=Object.prototype.hasOwnProperty;var fe=(o,r)=>{for(var f in r)G(o,f,{get:r[f],enumerable:!0})},pe=(o,r,f,v)=>{if(r&&typeof r=="object"||typeof r=="function")for(let y of ce(r))!le.call(o,y)&&y!==f&&G(o,y,{get:()=>r[y],enumerable:!(v=se(r,y))||v.enumerable});return o};var ue=o=>pe(G({},"__esModule",{value:!0}),o);var xe={};fe(xe,{harborKit:()=>be});module.exports=ue(xe);var O={file:"areas/harbor-kit-620208c75ef4feb5.js",integrity:"sha384-YgIIx170/rXbCLEhNrtCMm+6F8xeqYHDdph9yESWIW5pFjl682xUvdBhlTkTJyRN"};var R={file:"areas/harbor-materials-160d606425546115.js",integrity:"sha384-Fg1gZCVUYRWjkJhJxXXvut8vjJaBKJzA+hSskDdrd8hVtrjoM6Av0ZwwKACXSO5Q"};function ee({row:o,area:r,seed:f,base:v,height:y}){let j=0,D,S;for(let m=3,P=o.length-2;m<o.length;P=m,m+=2){let B=o[m]-o[P],W=o[m+1]-o[P+1],_=Math.hypot(B,W);_>j&&(D=B/_,S=W/_,j=_)}if(!j)return null;let w=1/0,C=-1/0,b=1/0,k=-1/0;for(let m=3;m<o.length;m+=2){let P=(D*o[m]+S*o[m+1])*.5,B=(D*o[m+1]-S*o[m])*.5;w=Math.min(w,P),C=Math.max(C,P),b=Math.min(b,B),k=Math.max(k,B)}let q=o[1]+(D*(w+C)-S*(b+k))/2,A=o[2]+(S*(w+C)+D*(b+k))/2,x=Math.max(C-w,k-b),F=Math.min(C-w,k-b);if(x*F*.976>r||F<12||x/F>4||y<5||y>39)return null;let U=-Math.atan2(S,D)+(C-w<k-b?Math.PI/2:0),H=r>1050&&o[0]<20?J(x,F,y,f):te(x,F,y);return H?{width:x*.994,depth:F*.994,height:y,base:v,x:q,z:A,angle:U,name:H,seed:f}:null}function te(o,r,f){return o>72||r>42||o/r>=3?null:f>=30&&o<=56&&r>=16?"PortTower":f>=11?"PortOffice":o<=36&&r<=23?"PortLoft":null}function J(o,r,f,v){return o>=r&&r>=12&&o/r<=4&&f>=5&&f<=39?o>=83&&r>=37&&r<85&&o<=165&&f>=11&&f<=22&&v>.71?"SpanHall":o>36&&r>=17&&f<23&&o<180&&r<85?o>65&&r>30&&v<.28?"WarehouseSaw":v>.58?"WarehouseFlat":"WarehouseGable":te(o,r,f):null}var V=[31424,-38210],oe=970,ae=({x:o,z:r})=>Math.hypot(o-V[0],r-V[1])<oe,re=`
  if(distance(wp.xz,vec2(${V[0]}.,${V[1]}.))<${oe}. && id>=0.){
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
`,he=`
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
`;function ne(o,r){let f=r.clone();return f.name="\u5343\u8449\u4E2D\u592E\u30FB\u5EFA\u7269",f.onBeforeCompile=v=>{r.onBeforeCompile(v),v.vertexShader=`varying float cbSeed;
`+v.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      cbSeed=fract(dot(mod(floor(instanceMatrix[3].xz),251.),vec2(.317,.151)));
    `),v.fragmentShader=`varying float cbSeed;
`+v.fragmentShader.replace("void main()",he+"void main()").replace("#include <opaque_fragment>",`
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
    `),o.userData.shadeChiba?.(v)},f}var N=`
uniform sampler2D portSurfaces;
vec3 portTex(vec2 p,vec2 tile){
  vec2 q=abs(fract(.5*p)*2.-1.);
  return texture2D(portSurfaces,tile*.5+.019+.462*q).rgb;
}
`,ve=`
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
`;async function ge(o){return Uint8Array.from(atob(await o),r=>r.charCodeAt(0))}async function be(o,{scene:r,readPack:f,decode:v}){let[y,j]=await Promise.all([v(O,f),ge(f(R))]),D=await createImageBitmap(new Blob([j],{type:"image/webp"})),S=new o.Texture(D);S.flipY=!1,S.anisotropy=4,S.needsUpdate=!0;let w=new Map,C=new Map,b=new o.MeshLambertMaterial({vertexColors:!0});b.onBeforeCompile=t=>{t.uniforms.portSurfaces={value:S},t.vertexShader=`varying vec3 lotCoord;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lotCoord=position;`),t.fragmentShader=N+`varying vec3 lotCoord;
`+t.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);`)};let k=ne(r,b);y.traverse(t=>{if(!t.isMesh)return;t.geometry.applyMatrix4(t.matrixWorld),t.geometry.computeBoundingBox();let p=t.geometry.boundingBox,n=p.getSize(new o.Vector3),i=p.getCenter(new o.Vector3);t.geometry.translate(-i.x,-p.min.y,-i.z),w.set(t.name,{geom:t.geometry,size:n}),t.material.dispose()});for(let t of["WarehouseGable","WarehouseFlat","WarehouseSaw","PortOffice","HabanaCasa","PortLoft","PortTower","SpanHall"])if(!w.has(t))throw Error("Missing model "+t);function q(t,p){let{geom:n,size:i}=w.get(t),c=new o.InstancedMesh(n,b,p.length),u=new o.Object3D,g=new o.Color;return c.name="Port \xB7 "+t,c.layers.enable(12),c.userData.aprons=p,c.receiveShadow=!0,p.forEach(({x:e,z:a,base:s,width:l,depth:d,height:M,angle:h,tint:T,seed:z=.5},L)=>{u.position.set(e,s,a),u.rotation.y=h,u.scale.set(l/i.x,M/i.y,d/i.z),u.updateMatrix(),c.setMatrixAt(L,u.matrix),T!=null?g.set(T).lerp(new o.Color(1,1,1),.46):g.setRGB(.88+z*.2,.94+z*.08,1.06-z*.21),c.setColorAt(L,g)}),c.computeBoundingSphere(),c}function A(t,p){let n=q("HabanaCasa",t);return n.material=b.clone(),n.material.onBeforeCompile=b.onBeforeCompile,p(n,7200),()=>n.material.dispose()}let x,F="",U=new o.Vector2;function X(t,p){if(!x)return;let n=Math.round(t/60)*60,i=Math.round(p/60)*60,c=[];r.traverseVisible(a=>{if(!a.userData.aprons)return;a.updateWorldMatrix(!0,!1);let s=a.matrixWorld.elements;for(let l of a.userData.aprons){let d=s[12]+l.x,M=s[14]+l.z;Math.abs(d-n)<525&&Math.abs(M-i)<525&&c.push([l,d,M])}});let u=r.userData.coastalShadow?.userData.roadTiles,g=n+"/"+i+"/"+[...u?.keys()??[]].join(",")+"/"+c.map(([,a,s])=>a+","+s).join("/");if(F===g)return;F=g,U.set(n,i);let e=x.image.getContext("2d");e.setTransform(1,0,0,1,0,0),e.fillStyle="black",e.fillRect(0,0,1024,1024),e.translate(512,512),e.scale(1.28,1.28);for(let[{width:a,depth:s,angle:l,name:d},M,h]of c){e.save(),e.translate(M-n,h-i),e.rotate(-l);let T=d==="SpanHall"||(d?.startsWith("Warehouse")??(a>36&&s>17)),z=a/2,L=s/2,Z=T?Math.min(18,10+s*.18):2.5;e.fillStyle=T?"#e80000":"#960000";let Q=T?9:3;if(e.fillRect(-z-Q,-L-Z,a+2*Q,s+2*Z),T){e.lineWidth=.78,e.strokeStyle="#e8cf00";for(let I of[-1,1]){e.beginPath(),e.moveTo(-z-1,I*(L+3)),e.lineTo(z+1,I*(L+3));for(let E=-z+2;E<z;E+=10)e.moveTo(E,I*(L+3)),e.lineTo(E,I*(L+9));e.stroke()}}e.restore()}for(let{b:a,roads:s}of u?.values()??[])if(!(!s||n+400<a.x||n-400>a.x+a.w||i+400<a.z||i-400>a.z+a.h)){e.save(),e.translate(a.x-n,a.z-i),e.scale(a.w/512,a.h/512),e.beginPath(),e.rect(0,0,512,512),e.clip();for(let[l,d]of[["street",5],["main",11]])e.lineCap="round",e.lineJoin="round",e.lineWidth=(d+2.4)*512/a.w,e.strokeStyle="#990000",e.stroke(s[l]),e.lineWidth=d*512/a.w,e.strokeStyle="#ff005a",e.stroke(s[l]),l==="main"&&(e.setLineDash([5*512/a.w,6*512/a.w]),e.strokeStyle="#ff975a",e.lineWidth=.5*512/a.w,e.stroke(s[l]),e.setLineDash([]));e.restore()}e.globalCompositeOperation="lighter";for(let[{width:a,depth:s,angle:l},d,M]of c){e.save(),e.translate(d-n,M-i),e.rotate(-l);for(let h of[2.8,1.25,.4])e.fillStyle=h>2?"#00002b":"#000066",e.fillRect(-a/2-h,-s/2-h,a+2*h,s+2*h);e.restore()}e.globalCompositeOperation="source-over",x.needsUpdate=!0}function H(t){if(!t?.isShaderMaterial||C.has(t)||t.fragmentShader.includes("uniform sampler2D portSurfaces;"))return;let p=t.fragmentShader.includes("vec2 quayUV="),n=p?"vec2 quayUV=":"float d=dist*fogDensity;";if(!t.fragmentShader.includes(n)||!p&&!t.fragmentShader.includes("float id=meta.x"))return;if(p&&!x){let u=document.createElement("canvas");u.width=u.height=1024,x=new o.CanvasTexture(u),x.flipY=!1}let i=t.fragmentShader;if(t.uniforms.portSurfaces={value:S},p)t.uniforms.apronMap={value:x},t.uniforms.apronOrigin={value:U},t.fragmentShader=`uniform sampler2D apronMap;uniform vec2 apronOrigin;
`+N+i.replace(n,ve+`
  `+n);else{let u=t===r.userData.uragaCity?.material?re:"";t.fragmentShader=N+i.replace(n,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
          ${u}
        }
        `+n)}t.needsUpdate=!0;let c=()=>{t.fragmentShader=i,delete t.uniforms.portSurfaces,delete t.uniforms.apronMap,delete t.uniforms.apronOrigin,t.needsUpdate=!0,C.delete(t),t.removeEventListener("dispose",c)};t.addEventListener("dispose",c),C.set(t,c)}let m=new Map;function P(t,p){let n=t.geometry.index;for(let[i,c]of p.hidden)n.array.set(c,i);n.needsUpdate=!0;for(let i of p.parts)i.removeFromParent(),i.dispose();m.delete(t)}function B(t,p){let n=p.map(a=>a.start).join("/"),i=m.get(t);if(i?.stamp===n)return;i&&P(t,i);let c=t.geometry.index,u=[],g=[],e=new Map;for(let a of p){let{start:s,end:l,pose:d}=a;e.has(d.name)||e.set(d.name,[]),e.get(d.name).push(d),u.push([s,c.array.slice(s,l)]),c.array.fill(c.array[s],s,l)}c.needsUpdate=!0;for(let[a,s]of e){let l=q(a,s);t.material===r.userData.uragaCity?.material&&s.every(ae)&&(l.material=k),t.add(l),g.push(l)}m.set(t,{stamp:n,parts:g,hidden:u})}let W,_,Y,K=0;function $(t,p){if(!t){if(W){for(let[e,a]of m)P(e,a);for(let e of[...C.values()])e();W=null}return}let{x:n,z:i}=p.position,c=performance.now();if(t===W&&c-K<360&&Math.hypot(n-_,i-Y)<48)return;_=n,Y=i,K=c,W=t;let u=[];r.traverseVisible(e=>{if(!e.isMesh)return;H(e.material);let a=e.userData.harborPlots;if(!a)return;e.updateWorldMatrix(!0,!1);let s=e.matrixWorld.elements,l=n-s[12],d=i-s[14],M=e.geometry.boundingSphere;if(!(M&&Math.hypot(l-M.center.x,d-M.center.z)>1150+M.radius))for(let h of a){let T=Math.hypot(h.row[1]-l,h.row[2]-d);if(T>1100||(h.pose===void 0&&(h.pose=ee(h)),!h.pose))continue;let z=T/Math.min(90,h.pose.width);z<=24&&u.push({mesh:e,lot:h,score:z})}});let g=new Map;u.sort((e,a)=>e.score-a.score);for(let{mesh:e,lot:a}of u.slice(0,30))g.has(e)||g.set(e,[]),g.get(e).push(a);for(let[e,a]of m)g.has(e)||P(e,a);for(let[e,a]of g)B(e,a.sort((s,l)=>s.start-l.start));X(n,i)}function ie(){$(null),b.dispose(),k.dispose();for(let t of w.values())t.geom.dispose();x?.dispose(),S.dispose(),D.close(),delete r.userData.harborKit}return r.userData.harborKit={update:$,dispose:ie,oldTown:A,batch:q,fit:J}}

})();return module.exports.harborKit(T,ctx)};