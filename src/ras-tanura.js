// Ras Tanura, Gulf departure. All dimensions except the game interface
// are visual approximations. Deliberately fictional plant, road and pipe
// layouts. No navigation, collision, chart, weather or actor data here.
// Sources and reproduction: RAS-TANURA.md.
import {routes} from './north-routes.js';
import {chart,offset,move,rad} from './north-voyage.js';
import {isLand,landMeshHeight} from './north-land.js';

const tau=Math.PI*2,signs=[-1,1];
const pipe=0xb1b5ae,limestone=0xd4c5a8,concrete=0xa89e8c,white=0xebeae1;
const dark=0x263239,steel=0x53626a,galv=0x879398,deck=0x73756e,glass=0x37576a;
const amber=0xe0a42f,ochre=0xb58242,oxide=0x935338,blue=0x5f8d99;
const warm=0xffc779,cool=0xc7e9fc,pale=0xffe5ba;
const clamp=x=>Math.max(0,Math.min(1,x));
const blend=(a,b,t)=>a+(b-a)*t;

const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const unit=a=>{const len=Math.hypot(...a)||1;return a.map(v=>v/len);};
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
function randomSequence(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Split the index buffer into structural outlines, fittings and close-up
// detail. LOD switches are draw ranges, with a single material per batch.
function batch(T,lamps){
  const xyz=[],colours=[],uv=[],sets=[[],[],[]],paints=new Map();
  let level=0;
  function lod(n,f){
    const before=level;
    level=Math.max(n,level);
    f();
    level=before;
  }
  function vertex(c,p,shade=1,lit=0,metal=0){
    let rgb=paints.get(c);
    if(!rgb){
      const v=new T.Color(c);
      rgb=[v.r*255,v.g*255,v.b*255];
      paints.set(c,rgb);
    }
    const i=xyz.length/3;
    xyz.push(...p);
    colours.push(Math.round(rgb[0]*shade),Math.round(rgb[1]*shade),Math.round(rgb[2]*shade));
    uv.push(lit,metal);
    return i;
  }
  function quad(i,j,k,l){
    const f=sets[level];f.push(i,j,k);if(l!=null)f.push(i,k,l);
  }
  function face(c,a,b,d,e,lit=0,shade=1){
    const v=p=>vertex(c,p,shade,lit);
    quad(v(a),v(b),v(d),e?v(e):null);
  }
  // Horizontal rectangles, clockwise seen from below.
  function box(c,x,y,z,w,h,d,lit=0,base=true){
    const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h/2,s=y-h/2;
    const A=[a,s,l],B=[a,s,r],C=[b,s,r],D=[b,s,l];
    const E=[a,t,l],F=[a,t,r],G=[b,t,r],H=[b,t,l];
    face(c,A,B,F,E,lit,.91);face(c,B,C,G,F,lit);
    face(c,C,D,H,G,lit);face(c,D,A,E,H,lit,.91);
    face(c,E,F,G,H,lit);
    if(base)face(c,A,D,C,B,lit,.67);
  }
  function line(c,a,b,w,h=w,lit=0){
    // Thin braces use a vertical or horizontal ribbon viewed from either side.
    const v=sub(b,a),len=Math.hypot(v[0],v[2]);
    const upright=Math.abs(v[1])>len*2;
    const off=upright?[w*.35,0,w*.35]:
      Math.abs(v[1])<len*.25?[0,h*.5,0]:
      unit(cross(v,Math.abs(v[2])>=Math.abs(v[0])?[1,0,0]:[0,0,1])).map(x=>x*w*.5);
    face(c,sub(a,off),sub(b,off),add(b,off),add(a,off),lit);
  }
  function beam(c,a,b,w,h=w,lit=0){
    const axis=unit(sub(b,a)),v=unit(cross(axis,Math.abs(axis[1])>.998?[1,0,0]:[0,1,0]));
    const u=cross(v,axis);
    const edge=(p,i,j)=>p.map((x,k)=>x+v[k]*i*w*.5+u[k]*j*h*.5);
    const section=p=>[edge(p,-1,-1),edge(p,-1,1),edge(p,1,1),edge(p,1,-1)];
    const l=section(a),r=section(b);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(c,l[i],l[j],r[j],r[i],lit,i===3?.65:1);
    }
  }
  // Revolve a profile, with a hard edge at each change of slope and smooth
  // lighting around each circumference. Each row is [elevation,radius,
  // colour to next row, brightness, warm light, specular response].
  function turn(x,z,profile,n=16){
    for(let k=1;k<profile.length;k++){
      const [y,r,c,s=1,lit=0,metal=.45]=profile[k-1];
      const [v,d,,t=1]=profile[k];
      const base=xyz.length/3;
      if(d===0||r===0){
        const cap=vertex(c,[x,d===0?v:y,z],s,lit,metal);
        for(let i=0;i<n;i++){
          const a=tau*i/n;
          vertex(c,[x+Math.cos(a)*(r||d),d===0?y:v,z+Math.sin(a)*(r||d)],s,lit,metal);
        }
        for(let i=0;i<n;i++){
          const j=(i+1)%n;
          quad(cap,base+1+(d===0?j:i),base+1+(d===0?i:j));
        }
      }else{
        for(let i=0;i<n;i++){
          const a=tau*i/n,u=Math.cos(a),w=Math.sin(a);
          vertex(c,[x+r*u,y,z+r*w],s,lit,metal);
          vertex(c,[x+d*u,v,z+d*w],t,lit,metal);
        }
        for(let i=0;i<n;i++){
          const a=base+2*i,b=base+2*((i+1)%n);
          quad(a,a+1,b+1,b);
        }
      }
    }
  }
  // A spherical-cap roof has a continuous highlight from rim to crown.
  // Share each ring between neighbours so normals stay smooth in both axes.
  function dome(c,x,z,y,r,h,n=32,rows=8){
    const R=(r*r+h*h)/(2*h),angle=Math.acos(1-h/R);
    const start=xyz.length/3;
    for(let j=0;j<rows;j++){
      const a=angle*(1-j/rows),d=R*Math.sin(a),v=y+h-R*(1-Math.cos(a));
      for(let i=0;i<n;i++){
        const t=tau*i/n;
        vertex(c,[x+d*Math.cos(t),v,z+d*Math.sin(t)],j===0?.83:1,.036,.31);
      }
      if(j>0)for(let i=0;i<n;i++){
        const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;
        quad(a,a+n,b+n,b);
      }
    }
    const cap=vertex(c,[x,y+h,z],1,.036,.31);
    for(let i=0;i<n;i++)quad(start+(rows-1)*n+i,cap,start+(rows-1)*n+(i+1)%n);
  }
  function cylinder(c,x,z,y,h,r,n=10,lit=0){
    turn(x,z,[[y,r,c,.91,lit],[y+h,r,c,1,lit],[y+h,0]],n);
  }
  // Sweep continuous round pipes around a polyline without cracks at joints.
  function tube(c,points,r,n=8,lit=0){
    let prior,up;
    for(let i=0;i<points.length;i++){
      const p=points[i],left=points[i-1],right=points[i+1];
      const axis=!left?unit(sub(right,p)):!right?unit(sub(p,left)):
        unit(add(unit(sub(right,p)),unit(sub(p,left))));
      const v=unit(cross(axis,up??(Math.abs(axis[1])>.98?[1,0,0]:[0,1,0])));
      up=unit(cross(v,axis));
      const start=xyz.length/3;
      for(let j=0;j<n;j++){
        const u=r*Math.cos(j*tau/n),w=r*Math.sin(j*tau/n);
        const shade=.69+.31*clamp(.62+(v[1]*u+up[1]*w)/r);
        vertex(c,p.map((x,k)=>x+v[k]*u+up[k]*w),shade,lit,.86);
      }
      if(prior!=null)for(let j=0;j<n;j++){
        const k=(j+1)%n;
        quad(prior+j,start+j,start+k,prior+k);
      }
      prior=start;
    }
  }
  function lamp(x,y,z,c=warm,power=1,strength=0){
    lamps.push({x,y,z,c,power,strength});
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(colours,3,true));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(sets[0].concat(sets[1],sets[2]));
    g.computeVertexNormals();g.computeBoundingSphere();
    g.userData.ranges=[sets[0].length,sets[0].length+sets[1].length,g.index.count];
    return g;
  }
  return {box,beam,line,face,turn,dome,cylinder,tube,lamp,lod,finish};
}
function finishMaterial(T,night){
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:30,specular:0x55565b});
  material.name='Ras Tanura / limestone, steel and sand';
  material.onBeforeCompile=shader=>{
    shader.uniforms.rtNight=night;
    const vary='varying vec2 rtFinish; varying vec3 rtPoint;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrtFinish=uv;rtPoint=position;');
    shader.fragmentShader=vary+'uniform float rtNight;\n'+shader.fragmentShader
      .replace('#include <specularmap_fragment>',`#include <specularmap_fragment>
        specularStrength*=.08+max(0.,rtFinish.y)*.92;
        // The ribs are in metres on the cylindrical storage shells.
        if(rtFinish.y>1.){
          float ring=rtPoint.y*.415;
          float blur=max(.005,fwidth(ring));
          float seam=(1.-smoothstep(.01,.016+blur,min(fract(ring),1.-fract(ring))))*(1.-smoothstep(.14,.54,blur));
          diffuseColor.rgb*=1.-.22*seam;
        }
        // Faint salt film and surface breakup, anchored to this model.
        float wear=sin(rtPoint.y*.87+rtPoint.z*.23)+sin(.61*rtPoint.x-.29*rtPoint.z);
        diffuseColor.rgb*=1.+.024*wear;
      `)
      .replace('#include <opaque_fragment>',`
        vec3 tint=rtFinish.x<0.?vec3(.45,.72,1.):vec3(1.,.54,.175);
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.65,.78,.91),rtNight);
        outgoingLight+=rtNight*tint*abs(rtFinish.x)*(.34+.66*diffuseColor.rgb);
        // Low PAR floods grazing the rolled shells and tower bodies. These
        // are surface highlights, avoiding a light per lamp in the renderer.
        if(rtFinish.y>1.){
          float stripe=.5+.5*cos(.178*rtPoint.z+.089*rtPoint.x);
          float height=max(0.,rtPoint.y-5.);
          float wash=pow(stripe,6.)*exp(-height*.068);
          outgoingLight+=rtNight*wash*vec3(.32,.165,.047)*diffuseColor.rgb;
        }else if(rtFinish.y>.81&&rtFinish.y<.85){
          float shelf=.5+.5*sin(rtPoint.y*.73+rtPoint.x*.32);
          outgoingLight+=rtNight*vec3(.25,.122,.03)*shelf*shelf*diffuseColor.rgb;
        }
        #include <opaque_fragment>
      `);
  };
  return material;
}

// One additive pass for the harbour. Fixed, non-flashing, depth-tested
// points only. These are scenery lamps, separate from simulated signals.
function lightField(T,lamps,uniforms){
  const g=new T.BufferGeometry(),xyz=[],rgb=[],energy=[];
  for(const p of lamps){
    xyz.push(p.x,p.y,p.z);rgb.push(...new T.Color(p.c).toArray());energy.push(p.power);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('lampTint',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('power',new T.Float32BufferAttribute(energy,1));
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float rtNight,rtFog;
      attribute vec3 lampTint;
      attribute float power;
      varying vec3 halo;
      varying float energy;
      void main(){
        vec3 p=(modelViewMatrix*vec4(position,1.)).xyz;
        float d=max(1.,length(p));
        gl_Position=projectionMatrix*vec4(p,1.);
        float fog=exp(-rtFog*rtFog*d*d);
        gl_PointSize=clamp((7.4+3200./(d+95.))*sqrt(power),3.25,34.);
        energy=rtNight*fog*power*(.4+1.04*exp(-d*.00031));
        halo=lampTint;
      }
    `,
    fragmentShader:`
      varying vec3 halo;
      varying float energy;
      void main(){
        vec2 k=2.*gl_PointCoord-1.;
        float d=dot(k,k);
        if(d>1.)discard;
        float a=1.5*exp(-45.*d)+.38*exp(-8.*d)+.04*(1.-d);
        gl_FragColor=vec4(halo,min(1.,a*energy));
        #include <colorspace_fragment>
      }
    `
  });
  const points=new T.Points(g,mat);
  points.name='Ras Tanura / steady shore lighting';
  return points;
}

// Thin bands under the causeway lamps. The apparent foot of each reflection
// follows the camera. Depth testing lets the hull, piles and waves break it up.
function glints(T,lamps,uniforms){
  const g=new T.BufferGeometry(),xyz=[],uv=[],indices=[],power=[];
  for(const {x,y,z,strength=1} of lamps){
    const i=xyz.length/3;
    for(const u of [-1,1])for(const v of [0,1]){xyz.push(x,y,z);uv.push(u,v);power.push(strength);}
    indices.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('glintPower',new T.Float32BufferAttribute(power,1));
  g.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 coord;
      varying float phase;
      varying float attenuation;
      uniform float rtFog;
      attribute float glintPower;
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        vec2 ray=cameraPosition.xz-p.xz;
        float d=max(length(ray),.01);
        float foot=clamp(p.y/(p.y+max(1.,cameraPosition.y)),.05,.82);
        float t=clamp(foot+(uv.y-.5)*min(.42,150./d),.02,.96);
        vec2 side=vec2(ray.y,-ray.x)/d;
        p.xz+=ray*t+side*uv.x*clamp(.005*d,1.4,5.5);
        p.y=.065;
        coord=uv;
        phase=t*d+position.x*.318;
        attenuation=glintPower*exp(-d*d*rtFog*rtFog);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float rtTime,rtNight;
      varying vec2 coord;
      varying float phase;
      varying float attenuation;
      void main(){
        float e=sin(phase*2.11+rtTime*2.4)*.4+sin(phase*1.012-rtTime*.95)*.45;
        float p=coord.x+.23*e;
        float a=exp(-7.*p*p)*smoothstep(-.36,.84,e);
        float gate=sin(3.14159*coord.y)*(1.-abs(coord.x));
        gl_FragColor=vec4(1.,.54,.16,.46*rtNight*gate*a*attenuation);
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const result=new T.Mesh(g,mat);
  result.frustumCulled=false;
  result.name='Ras Tanura / trestle reflections';
  return result;
}
// The first section is the public interface to the in-game loading deck.
// Positive lateral distances point toward the ship's bow at the join.
function trestleCourse(origin){
  const theta=(origin.heading-90)*rad,run=112,radius=42;
  const turn=run+radius*(theta+Math.PI/2);
  const sin=Math.sin(theta),cos=Math.cos(theta);
  const centre=[(65+run)*sin-radius*cos,-(65+run)*cos-radius*sin];
  function at(s,u,y){
    if(s<=run)return [(65+s)*sin+u*cos,y,-(65+s)*cos+u*sin];
    const a=Math.max(-Math.PI/2,theta-(s-run)/radius);
    return [centre[0]+(radius+u)*Math.cos(a)-Math.max(0,s-turn),y,centre[1]+(radius+u)*Math.sin(a)];
  }
  return {at,run,turn,end:turn+centre[0]+2040};
}
// Occasional cantilevered working platforms break up the long causeway.
// They are decorative. There is no link to the berth or the vessel state.
function servicePocket(g,curve,t,s,near){
  const {face,line,beam,lamp,tube,lod}=g;
  const at=(d,u,y)=>curve.at(t+d,u*s,y);
  const len=near?3.6:4.3;
  const width=near?7.72:7.3;
  beam(steel,at(-len,6.22,7.56),at(len,6.22,7.56),width-4.66,.38);
  face(0x8a928f,at(-len,4.97,7.79),at(len,4.97,7.79),at(len,width,7.79),at(-len,width,7.79),.085);
  for(const u of signs){
    const d=u*len;
    beam(steel,at(0,3.81,3.86),at(d*.83,width-.21,7.39),.36);
    beam(galv,at(d,4.79,7.4),at(d,width,7.4),.28);
    beam(amber,at(d,5,8.92),at(d,width,8.92),.09);
    for(let j=0;j<2;j++){
      const edge=at(d*(j+1)*.5,width,7.75);
      line(amber,edge,add(edge,[0,1.22,0]),.13);
    }
  }
  for(const y of [8.37,8.92])beam(amber,at(-len,width,y),at(len,width,y),.093,.088,.13);
  beam(0x8d9292,at(-1.8,6.16,8.64),at(.26,6.16,8.64),1.17,1.71);
  for(const d of [-1.78,.26])face(0x7b8181,at(d,5.57,7.79),at(d,6.75,7.79),at(d,6.75,9.48),at(d,5.57,9.48));
  beam(0xc6c4b9,at(-1.89,6.18,9.54),at(.36,6.18,9.54),1.33,.14);
  beam(ironwork,at(-1.87,6.19,7.96),at(.35,6.19,7.96),1.31,.31);
  beam(steel,at(2.8,6.45,7.75),at(2.8,6.45,10.46),.13);
  beam(pale,at(2.62,6.45,10.33),at(2.98,6.45,10.33),.32,.32,1.35);
  lamp(...at(2.8,6.45,10.41),pale,.92);
  lod(1,()=>{
    const a=width+.24;
    for(const d of [1.37,2.09]){
      beam(amber,at(d,a,1.33),at(d,a,8.7),.087);
      beam(steel,at(d,a,7.57),at(d,width-.15,7.57),.09);
      beam(amber,at(d,a,8.66),at(d,width,8.66),.08);
    }
    for(let y=1.56;y<7.84;y+=.42)line(galv,at(1.37,a,y),at(2.09,a,y),.083);
    for(let i=0;i<4;i++)line(dark,at(-1.56,6.759,8.57+i*.14),at(-.18,6.759,8.57+i*.14),.07);
    if(!near)return;
    const ring=i=>at(-2.43+.42*Math.cos(i*tau/16),width+.14,8.48+.42*Math.sin(i*tau/16));
    const points=Array.from({length:17},(_,i)=>ring(i));
    tube(0xcd572c,points,.096,5,.09);
    for(let i=0;i<16;i+=4)tube(white,[points[i],points[i+1]],.099,5,.12);
    for(let i=0;i<13;i++){
      const d=.51+i*.207;
      line(steel,at(d,5.3,7.812),at(d,7.38,7.812),.052);
    }
  });
}
function crossing(g,curve,from,to){
  const {at,run,turn}=curve;
  const {face,beam,cylinder,tube,line,lod,lamp}=g;
  const stops=[from];
  if(from===0){
    stops.push(run);
    for(let i=1;i<=14;i++)stops.push(blend(run,turn,i/14));
  }
  stops.push(to);
  const strip=(c,u,y,v,h,light=0)=>{
    for(let i=1;i<stops.length;i++){
      const a=stops[i-1],b=stops[i];
      face(c,at(a,u,y),at(a,v,h),at(b,v,h),at(b,u,y),light);
    }
  };
  strip(0x525958,-5,7.8,5,7.8,.037);
  strip(0x4c575b,-4.8,6.76,4.8,6.76);
  for(const s of signs){
    const e=s*5;
    strip(concrete,e,7.8,e,7.25);
    strip(0x596269,e,7.25,s*4.8,7.08);
    strip(steel,s*4.8,7.08,s*4.8,6.76);
    strip(0xa8a395,e,7.805,s*3.84,7.805);
    strip(amber,s*3.89,7.83,s*4.02,7.83);
    strip(0xb58939,e,7.81,e,7.98);
    strip(0xe3ad45,e,8.84,e,8.93,.084);
    lod(1,()=>strip(0xbd9440,e,8.34,e,8.4));
    lod(2,()=>strip(0x544f49,s*4.16,7.84,s*4.27,7.84));
    if(from===0)lod(1,()=>{
      strip(0x9a9c93,e+s*.028,7.21,e+s*.028,7.39);
      strip(0x665e4f,e+s*.035,7.36,e+s*.035,7.39);
      strip(oxide,e+s*.03,7.09,e+s*.03,7.14);
      strip(steel,s*3.71,7.86,s*3.83,7.86);
    });
  }
  for(const u of [-3,-1,1,3]){
    strip(dark,u-.49,7.82,u+.52,7.82);
    tube(pipe,stops.map(t=>at(t,u,9)),.55,from===0?18:10,.046);
  }
  function pipeBand(t,u,r,w,c){
    tube(c,[at(t-w*.5,u,9),at(t+w*.5,u,9)],r,from===0?12:7);
  }
  const near=from===0;
  const bays=Math.ceil((to-from)/28);
  const step=(to-from)/bays;
  for(let i=0;i<bays;i++){
    const t=from+i*step;
    // The first support belongs to the loading terminal.
    if(t>1){
      beam(concrete,at(t,-5.45,6.36),at(t,5.45,6.36),1.72,.86);
      if(near?(i===1||i===4||i===10):i%11===3){
        servicePocket(g,curve,t,i%2===1?-1:1,near);
      }
      for(const s of signs){
        const [x,,z]=at(t,3.78*s,0);
        cylinder(0x787e7a,x,z,-3.6,9.64,.75,near?10:6);
        cylinder(0x344349,x,z,-1,2.43,.788,near?10:6);
        lod(1,()=>{
          beam(steel,at(t,s*3.8,1.3),at(t,-s*3.8,5.8),.24,.21);
          cylinder(oxide,x,z,5.21,.65,.78,8);
          if(near){
            cylinder(0x506063,x,z,1.08,.55,.805,10);
            cylinder(0xb7a58a,x,z,4.94,.29,.81,10);
            for(const f of signs){
              const a=at(t+f*.82,s*4.44,6.6),b=at(t+f*.82,s*4.44,6.91);
              beam(ironwork,a,b,.38);
            }
          }
        });
      }
    }
    if(i%2===0){
      const s=(i%4===0?1:-1),v=t+step*.58;
      const [x,,z]=at(v,s*4.72,0);
      cylinder(steel,x,z,7.79,7.36,.106,6);
      beam(galv,at(v,s*4.72,15.04),at(v,s*3.46,15.61),.119);
      beam(steel,at(v-.34,s*3.47,15.64),at(v+.34,s*3.47,15.64),.91,.21);
      beam(pale,at(v-.27,s*3.47,15.49),at(v+.27,s*3.47,15.49),.79,.09,1.6);
      const p=at(v,s*3.47,15.33);
      lamp(...p,pale,1.34,i%4===0&&v<curve.end-230?1:0);
      lod(1,()=>{
        const p=t+step*.58;
        face(0xb7a993,at(p-3,s*3.92,7.86),at(p+3,s*3.92,7.86),
          at(p+3,s*4.88,7.86),at(p-3,s*4.88,7.86),.34);
      });
    }
    lod(1,()=>{
      for(let j=0;j<(near?8:4);j++){
        const q=t+j*step/(near?8:4);
        for(const s of signs){
          const a=at(q-.055,s*4.975,7.91),b=at(q+.055,s*4.975,7.91);
          face(amber,a,b,add(b,[0,1.01,0]),add(a,[0,1.01,0]));
        }
      }
      for(let j=0;j<(near?3:1);j++){
        const q=t+step*(j+.23)/(near?3:1);
        beam(steel,at(q,-3.77,8.08),at(q,3.77,8.08),.62,.41);
        for(const u of [-3,-1,1,3]){
          if(near){
            beam(0x958676,at(q,u-.49,8.31),at(q,u+.49,8.31),.46,.33);
            pipeBand(q,u,.593,.26,0x797d77);
          }
        }
      }
      if(!near)return;
      for(const u of [-3,-1,1,3]){
        const q=t+step*.53+.37*u;
        pipeBand(q,u,.638,.24,0x6d7778);
        lod(2,()=>{
          for(const s of signs)pipeBand(q+s*.14,u,.677,.085,0x888d88);
          pipeBand(q-1.1,u,.562,.057,0x707672);
          if(i%3===0)pipeBand(q+1.25,u,.564,.49,u>0?0x9a7564:0x899d9b);
        });
      }
      if(t<150)lod(2,()=>{
        for(let j=0;j<12;j++){
          const q=t+step*(j+.5)/12;
          for(const s of signs)line(steel,at(q,s*4.24,7.84),at(q,s*4.88,7.84),.026);
        }
      });
    });
  }
}
// The simulated peninsula is coarse. Check every parcel against the active
// game mask and use the *displayed* surface when it is available.
function parcel(origin){
  const coast=new Map();
  const xy=(x,z)=>move(origin,x,z);
  function dry(x,z){
    const p=xy(x,z);return isLand(p.lon,p.lat);
  }
  function height(x,z){
    const p=xy(x,z);return Math.max(1.55,landMeshHeight(p.lon,p.lat)??1.55);
  }
  function contains(x,z,w,d){
    if(!dry(x,z))return false;
    return signs.every(i=>signs.every(j=>dry(x+i*w*.5,z+j*d*.5)));
  }
  function shore(z){
    if(coast.has(z))return coast.get(z);
    // Start offshore. Follow the east-facing sandy edge of the first spit.
    let a=Math.min(-990,z*.99-200),b=a;
    while(a>-14200&&!dry(a,z)){b=a;a-=95;}
    if(a<=-14200)return null;
    while(dry(b,z)&&b<0)b+=55;
    for(let i=0;i<10;i++){
      const mid=(a+b)*.5;
      if(dry(mid,z))a=mid;else b=mid;
    }
    coast.set(z,a);return a;
  }
  return {dry,height,contains,shore};
}
function tank(g,x,z,y,r,h,k,domelike){
  const {turn,cylinder,beam,face,line,lamp,lod,box}=g;
  const n=domelike?32:r>31?22:16;
  const tint=domelike?0xe2d9c7:[0xdeddd3,0xd6d9d5,0xb7c3c4,0xe6dfcc,0xe1e6e4][k%5];
  const seam=k%4===0?0x809da4:0xb4bcb8,roof=y+h;
  const rim=(a,d,v)=>[x+Math.cos(a)*d,v,z+Math.sin(a)*d];
  // Dark annular foot, rolled shell, recessed floating cover or low cones.
  turn(x,z,[
    [y-.15,r+2,concrete,.64],[y+.83,r+1.76,0x595e5d,.83],
    [y+1.23,r+.11,tint,.59,.03,1.2],[y+3.05,r,tint,.91,.036,1.2],
    [roof-1.27,r,seam,1,.048],[roof-.48,r+.12,white],
    [roof,r+.32,steel],...(domelike?[[roof,r-.32]]:[[roof-.51,r-.57,0xa3a9a3,.76],[roof+(k%3===1?2.56:-1.03),0]])
  ],n);
  const spin=k%5===2||k%5===4?-1:1;
  const a=spin*(.18+((k*13)%7)*.197);
  const top=rim(a,domelike?r-.25:r*.81,roof);
  cylinder(steel,top[0],top[2],roof-.8,1.56,1.64,8);
  cylinder(white,top[0],top[2],roof+.74,.37,1.72,8);
  if(k%2===0)lamp(...rim(.731,r+.81,roof+1.27),pale,.68);
  // Stair flights run around the shell, with light outer handrails.
  const steps=domelike?13:8;
  for(let i=0;i<steps;i++){
    const p=a-spin*i*.152,q=a-spin*(i+1)*.152;
    const l=blend(roof,y+1,i/steps),v=blend(roof,y+1,(i+1)/steps);
    face(0x828986,rim(p,r+.06,l),rim(q,r+.06,v),rim(q,r+1.89,v),rim(p,r+1.89,l));
    face(steel,rim(p,r+1.89,l),rim(q,r+1.89,v),rim(q,r+1.89,v-.6),rim(p,r+1.89,l-.6));
    lod(1,()=>{
      line(ochre,rim(p,r+1.91,l+1),rim(q,r+1.91,v+1),.15);
      line(steel,rim(q,r+1.92,v),rim(q,r+1.92,v+1.05),.18);
    });
  }
  const d=rim(a+spin*.23,r+.59,0);
  cylinder(seam,d[0],d[2],y,h+.53,.43,6);
  const base=rim(a+spin*.23,r+3.5,y+1.3);
  beam(steel,[d[0],y+1.3,d[2]],base,.72);
  box(0x797f7b,base[0],base[1],base[2],1.64,1.97,1.28);
  if(domelike){
    const rise=r*.656;
    const R=(r*r+rise*rise)/(2*rise),angle=Math.acos(1-rise/R);
    g.dome(0xf3ebdb,x,z,roof,r,rise);
    cylinder(0xb8aea0,x,z,roof+rise-.15,1.23,1.76,10);
    cylinder(white,x,z,roof+rise+.97,.32,2.21,10);
    const top=roof+rise;
    for(let i=0;i<12;i++){
      const t=tau*i/12;
      // Vertical ribs and shallow shadows break up the large pale shell.
      const l=angle*.86;
      const v=rim(t,r+.03,y+1.37),u=rim(t,r+.03,roof-.41);
      line(0xb6ada0,v,u,.57);
      lod(1,()=>{
        for(let j=0;j<5;j++){
          const rib=b=>rim(t,(R+.09)*Math.sin(b),top-R+(R+.09)*Math.cos(b));
          line(0xd8d4c8,rib(angle-j*l/5),rib(angle-(j+1)*l/5),.28);
        }
      });
    }
    const path=(j,offset)=>{
      const b=angle*j/9;
      return rim(a,(R+offset)*Math.sin(b),top-R+(R+offset)*Math.cos(b));
    };
    for(let i=0;i<9;i++){
      beam(0xaaa69a,path(i,.26),path(i+1,.26),1.46,.21);
      line(0x888b84,path(i,1.28),path(i+1,1.28),.17);
      line(0x888b84,path(i+1,1.28),path(i+1,.18),.16);
    }
    lamp(...rim(-.74,r+1.13,roof+.92),warm,.87);
  }
  lod(1,()=>{
    if(!domelike){
      const p=rim(a,r-.6,roof+.06);
      beam(0xc8c8bd,p,[x,roof-.55,z],1.4,.37);
      cylinder(concrete,x,z,roof-1.2,k%3===1?4.8:1.44,1.85,8);
    }
    const edge=roof+1.02;
    for(let i=0;i<n;i++){
      const angle=i*tau/n;
      const v=rim(angle,r-.37,edge),u=rim(angle+tau/n,r-.37,edge);
      line(steel,v,u,.14);
      if(i%2===0)line(steel,rim(angle,r-.37,roof-.15),v,.16);
    }
    for(const angle of [a+spin*.12,a+spin*.37,a-spin*.24]){
      const p=rim(angle,r+.64,0);
      line(white,[p[0],y+.64,p[2]],[p[0],roof,p[2]],.35);
    }
  });
}
function tankFarm(g,land,x,z,nx,nz,step,seed){
  const {box,lamp,beam,cylinder,lod}=g;
  const r=randomSequence(seed);
  const sx=step*(nx-.04),sz=step*(nz-.04);
  if(!land.contains(x,z,sx+4,sz+4))return;
  let y=2.65;
  for(const i of [-1,0,1])for(const j of [-1,0,1])y=Math.max(y,land.height(x+i*sx*.47,z+j*sz*.47)+.24);
  box(0x837d71,x,y*.5-.32,z,sx,y+.64,sz);
  box(0xb8ad96,x,y+.054,z,sx-.71,.14,sz-.71);
  for(const s of signs){
    // Embankments hugging the tank rows.
    box(0xa99a7f,x,y+.77,z+s*(sz*.5-1.7),sx-3,1.54,2.7);
    box(0xafa38f,x+s*(sx*.5-1.7),y+.77,z,2.7,1.54,sz-3);
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const u=x+step*(i-(nx-1)*.5),v=z+step*(j-(nz-1)*.5);
    // Three pale domes among lower flat tanks, as in Eastern Chamber's
    // seaward photograph. The compound layout is intentionally fictitious.
    const domelike=seed===8&&i===nx-1;
    const radius=step*(.345+r()*.041),h=step*.18+3.1+r()*3.7;
    const k=seed+i*nz+j;
    tank(g,u,v,y+.13,domelike?step*.406:radius,domelike?step*.34:h,k,domelike);
  }
  const a=x+sx/2-5.8;
  for(let i=0;i<3;i++){
    const b=a-i*1.16;
    beam([steel,pipe,galv][i],[b,y+2.48,z-sz*.5],[b,y+2.48,z+sz*.5],.84,.84,.06);
  }
  for(let j=0;j<sz-8;j+=27){
    const b=z-sz*.5+j+5;
    box(steel,a-1.3,y+1.24,b,4.4,2.21,.83);
    if(j%81===0){
      cylinder(steel,a+1.63,b,y,11,.19,5);
      box(white,a+1.32,y+11,b,.86,.39,1.48,.79);
      lamp(a+1.69,y+11,b,j%162===0?cool:pale,.92);
    }
  }
  lod(1,()=>{
    for(let i=1;i<nz;i++){
      const b=z+(i-nz*.5)*step;
      for(let j=0;j<3;j++)beam(j===1?0x938672:pipe,[x-sx*.46,y+2,b+j],[a,y+2,b+j],.77);
    }
  });
}
// A small family of straight retorts, stepped columns and service stacks.
// The staggered heights and lighting break up the silhouette at ship scale.
function column(g,x,z,y,h,r,k){
  const {turn,line,cylinder,beam,lod,lamp,box,tube}=g;
  const c=[0xbabebb,0xaab1b0,0xcac8b5,0x96a6a8,0xdbd8ca][k%5];
  const top=y+h,s=signs[k%2],slim=k%4===0;
  const tip=r*(slim?.59:.87),waist=y+.58*h;
  turn(x,z,[
    [y,r*1.17,steel,.64],[y+2.1,r*1.17,galv],[y+3,r,c,.73,.06,.87],
    [waist,r,c,1,.08,.83],[waist+2.65,tip,c,.94,.052,.87],
    [top-1.1,tip,c],[top+.21,tip*.68,galv],[top+.55,0]
  ],12);
  const decks=Math.max(2,Math.round(h/11));
  for(let i=1;i<=decks;i++){
    const v=blend(y,top-1.54,i/decks);
    const d=(v>waist+1?tip:r)+1.49;
    // Wide platform edges remain legible from across the bay.
    turn(x,z,[[v-.73,d,steel,.76,.21],[v,d]],9);
    const a=k*.83+i*2.41;
    lamp(x+Math.cos(a)*d,v+1.42,z+Math.sin(a)*d,k%5===3?cool:warm,.79+(i%2)*.31);
    if(i%2===1||i===decks){
      line(white,[x+d+.34,v+1.38,z-.85],[x+d+.34,v+1.38,z+.85],.45,.45,1.2);
      lamp(x+d+.55,v+1.45,z,k%4===1?pale:warm,1.14);
    }
    lod(1,()=>{
      turn(x,z,[[v,d,0x9ba6a5],[v,d-1.57,galv]],9);
      turn(x,z,[[v+.89,d-.11,amber,1,.46],[v+1.06,d-.11]],9);
      for(let j=0;j<4;j++){
        const u=x+Math.cos(j*tau/4)*d,w=z+Math.sin(j*tau/4)*d;
        line(steel,[u,v-.2,w],[u,v+1,w],.17);
      }
    });
  }
  const u=x+r+1.11,v=z+s*(r+1);
  cylinder(0x758187,u,z,y,h*.84,.38,6);
  cylinder(seamColour(k),x,v,y,h*.93,.52,6);
  if(k%3===2){
    const a=z-s*(r+3.33);
    tube(pipe,[[x,top-.7,z],[x,top+2.3,z],[x,top+3.45,z-s*.92],
      [x,top+3.45,a+s*1.42],[x,top+2.5,a],[x,y+9.2,a],[x+2.5,y+6.5,a],[x+23,y+6.5,a]],.92,7,.11);
  }else{
    beam(pipe,[x,top-.27,z],[x,top+.32,v],.77);
    beam(pipe,[x,top+.32,v],[x,y+h*.93,v],.72);
  }
  lod(1,()=>{
    box(steel,u+.68,y+h*.47,z,.57,h*.94,.76);
    for(let j=7;j<h-3;j+=8.7)beam(oxide,[x,y+j,z],[u+.54,y+j,z],.35);
    if(!slim)beam(steel,[x,top,z],[x,top+3.41,z],.22);
  });
}
function seamColour(i){return [0x9e9c90,0x9fa8a9,0x99684c,0xaab0b1][i%4];}
function chimney(g,x,z,y,h,r,k){
  const {turn,cylinder,lamp,lod}=g;
  const t=y+h;
  turn(x,z,[
    [y,1.31*r,0x8f8675,.64],[y+h*.26,1.06*r,0xb9b7a9],
    [t-17,.82*r,k%2?0xb76142:0x787873],[t-12,.79*r,0xdcdacc],
    [t-7,.77*r,k%2?0xa54832:0x868988],[t-2,.75*r,0x4b4842],
    [t,.78*r,dark],[t,.53*r,dark],[t-1.58,.53*r]
  ],10);
  // Unlit tops: no additional signals. Sparse warm maintenance lights below.
  for(let i=1;i<4;i++){
    const a=y+h*i/4;
    cylinder(steel,x,z,a,.57,r*1.16+1.2,10,.13);
    if(i<3)lamp(x+r*1.28,a+.5,z,pale,.64);
  }
  lod(1,()=>cylinder(ironwork,x+r*1.24,z,y,h-.76,.23,6));
}
const ironwork=0x495a60;
function rack(g,x,z,y,length,width,h,k){
  const {box,beam,face,lod,lamp,cylinder}=g;
  const count=Math.round(length/16);
  for(const s of signs){
    const u=x+s*width*.42;
    for(let j=0;j<=count;j++){
      const a=z+length*(j/count-.5);
      box(steel,u,y+h*.5,a,.61,h,.63);
      if(s>0){
        beam(galv,[x-width*.47,y+h,a],[x+width*.47,y+h,a],.56,.75);
        if(j%2===0){
          lamp(u+.65,y+h+.74,a,k%4===0?cool:warm,1.14);
          g.line(pale,[u+.46,y+h+.68,a-1.28],[u+.46,y+h+.68,a+1.28],.46,.46,k%4===0?-.87:1.14);
        }
      }
      if(j<count&&j%3!==1)lod(1,()=>{
        const l=a+length/count;
        beam(steel,[u,y+.6,a],[u,y+h*.74,l],.39);
        beam(galv,[u,y+.6,l],[u,y+h*.74,a],.37);
      });
    }
    box(ironwork,u,y+h-1.6,z,.72,.91,length,.17);
    if(s>0)g.line(0xc4b699,[u+.43,y+h-1.53,z-length*.5],[u+.43,y+h-1.53,z+length*.5],.34,.34,k%4===0?-.25:.51);
  }
  for(const s of [-.31,-.16,0,.16,.31]){
    const u=x+s*width;
    beam(s<0?pipe:s===0?0x958c7a:0xbec9c7,[u,y+h+.73,z-length*.5],[u,y+h+.73,z+length*.5],1.15,1.28,.087);
  }
  if(k%2!==0)return;
  // Circular fan housings above a bank of air coolers.
  box(0x8d9899,x,y+h+2.21,z,width*1.06,1.23,length,.045);
  for(let j=0;j<count;j++){
    const a=z+length*((j+.5)/count-.5);
    cylinder(0xaeb9b8,x,a,y+h+2.8,1.26,width*.41,10);
    cylinder(dark,x,a,y+h+4.05,.18,width*.36,10);
    lod(1,()=>{
      const r=width*.35;
      face(steel,[x-r,y+h+4.3,a-.28],[x+r,y+h+4.3,a-.28],[x+r,y+h+4.3,a+.28],[x-r,y+h+4.3,a+.28]);
    });
  }
}
// Open-sided, multi-level pipe galleries. Use flat cross braces for the
// exposed face and swept pipe elbows where they break the skyline.
function galleries(g,x,z,y,d,seed){
  const {line,face,lamp,lod,tube,beam}=g;
  const r=randomSequence(2037+seed);
  const count=Math.max(4,Math.floor(d/18)),step=d/count;
  let prev=0;
  for(let i=0;i<count;i++){
    const l=z-d*.5+i*step,v=l+step;
    const floors=2+((Math.floor(i/3)+seed)%3);
    const top=y+floors*5.82,colour=(i+seed)%7<2?cool:warm;
    const bar=(c,q,h,s=0)=>face(c,[x,q,l],[x,q+h,l],[x,q+h,v],[x,q,v],s);
    line(steel,[x,y,l],[x,Math.max(top,prev),l],.95);
    line(galv,[x-8,y,l],[x-8,Math.max(top,prev),l],1.24);
    if(i===count-1)line(steel,[x,y,v],[x,top,v],1.21);
    for(let j=1;j<=floors;j++){
      const q=y+j*5.82;
      bar(ironwork,q-.72,.72,.17);
      face(0x808987,[x,q,l],[x-8,q,l],[x-8,q,v],[x,q,v],.08);
      if(i%2===0||j===floors){
        lamp(x+.47,q+.96,l+1.84,colour,1.22);
        bar(j===floors?0xd89a33:pipe,q+.94,.31,colour===cool?-.61:.84);
        line(white,[x+.21,q+1.14,l+1.37],[x+.21,q+1.14,l+3.86],.34,.34,colour===cool?-1.1:1.35);
      }
      lod(1,()=>{
        const a=x+.08;
        line(galv,[a,q-5.7,l],[a,q-.4,v],.37);
        if(i%3!==0)line(steel,[a,q-5.7,v],[a,q-.4,l],.37);
        line(0x958b72,[x-2,q+1.68,l],[x-2,q+1.68,v],1.04);
        line(0xb4bec0,[x-4,q+1.72,l],[x-4,q+1.72,v],1.32);
      });
    }
    if(i%3===1){
      const at=x-3,u=l+.41*step,h=top+4+r()*11;
      tube(0xa6b1b0,[[at-5,y+1,u],[at-5,h-2,u],[at-5,h,u+1.8],[at,h,u+3.4],
        [at,h,u+7],[at,h-1.76,u+8.63],[at,y+2,u+8.63]],1.19,7,.12);
      beam(steel,[at+1,top+.62,u-3],[at+1,h-1,u-3],.66);
      lamp(at+.43,top+1.5,u+7.6,warm,1.28);
    }
    if(i%3===2){
      for(let j=0;j<floors;j++){
        const q=y+j*5.82;
        const a=j%2?l+2:v-2,b=j%2?v-2:l+2;
        line(steel,[x+.8,q,a],[x+.8,q+5.82,b],.93);
        line(amber,[x+.91,q+1.34,a],[x+.91,q+7.16,b],.29,.29,.46);
      }
    }
    prev=top;
  }
}
function works(g,land,x,z,w,d,seed,high){
  if(!land.contains(x,z,w+1,d+1))return;
  const {box,cylinder,beam,lamp,line,lod}=g;
  const random=randomSequence(seed),y=Math.max(2.53,land.height(x,z)+.6);
  box(0x8d8475,x,y*.5-.5,z,w,y+1,d);
  box(0xaba594,x,y+.06,z,w-.6,.14,d-.6);
  const n=Math.max(3,Math.floor(d/52));
  const east=x+w*.45,west=x-w*.36;
  for(let i=0;i<n;i++){
    const b=z+d*((i+.55)/n-.5),p=west+random()*18;
    const k=seed+i;
    if(i%3!==1){
      column(g,x+5-random()*17,b,y,high*(.56+.52*random()),3.62+random()*3.62,k);
      if(i%2===0)column(g,x+24,b+7,y,high*(.37+random()*.3),3+random()*2,k+2);
    }
    const h=9+random()*10;
    box(0xb7b6aa,p,y+h*.5,b,41,h,38,.052);
    box(0x849094,p,y+h+.5,b,43,1.3,39.4);
    box(0x59686b,p+20.66,y+h*.68,b,.4,2.1,33,-.31);
    if(i%3===0)chimney(g,p+3,b-7,y+h,high*(.72+.41*random()),3.12,k);
    if(i%3===1){
      const u=x+18;
      cylinder(0xb6c2c1,u,b,y,19,9.42,14);
      cylinder(0x768a8a,u,b,y+17.5,1.15,9.85,14);
      const lower=[u+12,y+3,b-6];
      beam(steel,lower,[u+12,y+21,b-6],1.18);
      beam(pipe,[u+12,y+21,b-6],[u+2,y+21,b-6],1.25);
    }
    const a=east-31;
    const levels=i%3===0?4:2;
    for(let j=0;j<levels;j++){
      const q=y+4.8+j*5.8;
      box(steel,a,q,b,21,.71,35,.17);
      box(0xa7a397,a,q+.46,b,21.57,.19,35.5,.26);
      for(const f of signs)lamp(a+10.92,q+1.23,b+13*f,j===0&&i%2?cool:warm,1.09);
      if(j>1)continue;
      beam(j?galv:ochre,[a,q+2.36,b-13],[p+11,q+2.36,b-13],.83,.96,.13);
    }
    for(const s of signs)for(const f of signs)box(ironwork,a+s*9.31,y+levels*3,b+f*15.81,.65,levels*6,.67);
    for(let k=0;k<3;k++)cylinder(k===1?pipe:galv,a+(k-1)*5,b+2,y,levels*6+3+random()*5,1.68,7,.14);
    lod(1,()=>{
      for(const s of signs){
        const t=a+s*10;
        line(amber,[t,y+levels*6,b-16],[t,y+levels*6,b+16],.32,.34,.23);
        beam(steel,[t,y+1,b-16],[t,y+levels*6-1,b+16],.63);
        beam(steel,[t,y+1,b+16],[t,y+levels*6-1,b-16],.63);
      }
    });
  }
  galleries(g,x+48,z,y,d-15,seed);
  rack(g,east,z,y,d-8,12,8.21,seed);
  rack(g,x-w*.17,z,y,d-8,14.4,13.54,seed+1);
  for(const s of signs){
    const u=x+w*.467,v=z+s*(d*.49-1);
    cylinder(steel,u,v,y,22.7,.24,6);
    box(steel,u,y+22.33,v,1.03,2.12,4.7);
    box(pale,u+.62,y+22.45,v,.26,1.17,3.84,.98);
    lamp(u+.84,y+22.4,v,pale,1.17,.48);
  }
}
function dunes(g,land,x,z,w,d,h,seed){
  // An asymmetric, low windward slope and a short lee slope.
  if(!land.contains(x,z,w,d))return;
  const base=land.height(x,z),rand=randomSequence(seed);
  const c=seed%2?0xc6a374:0xd2b382;
  const peak=base+h,rows=[];
  for(let i=0;i<=6;i++){
    const t=i/6,u=x+w*(t-.5),v=z+Math.cos(t*6+seed)*d*.12;
    const a=peak*(.79+.21*rand())*Math.sin(Math.PI*t);
    const p=[[u,.4,v-d*.37],[u,a*.83,v-d*.11],[u,a,v+d*.03],[u,.42,v+d*.39]];
    if(!p.every(([a,,b])=>land.dry(a,b)))return;
    rows.push(p);
  }
  for(let i=1;i<rows.length;i++){
    const p=rows[i],prev=rows[i-1];
    g.face(0xc7a271,prev[0],p[0],p[1],prev[1]);
    g.face(c,prev[1],p[1],p[2],prev[2]);
    g.face(0xb18b5e,prev[2],p[2],p[3],prev[3]);
  }
}
function coastRibbon(g,land){
  const {face,beam,lamp}=g;
  const rand=randomSequence(9133);
  let prev;
  for(let z=-13140;z<=1570;z+=z< -2600?75:29){
    const a=land.shore(z);
    if(a==null||!land.dry(a-65,z)){prev=null;continue;}
    const yard=z>-1760;
    const beach=z< -2900;
    const base=land.height(a-12,z);
    const line=[[a-1.3,.28,z],[a-3,1.71,z],[a-14,base+.47,z],[a-34,base+.61,z],
      [a-46,base+.67,z],[a-58,base+.46,z],[a-73,base+.35,z]];
    if(prev&&Math.abs(a-prev[0][0])<143){
      const strip=(i,c,s=0)=>face(c,prev[i],line[i],line[i+1],prev[i+1],s);
      strip(0,0x887a61);
      if(yard&&Math.sin(z*.0051)>.22&&[.17,.5,.67].every(f=>
          land.contains(blend(prev[0][0],line[0][0],f),blend(prev[0][2],z,f),.72,.72))){
        // Short stretches of retaining wall alternating with rock and sand.
        const a=prev[0],b=line[0],u=add(a,[-.62,2.27,0]),v=add(b,[-.62,2.27,0]);
        face(0x736e60,a,b,v,u);
        face(0xc2b69f,u,v,add(v,[-4.12,0,0]),add(u,[-4.12,0,0]));
        g.line(0x5f5c56,add(a,[-.2,.61,0]),add(b,[-.2,.61,0]),.39);
        for(const f of [.17,.67]){
          const p=u.map((t,i)=>blend(t,v[i],f));
          beam(0x666d6b,p,add(p,[0,.94,0]),.21);
        }
        g.line(0x958c76,add(u,[0,.94,0]),add(v,[0,.94,0]),.16);
      }
      strip(1,yard?0xbcb19d:0xd9bd93);
      strip(2,yard?0xb4a78b:rand()<.5?0xe2cba6:0xddc499);
      strip(3,beach?0x7d8b51:0xbcaa8f);
      strip(4,0x70716b,.044);
      strip(5,beach?0x848a53:0xc6ae8a);
    }
    prev=line;
    if(yard||z> -2600){
      for(let j=0;j<4;j++){
        const x=a-5-rand()*3.75,v=z+rand()*9-4;
        if(!land.dry(x,v))continue;
        const h=1.66+rand()*1.12,r=1.73+rand()*2.4;
        const A=[x-r,h-.44,v],B=[x,h-.72,v+r],C=[x+r,h-.49,v],D=[x,.31,v-r],E=[x+r*.3,h,v+.35];
        if(![A,B,C,D,E].every(([u,,w])=>land.dry(u,w)))continue;
        face(0xae9978,A,B,E);face(0x998975,B,C,E);face(0x827463,C,D,E);face(0xb3a285,D,A,E);
      }
    }
    if(z> -2700&&rand()<.26){
      const x=a-46;
      const pole=[x,base+9.6,z];
      beam(steel,[x,base,z],pole,.21);
      beam(steel,pole,[x+.98,base+10.08,z],.17);
      g.line(white,[x+1,base+10.1,z-.67],[x+1,base+10.1,z+.67],.43,.43,.96);
      lamp(x+1.17,base+10.03,z,pale,.93,.29);
    }
  }
  // Sparse sandy hummocks extend past the built-up waterfront.
  for(let i=0;i<102;i++){
    const z=-2220-rand()*10500,a=land.shore(z);
    if(a==null)continue;
    dunes(g,land,a-156-rand()*665,z,74+rand()*190,88+rand()*111,1.3+rand()*5,i+4);
  }
}
function palm(g,x,y,z,h,k){
  const {beam,face}=g;
  const top=[x+Math.sin(k)*h*.09,y+h,z+Math.cos(k)*h*.084];
  beam(0x66513b,[x,y-1,z],top,.51);
  for(let i=0;i<8;i++){
    const a=k+i*tau/8,v=Math.cos(a),u=Math.sin(a);
    const l=h*(.31+.095*Math.sin(k+i));
    const c=[0x586433,0x566536,0x47532f,0x64704a][(i+k)%4];
    const pt=(t,b,s)=>[top[0]+l*(v*t+u*s),top[1]+l*b,top[2]+l*(u*t-v*s)];
    const p=pt(.5,.22,-.22),q=pt(.53,.22,.22);
    face(c,top,p,pt(1,i%3?.014:-.32,0),q);
    if(i%2===0)face(0x777840,top,pt(.16,.21,.115),pt(.48,.61,0),pt(.26,.22,-.085));
  }
}
function waterfrontPark(g,land){
  const {box,face,beam,lamp,line}=g;
  const rand=randomSequence(317);
  let index=0;
  for(let z=-7390;z<=-2810;z+=52){
    const a=land.shore(z);
    if(a==null)continue;
    for(const inset of [38,68]){
      const u=a-inset+rand()*6,v=z+rand()*8;
      if(!land.dry(u,v))continue;
      palm(g,u,land.height(u,v),v,9+rand()*6,index++);
    }
    if(index%6!==0)continue;
    const u=a-44,y=land.height(u,z);
    beam(steel,[u,y,z],[u,y+10.5,z],.18);
    for(const s of signs){
      const p=[u+s*1.81,y+11.21,z];
      line(steel,[u,y+9.5,z],p,.18);
      lamp(...p,pale,.87);
    }
  }
  // A free interpretation of the pale sail silhouette and open shades.
  const z=-3425,x=land.shore(z)-49,y=land.height(x,z);
  box(limestone,x,y+.68,z,12,1.36,18);
  beam(white,[x,y+1,z],[x,y+22,z],.57);
  for(const s of signs){
    const a=[x,y+1.27,z+s*.56],b=[x,y+1.27,z+s*6.9];
    const c=[x,y+9.1,z+s*8.21],d=[x,y+10.7,z+s*.56];
    face(0xe6d9c1,a,b,c,d,.13);
    face(white,d,c,[x,y+(s===1?20.2:15.8),z+s*.56],undefined,.1);
    const v=z+s*115,u=land.shore(v)-49;
    if(!land.dry(u,v))continue;
    for(const t of signs){
      for(const e of signs)beam(limestone,[u+e*6,y,v+t*5],[u,y+6.4,v+t*3],.68);
      face(0xe2d5b7,[u+t*6,y+2,v-5],[u,y+6.6,v-4],[u,y+6.6,v+4],[u+t*6,y+2,v+5]);
    }
    lamp(u,y+4,v,pale,.87);
  }
}
function prayerHall(g,land,x,z,k){
  if(!land.contains(x,z,46,39))return;
  const {box,turn,lamp}=g;
  const y=land.height(x,z)+.18;
  box(0xd8c8ac,x,y+3.2,z,39,13.3,32);
  box(white,x,y+9.91,z,39.6,.51,32.6);
  turn(x,z,[[y+10,7.6,limestone],[y+13,7.5,white],[y+16,6.33,white],
    [y+18,4.42,white],[y+19.8,.82,ochre],[y+21.6,0]],12);
  for(const s of signs){
    const u=x+17,v=z+s*14;
    if(k===1&&s===-1)continue;
    turn(u,v,[[y-2,2.44,white],[y+20.4,1.8,limestone],[y+22.2,2.92,white],
      [y+23.1,2.82,glass],[y+23.4,1.56,white],[y+30,1.18,limestone],
      [y+30.37,1.64,white],[y+36.45,.25,ochre],[y+37.7,0]],8);
    lamp(u+1.8,y+23.31,v,cool,.68);
  }
}
// Behind the beach: small garden houses between groups of apartment blocks.
// Roof ridges, arcades, hedges and trees give the horizon an uneven edge.
function treeCanopy(g,x,y,z,r,k){
  const {face,line}=g;
  const c=[0x556132,0x647143,0x485c39,0x7b7940][k%4];
  const point=i=>[x+r*Math.sin(i*tau/5),y+r*(1.36+.2*Math.sin(i+k)),z+r*Math.cos(i*tau/5)];
  line(0x5d513d,[x,y-.8,z],[x,y+1.34*r,z],r*.24);
  for(let j=0;j<5;j++){
    face(c,point(j),point(j+1),[x+r*.18,y+r*2.2,z],undefined,0,.85+.15*Math.sin(k+j));
    face(0x465139,point(j+1),point(j),[x,y+r*.63,z]);
  }
}
function gardenHouse(g,x,z,y,k){
  const {box,face,beam,line,lamp,lod}=g;
  const tint=[0xc6ac8a,0xe6d9bc,0xd3b88f,0xcfc6b1,0xbca38d][k%5];
  const roof=[0x84674d,0xcbaf82,0xb78a63,0xc9bcaa][k%4];
  const top=y+5.6+(k%3===0?3.22:0),h=top-y;
  const u=x+12,v=x-12,d=14,ridge=top+2.67;
  box(tint,x,y+(h-2)*.5,z,24,h+2,d*2,0,false);
  for(const s of signs){
    const edge=x+13*s;
    face(roof,[edge,top,z-15],[edge,top,z+15],[x,ridge,z+10],[x,ridge,z-10]);
    face(roof,[u+1,top,z+s*15],[v-1,top,z+s*15],[x,ridge,z+s*10]);
    face(glass,[x-9,y+2,z+s*14.09],[x+8,y+2,z+s*14.09],[x+8,y+4,z+s*14.09],[x-9,y+4,z+s*14.09],k%2?.32:.09);
  }
  const p=u+.08;
  face(glass,[p,y+1.38,z-11.5],[p,y+4.52,z-11.5],[p,y+4.52,z+11.5],[p,y+1.38,z+11.5],k%3?.43:-.22);
  box(limestone,u+1.87,y+4.72,z,4.1,.47,24,.047);
  for(const f of [-1,0,1])line(white,[u+3.47,y,z+10.6*f],[u+3.47,y+4.68,z+10.6*f],.83);
  box(0x66703f,x+18.8,y+.67,z,2.31,2.39,26,0,false);
  treeCanopy(g,x+14.7,y,z+16,4+k%3,k);
  if(k%3===1)palm(g,x+15,y,z-14,11.7,k);
  if(k%2===0)lamp(u+4.35,y+3.61,z+4,pale,.75);
  lod(1,()=>{
    if(h>8)box(0x536773,x+12.11,y+6.61,z,.29,1.75,19,.14);
    for(let i=-1;i<2;i++){
      const w=z+i*6;
      beam(white,[p+.21,y+1.42,w],[p+.21,y+4.49,w],.42);
    }
    box(0xa69779,x+4,top+.13,z+3,4,2.86,5.7);
  });
}
// The ochre, rounded waterfront building in the Eastern Chamber photograph
// suggested this detached landmark. The scale and position are artistic.
function watersideOffice(g,land){
  const x=-1960,z=45;
  if(!land.contains(x,z,109,131))return;
  const y=land.height(x,z)+.3;
  const {turn,face,box,line,lamp,beam,cylinder}=g;
  const wall=0xcfaa70,stone=0xe7cca1;
  box(0xaa9b82,x,y*.5-.47,z,92,y+1,115,0,false);
  box(wall,x-9,y+8.3,z,34,16.5,58);
  box(stone,x-9,y+16.91,z,35,1,59);
  box(0x958675,x-7,y+18.4,z,23,2.71,21);
  for(const s of signs){
    const u=x+4,v=z+s*24;
    turn(u,v,[[y,13.9,0x8a7157],[y+1.6,13.8,wall],
      [y+4.1,13.78,0x394c50,1,s===1?.14:-.09],[y+7.52,13.78,stone],
      [y+8.43,14.11,wall],[y+10.4,13.6,glass,1,s===1?-.22:.19],
      [y+14.82,13.58,stone],[y+16.65,14.22,0xcbb385],[y+16.65,0]],18);
    for(let j=0;j<=9;j++){
      const a=(j/9-.5)*Math.PI,p=u+Math.cos(a)*13.96,q=v+Math.sin(a)*13.96;
      line(stone,[p,y+1,q],[p,y+16.61,q],.77);
    }
    cylinder(stone,u,v,y+16.4,2.55,7.6,12);
    lamp(u+14.52,y+8.19,v,pale,.94);
    for(let j=0;j<4;j++){
      const a=x-27+j*18,b=z+s*(49+Math.sin(j)*4);
      palm(g,a,y,b,10+Math.sin(j+s*4)*2,5+j+s);
      treeCanopy(g,a+5.14,y,b,3.34,7+j+s);
    }
  }
  box(stone,x+10,y+10.49,z,12,20.98,23);
  box(glass,x+16.14,y+10.19,z,.51,15.61,17.98,-.24);
  box(wall,x+10,y+21.85,z,13,1.98,24);
  for(let k=-2;k<=2;k++){
    box(stone,x+16.67,y+10.6,z+k*4.2,1.15,15.55,.63);
    for(const s of signs){
      const a=z+k*4.2;
      beam(white,[x+19+s*2,y,a],[x+19+s*2,y+4.14,a],.52);
    }
  }
  box(stone,x+19,y+4.3,z,7,.61,19,.37);
  for(let j=0;j<4;j++){
    const a=z-18+j*11.2,p=x+34;
    line(galv,[p,y,a],[p,y+7.69,a],.28);
    lamp(p,y+7.69,a,warm,.76,.23);
  }
  const a=x+43,b=z-57;
  face(0x74736b,[a,y+.09,b],[a-9,y+.09,b],[a-9,y+.09,b+114],[a,y+.09,b+114],.057);
}
function town(g,land,near){
  const {box,face,lamp,lod}=g;
  const r=randomSequence(near?19257:3321);
  const paints=[0xd5c6a3,0xb6ab94,0xe4d3b7,0xc8b99d,0xe4dfcc,0xd9ad82,0xc5bfb0];
  const rows=near?17:28;
  for(let i=0;i<rows;i++){
    const z=near?-2270-i*92:-3840-i*193;
    const edge=land.shore(z);
    if(edge==null)continue;
    for(let j=0;j<(near?5:8);j++){
      const x=edge-(near?104:151)-j*(near?65:102);
      const u=x+r()*16,v=z+r()*42;
      const w=near?23+r()*24:27+r()*38,d=near?26+r()*36:33+r()*53;
      if(!land.contains(u,v,w+3,d+3))continue;
      if(i%7===2&&j===2){prayerHall(g,land,u,v,i%2);continue;}
      const y=land.height(u,v);
      if((near&&i<9&&j<2&&(i+j)%4!==2)||(!near&&j===0&&i%3!==1)){
        if(land.contains(u,v,46,48))gardenHouse(g,u,v,y,i*7+j);
        continue;
      }
      const h=(3+Math.floor(r()*4))*3.1+(j===3&&i%6===0?14:0);
      const tone=paints[Math.floor(r()*paints.length)];
      box(tone,u,y+h*.5-1.74,v,w,h+3.48,d,0,false);
      if(i%2===0||near)box(0xcbbda5,u+w*.18,y+h+1.53,v,w*.5,3.11,d*.48);
      if(j===0||i%3===0)lamp(u+w*.52,y+h*.75,v,j===0?warm:cool,.76);
      const l=u+w*.5+.07;
      if(!near){
        const t=y+h*.68;
        if(j<3||i%2===1){
          const c=i%4===2?-.14:.12;
          face(glass,[l,t,v-d*.4],[l,t+2.3,v-d*.4],[l,t+2.3,v+d*.4],[l,t,v+d*.4],c);
          face(glass,[l-w*.84,t,v+d*.502],[l-w*.84,t+2.3,v+d*.502],[l,t+2.3,v+d*.502],[l,t,v+d*.502],c);
        }
        continue;
      }
      for(let t=4;t<h-1.49;t+=3.23){
        const a=v-d*.43,b=v+d*.43;
        const glint=r()<.32?.42:.046;
        face(glass,[l,t+y,a],[l,t+y+1.41,a],[l,t+y+1.41,b],[l,t+y,b],glint);
        const k=(i*3+j*7+Math.floor(t/3))%5;
        if(k<=2){
          const p=l+.09,q=v+(k-1)*d*.18,w=d*.065;
          face(0x637a81,[p,t+y,q-w],[p,t+y+1.4,q-w],[p,t+y+1.4,q],[p,t+y,q],k===2?-.61:.82);
        }
        if((i+j)%3!==1){
          const left=u-w*.36,right=u+w*.36,front=v+d*.5+.07;
          face(glass,[left,t+y,front],[right,t+y,front],[right,t+y+1.38,front],[left,t+y+1.38,front],glint);
        }
      }
      lod(1,()=>{
        if(j<3&&(i+j)%3===2){
          for(let t=3.42;t<h-1;t+=3.23){
            const a=v-d*.39,b=v+d*.39;
            face(limestone,[l,t+y,a],[l+2.8,t+y,a],[l+2.8,t+y,b],[l,t+y,b]);
            face(white,[l+2.8,t+y,a],[l+2.8,t+y+.77,a],[l+2.8,t+y+.77,b],[l+2.8,t+y,b],.086);
          }
        }
        box(white,u,y+h+.15,v,w+.6,.4,d+.6);
        if(j<3&&(i+j)%3===1){
          const a=u+w*.28;
          box(0x998574,a,y+h+3.76,v-4,5.1,1.56,6.91);
          if(i%2===1)g.cylinder(white,a,v+8,y+h+3.1,3.31,2.42,7);
        }
        for(let t=-2;t<=2;t++)box(tone,l+.24,y+h*.5,v+t*d*.18,1.02,h,d*.058);
        if((i+j)%3!==1)for(let t=-1;t<=1;t++){
          const a=u+w*t*.19,b=v+d*.5+.13;
          face(tone,[a-1,y,b],[a+1,y,b],[a+1,y+h,b],[a-1,y+h,b]);
        }
      });
    }
  }
}
// Low LOD for the horizon on the far side of the gulf. Draw only the
// visible massing. The city strips, palms, port and hill crests deliberately
// have different rhythms; no surveyed building footprints are used.
function horizon(g,land,sector){
  const {box,beam,turn,lamp,face}=g;
  const rng=randomSequence(15201+sector);
  const paints=[0xd6c6a6,0xd5cbb7,0xbdb7af,0xae9a83,0xc2c9c8,0xa89d87,0xaeb9c2];
  function district(x,z,dx,dz,n,kind){
    for(let i=0;i<n;i++){
      const t=(i+rng())/n;
      const u=x+dx*t+(rng()-.5)*544,v=z+dz*t+(rng()-.5)*585;
      const city=kind==='city',tower=city&&i%8===1;
      const w=(41+rng()*89)*(tower?.51:1),d=(35+rng()*83)*(tower?.58:1);
      if(!land.contains(u,v,w,d))continue;
      const y=land.height(u,v);
      const green=kind==='grove'||(kind==='oasis'&&i%3===0);
      if(green){
        const h=6+rng()*9;
        const tone=i%3===1?0x677446:0x475a39;
        box(tone,u,y+h*.27-1,v,w,h*.74+2,d,0,false);
        face(tone,[u-w*.5,y+h*.62,v],[u-w*.27,y+h*.96,v],[u+w*.4,y+h*.88,v],[u+w*.5,y+h*.62,v]);
        if(i%4===0)palm(g,u+w*.33,y,v-d*.46,h+4,i);
        continue;
      }
      const tall=tower?44+rng()*47:(city?13:7)+rng()*(city?22:15);
      const c=tower?0x8fa9b3:paints[(i*5+3)%paints.length];
      box(c,u,y+tall*.5-3,v,w,tall+6,d,.023,false);
      if(tower||i%5===3)box(limestone,u+w*.1,y+tall+2,v,w*.72,5,d*.71);
      if(tower){
        for(let j=1;j<6;j++){
          const q=y+tall*j/6;
          face(glass,[u-w*.49,q,v-d*.51],[u+w*.49,q,v-d*.51],[u+w*.49,q+3,v-d*.51],[u-w*.49,q+3,v-d*.51],j%2?.32:-.14);
        }
        box(white,u+w*.42,y+tall*.5,v-d*.51,5.7,tall,2.8);
        if(i%3===0){
          const p=[u-w*.23,y+tall+14,v];
          face(0xa7bdbe,[u-w*.31,y+tall+4,v-d*.32],[u+w*.41,y+tall+4,v-d*.32],p);
          face(0x7b968e,[u+w*.41,y+tall+4,v-d*.32],[u+w*.41,y+tall+4,v+d*.32],p);
        }else if(i%3===1){
          box(0xc2c2af,u,y+tall+6,v,w*.47,6,d*.49);
          g.line(steel,[u,y+tall+8,v],[u,y+tall+17,v],1.46);
        }
      }
      if(i%6===0||tower)lamp(u,y+tall+1,v-d*.48,tower?cool:warm,1.24);
    }
  }
  if(sector===0){
    // The date-growing coast and the lower residential skyline across the bay.
    district(-21300,-8040,0,16300,158,'oasis');
    district(-18400,-1810,-1300,14400,176,'oasis');
    district(-19900,8540,2200,9300,92,'oasis');
    district(-11960,6500,1460,2010,55,'oasis');
    district(-12700,7840,2450,-1090,61,'grove');
    district(-19300,-14400,-670,8800,81,'grove');
    for(let j=0;j<42;j++)dunes(g,land,-20500-rng()*10400,-10300+21200*rng(),920+rng()*1160,560+rng()*940,1+rng()*4,j);
    // The small island fort is evoked with tapered sand-coloured turrets.
    const x=-11590,z=7160;
    if(land.contains(x,z,60,54)){
      const y=land.height(x,z);
      box(0xb4905f,x,y+4,z,31,13.5,24);
      for(const s of signs){
        turn(x+s*13,z-11,[[y-3,5.4,0xbd9c69],[y+13,4.51,limestone],[y+14,4.7,0x887152],[y+14,0]],8);
      }
    }
  }else if(sector===1){
    // Dammam, the dry plain, the low inland rise and the port silhouette.
    district(-17500,17140,11000,6400,119,'city');
    district(-12700,22000,12300,3600,139,'city');
    district(-6100,24400,5600,3900,78,'city');
    district(-22500,19650,11500,6400,71,'oasis');
    for(let j=0;j<59;j++){
      const x=-13500+13600*rng(),z=27600+rng()*7600;
      dunes(g,land,x,z,1320+rng()*1560,770+rng()*931,3+rng()*6,302+j);
    }
    for(let i=0;i<11;i++){
      const u=2285-67*i,v=14880+290*i;
      if(!land.contains(u,v,190,162))continue;
      const y=land.height(u,v);
      const paint=i%3?0x537789:0x846754;
      for(const s of signs){
        beam(paint,[u-21,y,v+s*22],[u+6,y+41,v+12*s],5.2);
        beam(paint,[u+34,y,v+s*22],[u+6,y+41,v+12*s],5.2);
        beam(paint,[u+6,y+38,v+12*s],[u+6,y+84,v+11*s],4.81);
        const end=i%3===0?[u-57,y+105,v+8*s]:[u-79,y+45,v+8*s];
        const pin=[u-22,y+44,v+8*s],rear=[u+55,y+44,v+8*s],head=[u+6,y+83,v+11*s];
        beam(paint,rear,pin,3.84,5.35);
        beam(paint,pin,end,3.7,4.71);
        beam(steel,head,end,1.47);
        beam(steel,head,pin,1.52);
        beam(steel,head,rear,1.53);
        beam(paint,[u-12,y+28,v+16*s],[u+26,y+28,v+16*s],2.36);
      }
      box(0x8fa4ab,u+29,y+50,v,22,12,18);
      box(0x9d9175,u+73,y+6,v,42,19,125);
      for(let j=0;j<4;j++){
        const a=u+56-j*31,b=v+96;
        if(land.contains(a,b,27,54))box([0x835849,0x60717c,0x848377,0x947559][(j+i)%4],a,y+4,b,27,12+j%2*5,54,0,false);
      }
      lamp(u+8,y+46,v,pale,1.52);
    }
  }else{
    district(-12900,-12500,3320,5500,113,'oasis');
    district(-18820,-18960,6130,6700,70,'grove');
    for(let j=0;j<63;j++)dunes(g,land,-15100-rng()*9200,-11500-rng()*11500,725+rng()*1720,670+rng()*2020,1.2+rng()*4.2,84+j);
  }
}
function landing(g,curve){
  const {box,beam,cylinder,tube,face,lamp,lod}=g;
  const [x,,z]=curve.at(curve.end,0,0);
  box(0x8d897b,x-56,1.23,z,200,3.31,144);
  box(0x6d7570,x-56,2.99,z,199,.23,142);
  for(const u of [-3,-1,1,3]){
    const t=z-u;
    tube(pipe,[[x,9,t],[x-5,9,t],[x-6.7,8.55,t],[x-8,7.3,t],[x-9.3,6.05,t],
      [x-11,5.6,t],[x-89,5.6,t],[x-100,5.6,t],[x-102,5.18,t],[x-103,4.1,t],[x-103,2.6,t]],.55,9);
  }
  for(let i=1;i<8;i++)box(steel,x-i*13,4.04,z,1.22,2.24,9.25);
  for(const s of signs){
    const v=z+s*37;
    box(0xc8bea6,x-85,9.22,v,57,14.49,31);
    box(0xdcd9c9,x-85,16.57,v,59,1.14,32.7);
    box(0x879398,x-85,17.79,v,28,2.23,8.3);
    for(let j=-4;j<=4;j++){
      const a=v+j*3.04;
      box(glass,x-56.25,12.68,a,.65,3.27,2.46,j%3===0?-.59:.041);
    }
    box(0x867f74,x-54,10.3,v,6,.47,32);
    cylinder(steel,x-21,v,2.86,18,.27,6);
    box(white,x-20.6,20.97,v,1.18,.64,3.26,1);
    lamp(x-19.94,20.8,v,pale,1.46,.59);
    for(let j=0;j<5;j++){
      const a=x-64-j*12;
      beam(steel,[a,3.18,z+s*13],[a,8.83,z+s*13],.47);
      beam(galv,[a,8.83,z+s*13],[a,8.83,z+s*23],.6);
    }
    lod(1,()=>{
      const d=x-56;
      face(0x637178,[d,3,v-5],[d,8.55,v-5],[d,8.55,v+5],[d,3,v+5]);
      for(let j=0;j<4;j++)box(white,x-49,3.15,v-14+j*6,14,.08,.19);
    });
  }
  rack(g,x-135,z,3.16,124,12,8.2,17);
  galleries(g,x-5,z+130,2.94,109,8);
  rack(g,x+9,z+130,2.92,109,11,8.4,19);
}
function serviceRoad(g,land){
  const {box,beam,lamp,cylinder}=g;
  // Paired transverse pipe galleries, separate paved lanes and lamp masts.
  const lines=[[-2547,-188,-2140,-188],[-2418,157,-1898,157],[-2398,478,-1760,478],[-2150,758,-1750,758],
    [-2977,-658,-2371,-658],[-3225,-1452,-2995,-1452]];
  for(const [x,z,end,v] of lines){
    if(!land.dry(x,z)||!land.dry(end,v))continue;
    box(0x726d62,(x+end)/2,1.42,z,end-x,2.92,15);
    for(let j=0;j<3;j++)beam(j===1?0x9d9b88:pipe,[x,8.2,z+j*1.58],[end,8.2,v+j*1.58],1.14,1.18,.093);
    for(let u=x+5;u<end;u+=22){
      box(steel,u,4.95,z+1.7,1,5.72,3.8);
      if((u-x-5)%66===0){
        cylinder(steel,u,z-4,2.66,11.1,.18,6);
        lamp(u,13.77,z-4,pale,.74);
      }
    }
  }
}
function buildPlaces(addPlace,land,curve){
  addPlace('Connection',21700,3100,1250,g=>crossing(g,curve,0,411));
  addPlace('Approach trestle',23000,3750,1200,g=>crossing(g,curve,411,curve.end));
  addPlace('Receiving gallery',20700,4400,2200,g=>{
    landing(g,curve);
    watersideOffice(g,land);
  });
  addPlace('Corniche',25200,7800,2000,g=>waterfrontPark(g,land));
  addPlace('Sand and seawall',26600,6800,2000,g=>coastRibbon(g,land));
  addPlace('Town',25500,6500,2000,g=>town(g,land,true));
  addPlace('Homes',26800,7000,2600,g=>town(g,land,false));
  addPlace('Pipe galleries',21900,5100,2600,g=>serviceRoad(g,land));
  const estates=[
    [-1910,866,4,2,91,4],[-1924,329,4,3,104,8],[-2535,-12,2,3,99,13],
    [-2333,-424,4,2,83,14],[-2558,-773,5,2,92,42],[-3300,-1580,3,2,94,32],
    [-1786,1451,2,1,84,3],[-1869,618,2,2,71,23],[-3640,-2140,2,2,63,61]
  ];
  addPlace('Storage south',23500,3800,1100,g=>{
    for(const p of estates)if(p[1]>0)tankFarm(g,land,...p);
  });
  addPlace('Storage north',23500,3800,1100,g=>{
    for(const p of estates)if(p[1]<=0)tankFarm(g,land,...p);
  });
  const plant=[
    [-1846,1200,254,334,3,61],[-2191,617,326,235,6,48],[-2325,313,267,272,5,70],
    [-2257,47,315,173,12,79],[-2702,-421,334,407,7,68],[-2959,-918,286,389,14,74],
    [-3027,-1280,243,269,21,66],[-3564,-1930,297,230,16,47]
  ];
  for(const [name,a,b] of [['Headland',0,2],['Still towers',2,5],['North works',5,8]]){
    addPlace(name,29000,3600,1650,g=>{
      for(const p of plant.slice(a,b))works(g,land,...p);
    });
  }
  for(const [i,name] of ['Tarout and Qatif','Dammam','Upper coast'].entries()){
    addPlace(name,38500,1800,1200,g=>horizon(g,land,i));
  }
}

export function rasTanura(T,scene){
  const origin=chart(routes.find(r=>r.id==='me')).position(0);
  const root=new T.Group();
  root.name='Ras Tanura / illustrative coastal scenery';
  const uniforms={rtNight:{value:0},rtTime:{value:0},rtFog:{value:0}};
  const material=finishMaterial(T,uniforms.rtNight),places=[];
  let light,reflection,built=false,closed=false;
  function build(){
    const lamps=[];
    const addPlace=(name,range,fine,close,draw)=>{
      const g=batch(T,lamps);
      draw(g);
      const geo=g.finish();
      if(!geo.index.count){geo.dispose();return;}
      const mesh=new T.Mesh(geo,material);
      mesh.name='Ras Tanura / '+name;
      mesh.matrixAutoUpdate=false;
      root.add(mesh);
      places.push({mesh,range,fine,close});
    };
    buildPlaces(addPlace,parcel(origin),trestleCourse(origin));
    // Reflect lamps on the water's edge. Exclude interior plant and city lights.
    const reflections=lamps.filter(p=>p.strength>0);
    light=lightField(T,lamps,uniforms);
    reflection=glints(T,reflections,uniforms);
    root.add(light,reflection);
    scene.add(root);built=true;
  }
  function draw(s,day,detail,time){
    if(closed)return;
    if(s.region!=='me'){root.visible=false;return;}
    const eye=offset(s,origin);
    if(eye.d>38500){root.visible=false;return;}
    if(!built)build();
    root.visible=true;
    root.position.set(eye.x,0,eye.z);
    root.scale.x=Math.cos(s.lat*rad)/Math.cos(origin.lat*rad);
    const f=clamp((.86-day)/.67);
    uniforms.rtNight.value=f*f*(3-2*f);
    uniforms.rtTime.value=time;
    uniforms.rtFog.value=scene.fog?.density??.0001;
    light.visible=f>.004;
    reflection.visible=light.visible&&eye.d<6400&&detail<3;
    const scale=[1,.9,.63,.38][detail]??1;
    for(const {mesh,range,fine,close} of places){
      const {boundingSphere:b,userData:{ranges}}=mesh.geometry;
      const r=Math.max(0,Math.hypot(b.center.x+eye.x,b.center.z+eye.z)-b.radius);
      mesh.visible=r<range;
      const i=detail>=3?0:r<close*scale&&detail<2?2:r<fine*scale?1:0;
      mesh.geometry.setDrawRange(0,ranges[i]);
    }
  }
  function dispose(){
    if(closed)return;
    closed=true;
    root.removeFromParent();
    for(const {mesh} of places)mesh.geometry.dispose();
    for(const obj of [light,reflection])if(obj){obj.geometry.dispose();obj.material.dispose();}
    material.dispose();root.clear();places.length=0;
  }
  return {draw,dispose};
}

export const portKit={batch,finishMaterial,lightField,glints};
