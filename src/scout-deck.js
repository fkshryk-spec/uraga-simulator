// Visual staging only. Imagined, unarmed parked aircraft, no launch controls.
// Local metres above the flight deck, -Z forward. The detachable crane is a
// floatplane demonstration prop, not a historical carrier fitting.
const steel=0x889297,dark=0x3b494a,black=0x1e2626,ivory=0xdacfb2,
  amber=0xe6a237,green=0x395449,glass=0x3a596b,sides=[-1,1];

// Bake each group into a single vertex-coloured mesh.
function assembly(T,group,name,material,draw){
  const points=[],colors=[],tint=new T.Color();
  function tri(c,a,b,d){
    points.push(...a,...b,...d);
    const {r,g,b:blue}=tint.setHex(c);
    colors.push(r,g,blue,r,g,blue,r,g,blue);
  }
  function loft(c,rings){
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<a.length;i++){
        const k=(i+1)%a.length;
        tri(c,a[i],a[k],b[k]);tri(c,b[k],b[i],a[i]);
      }
    }
    for(const row of [rings[0],rings.at(-1)])
      for(let i=2;i<row.length;i++)tri(c,row[0],row[i-1],row[i]);
  }
  function box(c,x,y,z,w,h,d){
    loft(c,sides.map(t=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(
      ([u,v])=>[x+u*w/2,y+t*h/2,z+v*d/2])));
  }
  function rod(c,a,b,r,n=6,t=r){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u=axis.clone().cross(Math.abs(axis.z)<.8?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
    const v=axis.clone().cross(u);
    const loop=(p,w)=>Array.from({length:n},(_,i)=>{
      const angle=i*Math.PI*2/n;
      return new T.Vector3(...p).addScaledVector(u,w*Math.cos(angle)).addScaledVector(v,w*Math.sin(angle)).toArray();
    });
    loft(c,[loop(a,r),loop(b,t)]);
  }
  draw({loft,box,rod});
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geom.computeVertexNormals();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,material);
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  return mesh;
}

function parked({loft,rod,box},x,z,usable,type){
  const [len,canopy,height,paint]=[
    [9.1,1.6,3.7,0xb3bdae],[10.3,2.9,4.16,0x415c54],
    [11.5,3.5,4.7,0x475444],[11,4.1,4,green]
  ][type];
  const nose=z-len*.5,tail=z+len*.5;
  const round=(state,paint)=>loft(paint,state.map(([d,h,w,r])=>Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5;
    return [x+w*Math.cos(a),h+r*Math.sin(a),d];
  })));
  round([[nose+.45,1.8,.52,.54],[nose+.7,1.8,.68,.68],[nose+1.61,1.8,.67,.68]],dark);
  round([[nose+1.6,1.8,.67,.68],[nose+3,1.77,.584,.7],[z+.67,1.61,.48,.61],
    [tail-1,1.12,.204,.29],[tail,1,.074,.13]],paint);
  round([[nose+2.3,2.22,.22,.14],[nose+2.81,2.36,.4,.52],[nose+2.15+canopy,2.27,.343,.44],
    [nose+2.76+canopy,2.01,.182,.18]],glass);
  for(let i=0;i<=type+1;i++){
    const d=nose+2.84+i*(canopy-.72)/(type+1),h=2.84-.145*i/(type+1);
    for(const s of sides)rod(paint,[x+.387*s,h-.45,d],[x+.12*s,h,d],.033,4);
    box(paint,x,h,d,.252,.05,.05);
  }
  rod(steel,[x,1.8,nose],[x,1.8,nose+.55],.055,9,.269);
  for(let i=0;i<3;i++){
    const a=(type*.342+i*2*Math.PI/3),p=r=>[x+Math.sin(a)*r,1.8+Math.cos(a)*r,nose+.34];
    rod(black,p(.13),p(1.264),.079,5,.057);rod(amber,p(1.263),p(1.377),.057,5,.035);
  }
  for(const s of sides){
    // Compact inboard wing and raised outer panel; fit even a 23 m deck.
    const hinge=Math.min(2.13,usable-.25);
    const foil=(w,h,d,chord)=>[[0,0],[.16,.07],[1,0],[.17,-.043]]
      .map(([q,v])=>[x+s*w,h+v*chord,d+q*chord]);
    const start=nose+2.145;
    loft(paint,[foil(.2,1.36,start,2.96),foil(hinge,1.443,start+.29,2.1)]);
    loft(paint,[foil(hinge,1.443,start+.29,2.1),foil(hinge+.22,height,start+.87,1.02),
      foil(hinge+.22,height+.15,start+1.14,.53)]);
    rod(amber,[x+s*hinge,1.443,start+.29],[x+s*(hinge+.22),height,start+.87],.041,4);
    loft(paint,[foil(.08,1.194,tail-1.68,1.38),foil(Math.min(usable,2),1.276,tail-.955,.47)]);
    const u=x+s*.982,d=nose+2.766;
    rod(steel,[u,.322,d],[u,1.4,d+.163],.08);
    rod(black,[u-.112,.322,d],[u+.112,.322,d],.322,8);
    for(const q of sides)box(amber,u,.099,d+.33*q,.36,.18,.125);
  }
  loft(paint,sides.map(s=>[[tail-1.92,1.17],[tail-.75,2.51],[tail-.38,2.56],[tail,1]]
    .map(([d,h])=>[x+s*.061,h,d])));
  rod(steel,[x,.161,tail-.65],[x,.965,tail-.73],.051);
  rod(black,[x-.067,.161,tail-.65],[x+.067,.161,tail-.65],.161,8);
}

function support({rod,box},x){
  function person(u,z,shirt,signal=false){
    rod(shirt,[u,.744,z],[u,1.369,z-.05],.181,7,.212);
    rod(0xad7961,[u,1.32,z-.05],[u,1.626,z-.076],.128,7);
    rod(ivory,[u,1.54,z-.08],[u,1.694,z-.064],.166,8,.108);
    for(const s of sides){
      const a=u+s*.115;
      rod(dark,[a,.132,z+s*.104],[a,.81,z],.086);
      box(black,a,.07,z+s*.104-.061,.173,.14,.295);
      const h=signal?1.54:1.02;
      rod(shirt,[u+s*.161,1.28,z-.032],[u+s*.301,h,z-.077],.075);
      rod(shirt,[u+s*.301,h,z-.077],[u+s*.418,h+.169,z-.31],.064);
    }
  }
  for(const [u,z,c,signal] of [[1.27,-1.63,ivory,true],[-1.3,.25,0x5a7280],[1.2,3.7,ivory],
    [-1.23,5.73,0x85543a],[1.15,8.51,0x5a7280],[.31,11.62,ivory]])person(x+u,z,c,signal);

  // Tow tractor and covered cart.
  for(const z of [0,3.63]){
    box(dark,x,.479,z,1.69,.305,2.71);
    for(const s of sides)for(const t of sides){
      const d=z+.947*t;
      rod(black,[x+s*.59,.344,d],[x+s*.915,.344,d],.344,8);
      rod(steel,[x+s*.915,.344,d],[x+s*.939,.344,d],.164,8);
    }
  }
  box(green,x,.887,-.65,1.33,.65,1.531);
  box(black,x,.871,-1.429,1.09,.391,.04);
  for(let i=-3;i<=3;i++)box(steel,x+i*.13,.87,-1.455,.035,.38,.035);
  box(black,x,.944,.83,.722,.689,.32);
  rod(steel,[x,.71,.45],[x,1.25,.21],.048);
  rod(black,[x,1.22,.209],[x,1.282,.19],.219,8);
  rod(dark,[x,.42,1.33],[x,.42,2.33],.071);
  box(0x8b8060,x,.963,3.63,1.54,.695,2.4);
  for(const d of [2.88,4.38])box(steel,x,.987,d,1.579,.697,.096);
  // Hose reel and a loose coil, contained in the parking strip.
  box(dark,x,.211,7.28,1.04,.42,.93);
  rod(black,[x-.39,.752,7.28],[x+.39,.752,7.28],.408,10);
  for(const s of sides)rod(0x914435,[x+s*.39,.752,7.28],[x+s*.44,.752,7.28],.521,12);
  let p=[x,.495,7.61];
  for(let i=0;i<=34;i++){
    const a=i*.3927,r=.996-.015*i,q=[x+r*Math.sin(a),.066,9.38-r*Math.cos(a)];
    rod(black,p,q,.058,5);p=q;
  }
}

function derrick({rod,box},x,z){
  rod(steel,[x,0,z],[x,4.7,z],.658,10,.311);
  box(dark,x,3.42,z,1.69,1.07,1.39);
  for(const s of sides){
    const d=z+.435*s;
    rod(steel,[x,4.1,d],[x-10,10,z],.14);
    rod(steel,[x,4.1,d],[x+.113,8.39,z],.108);
  }
  for(let i=1;i<=8;i++){
    const u=i/10;
    rod(dark,[x-10*u,4.1+u*5.9,z-.435*(1-u)],[x-10*u,4.1+u*5.9,z+.435*(1-u)],.057);
  }
  rod(black,[x+.113,8.39,z],[x-10,10,z],.036);
  rod(black,[x-10,10,z],[x-10,5.71,z],.038);
  box(amber,x-10,5.667,z,.25,.334,.207);
}

export function scoutDeck(T,length,width){
  const group=new T.Group(),mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide});
  const part=(name,draw)=>assembly(T,group,name,mat,draw);
  const x=-(width/2+7.73)/2;
  // Raise the seven existing painted strips in period-carriers.py into cables.
  part('arresting-wires',({rod})=>{
    for(let i=0;i<7;i++){
      const z=length*.136+i*3.39;
      rod(black,[-width*.37,.161,z],[width*.37,.161,z],.05,6);
    }
  });
  const parkedGroup=part('parked',api=>{
    for(let i=0;i<4;i++)parked(api,x,length*(-.285+.073*i),width/2+x-.09,i);
  });
  const crew=part('ground-support',api=>support(api,x));
  const barrier=part('barrier',({rod,box})=>{
    // Folded barrier posts and bundled netting stowed out of the landing lane.
    for(const s of sides){
      const u=-x*s,d=length*.108;
      box(dark,u,.148,d,.844,.296,.475);
      rod(steel,[u,.341,d],[u,.395,d+3.236],.096,8);
      for(const offset of [-.18,.18])rod(ivory,[u+offset,.265,d],[u+offset,.212,d+3.21],.098);
      for(let j=1;j<6;j++)box(amber,u,.312,d+j*.549,.516,.263,.09);
    }
  });
  const crane=part('display-crane',api=>derrick(api,1.2-width/2,length*.28));
  crane.visible=false;
  Object.defineProperties(group.userData,{
    crane:{value:crane},
    stow:{value:(hidden=true)=>{
      parkedGroup.visible=crew.visible=barrier.visible=!hidden;
      crane.visible=false;
    }}
  });
  return group;
}
