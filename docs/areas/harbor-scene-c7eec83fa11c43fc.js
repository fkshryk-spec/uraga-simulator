document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;
var F=Object.defineProperty;var te=Object.getOwnPropertyDescriptor;var oe=Object.getOwnPropertyNames;var re=Object.prototype.hasOwnProperty;var ae=(r,a)=>{for(var u in a)F(r,u,{get:a[u],enumerable:!0})},ne=(r,a,u,k)=>{if(a&&typeof a=="object"||typeof a=="function")for(let h of oe(a))!re.call(r,h)&&h!==u&&F(r,h,{get:()=>a[h],enumerable:!(k=te(a,h))||k.enumerable});return r};var se=r=>ne(F({},"__esModule",{value:!0}),r);var pe={};ae(pe,{harborKit:()=>ue});module.exports=se(pe);var H={file:"areas/harbor-kit-620208c75ef4feb5.js",integrity:"sha384-YgIIx170/rXbCLEhNrtCMm+6F8xeqYHDdph9yESWIW5pFjl682xUvdBhlTkTJyRN"};var J={file:"areas/harbor-materials-160d606425546115.js",integrity:"sha384-Fg1gZCVUYRWjkJhJxXXvut8vjJaBKJzA+hSskDdrd8hVtrjoM6Av0ZwwKACXSO5Q"};function Q({row:r,area:a,seed:u,base:k,height:h}){let R=0,D,g;for(let v=3,q=r.length-2;v<r.length;q=v,v+=2){let T=r[v]-r[q],A=r[v+1]-r[q+1],U=Math.hypot(T,A);U>R&&(D=T/U,g=A/U,R=U)}if(!R)return null;let M=1/0,S=-1/0,y=1/0,C=-1/0;for(let v=3;v<r.length;v+=2){let q=(D*r[v]+g*r[v+1])*.5,T=(D*r[v+1]-g*r[v])*.5;M=Math.min(M,q),S=Math.max(S,q),y=Math.min(y,T),C=Math.max(C,T)}let L=r[1]+(D*(M+S)-g*(y+C))/2,z=r[2]+(g*(M+S)+D*(y+C))/2,P=Math.max(S-M,C-y),j=Math.min(S-M,C-y);if(P*j*.976>a||j<12||P/j>4||h<5||h>39)return null;let V=-Math.atan2(g,D)+(S-M<C-y?Math.PI/2:0),B=a>1050&&r[0]<20?X(P,j,h,u):$(P,j,h);return B?{width:P*.994,depth:j*.994,height:h,base:k,x:L,z,angle:V,name:B,seed:u}:null}function $(r,a,u){return r>72||a>42||r/a>=3?null:u>=30&&r<=56&&a>=16?"PortTower":u>=11?"PortOffice":r<=36&&a<=23?"PortLoft":null}function X(r,a,u,k){return r>=a&&a>=12&&r/a<=4&&u>=5&&u<=39?r>=83&&a>=37&&a<85&&r<=165&&u>=11&&u<=22&&k>.71?"SpanHall":r>36&&a>=17&&u<23&&r<180&&a<85?r>65&&a>30&&k<.28?"WarehouseSaw":k>.58?"WarehouseFlat":"WarehouseGable":$(r,a,u):null}var _=`
uniform sampler2D portSurfaces;
vec3 portTex(vec2 p,vec2 tile){
  vec2 q=abs(fract(.5*p)*2.-1.);
  return texture2D(portSurfaces,tile*.5+.019+.462*q).rgb;
}
`,ce=`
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
`;async function fe(r){return Uint8Array.from(atob(await r),a=>a.charCodeAt(0))}async function ue(r,{scene:a,readPack:u,decode:k}){let[h,R]=await Promise.all([k(H,u),fe(u(J))]),D=await createImageBitmap(new Blob([R],{type:"image/webp"})),g=new r.Texture(D);g.flipY=!1,g.anisotropy=4,g.needsUpdate=!0;let M=new Map,S=new Map,y=new r.MeshLambertMaterial({vertexColors:!0});y.onBeforeCompile=t=>{t.uniforms.portSurfaces={value:g},t.vertexShader=`varying vec3 lotCoord;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
lotCoord=position;`),t.fragmentShader=_+`varying vec3 lotCoord;
`+t.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 coord=vec2(lotCoord.x+lotCoord.z,lotCoord.y);
      vec3 salt=portTex(coord/11.,vec2(1.));
      vec3 roof=portTex(lotCoord.xz/12.,vec2(0.));
      diffuseColor.rgb*=clamp(mix(salt,roof,abs(normalize(cross(dFdx(lotCoord),dFdy(lotCoord))).y))*.95+.49,vec3(.68),vec3(1.21));
      diffuseColor.rgb*=.69+.31*smoothstep(.02,2.1,lotCoord.y);`)},h.traverse(t=>{if(!t.isMesh)return;t.geometry.applyMatrix4(t.matrixWorld),t.geometry.computeBoundingBox();let f=t.geometry.boundingBox,n=f.getSize(new r.Vector3),s=f.getCenter(new r.Vector3);t.geometry.translate(-s.x,-f.min.y,-s.z),M.set(t.name,{geom:t.geometry,size:n}),t.material.dispose()});for(let t of["WarehouseGable","WarehouseFlat","WarehouseSaw","PortOffice","HabanaCasa","PortLoft","PortTower","SpanHall"])if(!M.has(t))throw Error("Missing model "+t);function C(t,f){let{geom:n,size:s}=M.get(t),l=new r.InstancedMesh(n,y,f.length),d=new r.Object3D,x=new r.Color;return l.name="Port \xB7 "+t,l.layers.enable(12),l.userData.aprons=f,l.receiveShadow=!0,f.forEach(({x:e,z:o,base:i,width:c,depth:p,height:b,angle:m,tint:W,seed:w=.5},O)=>{d.position.set(e,i,o),d.rotation.y=m,d.scale.set(c/s.x,b/s.y,p/s.z),d.updateMatrix(),l.setMatrixAt(O,d.matrix),W!=null?x.set(W).lerp(new r.Color(1,1,1),.46):x.setRGB(.88+w*.2,.94+w*.08,1.06-w*.21),l.setColorAt(O,x)}),l.computeBoundingSphere(),l}function L(t,f){let n=C("HabanaCasa",t);return n.material=y.clone(),n.material.onBeforeCompile=y.onBeforeCompile,f(n,7200),()=>n.material.dispose()}let z,P="",j=new r.Vector2;function V(t,f){if(!z)return;let n=Math.round(t/60)*60,s=Math.round(f/60)*60,l=[];a.traverseVisible(o=>{if(!o.userData.aprons)return;o.updateWorldMatrix(!0,!1);let i=o.matrixWorld.elements;for(let c of o.userData.aprons){let p=i[12]+c.x,b=i[14]+c.z;Math.abs(p-n)<525&&Math.abs(b-s)<525&&l.push([c,p,b])}});let d=a.userData.coastalShadow?.userData.roadTiles,x=n+"/"+s+"/"+[...d?.keys()??[]].join(",")+"/"+l.map(([,o,i])=>o+","+i).join("/");if(P===x)return;P=x,j.set(n,s);let e=z.image.getContext("2d");e.setTransform(1,0,0,1,0,0),e.fillStyle="black",e.fillRect(0,0,1024,1024),e.translate(512,512),e.scale(1.28,1.28);for(let[{width:o,depth:i,angle:c,name:p},b,m]of l){e.save(),e.translate(b-n,m-s),e.rotate(-c);let W=p==="SpanHall"||(p?.startsWith("Warehouse")??(o>36&&i>17)),w=o/2,O=i/2,N=W?Math.min(18,10+i*.18):2.5;e.fillStyle=W?"#e80000":"#960000";let Z=W?9:3;if(e.fillRect(-w-Z,-O-N,o+2*Z,i+2*N),W){e.lineWidth=.78,e.strokeStyle="#e8cf00";for(let I of[-1,1]){e.beginPath(),e.moveTo(-w-1,I*(O+3)),e.lineTo(w+1,I*(O+3));for(let E=-w+2;E<w;E+=10)e.moveTo(E,I*(O+3)),e.lineTo(E,I*(O+9));e.stroke()}}e.restore()}for(let{b:o,roads:i}of d?.values()??[])if(!(!i||n+400<o.x||n-400>o.x+o.w||s+400<o.z||s-400>o.z+o.h)){e.save(),e.translate(o.x-n,o.z-s),e.scale(o.w/512,o.h/512),e.beginPath(),e.rect(0,0,512,512),e.clip();for(let[c,p]of[["street",5],["main",11]])e.lineCap="round",e.lineJoin="round",e.lineWidth=(p+2.4)*512/o.w,e.strokeStyle="#990000",e.stroke(i[c]),e.lineWidth=p*512/o.w,e.strokeStyle="#ff005a",e.stroke(i[c]),c==="main"&&(e.setLineDash([5*512/o.w,6*512/o.w]),e.strokeStyle="#ff975a",e.lineWidth=.5*512/o.w,e.stroke(i[c]),e.setLineDash([]));e.restore()}e.globalCompositeOperation="lighter";for(let[{width:o,depth:i,angle:c},p,b]of l){e.save(),e.translate(p-n,b-s),e.rotate(-c);for(let m of[2.8,1.25,.4])e.fillStyle=m>2?"#00002b":"#000066",e.fillRect(-o/2-m,-i/2-m,o+2*m,i+2*m);e.restore()}e.globalCompositeOperation="source-over",z.needsUpdate=!0}function K(t){if(!t?.isShaderMaterial||S.has(t))return;let f=t.fragmentShader.includes("vec2 quayUV="),n=f?"vec2 quayUV=":"float d=dist*fogDensity;";if(!t.fragmentShader.includes(n)||!f&&!t.fragmentShader.includes("float id=meta.x"))return;if(f&&!z){let d=document.createElement("canvas");d.width=d.height=1024,z=new r.CanvasTexture(d),z.flipY=!1}let s=t.fragmentShader;t.uniforms.portSurfaces={value:g},f?(t.uniforms.apronMap={value:z},t.uniforms.apronOrigin={value:j},t.fragmentShader=`uniform sampler2D apronMap;uniform vec2 apronOrigin;
`+_+s.replace(n,ce+`
  `+n)):t.fragmentShader=_+s.replace(n,`
        if(dist<1350.){
          vec3 marks=N.y>.53?portTex(st/12.,vec2(.0)):portTex(st/13.,vec2(1.));
          c*=mix(vec3(1.),clamp(.62+.72*marks,vec3(.73),vec3(1.18)),1.-smoothstep(120.,1350.,dist));
        }
        `+n),t.needsUpdate=!0;let l=()=>{S.delete(t),t.removeEventListener("dispose",l)};t.addEventListener("dispose",l),S.set(t,()=>{t.fragmentShader=s,delete t.uniforms.portSurfaces,delete t.uniforms.apronMap,delete t.uniforms.apronOrigin,t.needsUpdate=!0,l()})}let B=new Map;function v(t,f){let n=t.geometry.index;for(let[s,l]of f.hidden)n.array.set(l,s);n.needsUpdate=!0;for(let s of f.parts)s.removeFromParent(),s.dispose();B.delete(t)}function q(t,f){let n=f.map(o=>o.start).join("/"),s=B.get(t);if(s?.stamp===n)return;s&&v(t,s);let l=t.geometry.index,d=[],x=[],e=new Map;for(let o of f){let{start:i,end:c,pose:p}=o;e.has(p.name)||e.set(p.name,[]),e.get(p.name).push(p),d.push([i,l.array.slice(i,c)]),l.array.fill(l.array[i],i,c)}l.needsUpdate=!0;for(let[o,i]of e){let c=C(o,i);t.add(c),x.push(c)}B.set(t,{stamp:n,parts:x,hidden:d})}let T,A,U,Y=0;function G(t,f){if(!t){if(T){for(let[e,o]of B)v(e,o);for(let e of[...S.values()])e();T=null}return}let{x:n,z:s}=f.position,l=performance.now();if(t===T&&l-Y<360&&Math.hypot(n-A,s-U)<48)return;A=n,U=s,Y=l,T=t;let d=[];a.traverseVisible(e=>{if(!e.isMesh)return;K(e.material);let o=e.userData.harborPlots;if(!o)return;e.updateWorldMatrix(!0,!1);let i=e.matrixWorld.elements,c=n-i[12],p=s-i[14],b=e.geometry.boundingSphere;if(!(b&&Math.hypot(c-b.center.x,p-b.center.z)>1150+b.radius))for(let m of o){let W=Math.hypot(m.row[1]-c,m.row[2]-p);if(W>1100||(m.pose===void 0&&(m.pose=Q(m)),!m.pose))continue;let w=W/Math.min(90,m.pose.width);w<=24&&d.push({mesh:e,lot:m,score:w})}});let x=new Map;d.sort((e,o)=>e.score-o.score);for(let{mesh:e,lot:o}of d.slice(0,30))x.has(e)||x.set(e,[]),x.get(e).push(o);for(let[e,o]of B)x.has(e)||v(e,o);for(let[e,o]of x)q(e,o.sort((i,c)=>i.start-c.start));V(n,s)}function ee(){G(null),y.dispose();for(let t of M.values())t.geom.dispose();z?.dispose(),g.dispose(),D.close(),delete a.userData.harborKit}return a.userData.harborKit={update:G,dispose:ee,oldTown:L,batch:C,fit:X}}

return module.exports.harborKit(T,ctx)};