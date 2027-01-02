// Gulf fishing craft. Local metres, bow -Z, waterline Y=0.
// Original geometry. Photographic references and assumptions in OCEAN.md.
// No lights, ship status, motion, collision, wakes or position logic.
const TAU=Math.PI*2,sides=[-1,1],templates=new WeakMap();
const white=0xefece0,salt=0xded5bd,cream=0xe2c58e,metal=0x929e9f;
const oak=0x9d633e,wood=0x653925,walnut=0x442b22,plank=0xb07c50;
const rubber=0x22262b,ink=0x162a32,glass=0x315363;
const blue=0x1373ae,navy=0x184c73,rope=0xc39661,orange=0xe48035;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=p=>{const l=Math.hypot(...p)||1;return p.map(v=>v/l);};
const plus=(p,d,s)=>p.map((v,i)=>v+d[i]*s);

export function workshop(T){
  const coords=[],colors=[],indices=[],palette=new Map();
  function vertex(c,p,gain=1){
    let rgb=palette.get(c);
    if(!rgb){rgb=new T.Color(c).toArray().map(q=>q*255);palette.set(c,rgb);}
    const i=coords.length/3;
    coords.push(...p);
    for(const x of rgb)colors.push(Math.min(255,Math.round(x*gain)));
    return i;
  }
  function quad(a,b,c,d){
    indices.push(a,b,c);
    if(d!=null)indices.push(a,c,d);
  }
  function face(c,a,b,d,e,gain=1){
    const v=p=>vertex(c,p,gain);
    quad(v(a),v(b),v(d),e&&v(e));
  }
  function box(c,x,y,z,w,h,d){
    const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2,v=y-h/2,u=y+h/2;
    const A=[l,v,a],B=[r,v,a],C=[r,v,b],D=[l,v,b];
    const E=[l,u,a],F=[r,u,a],G=[r,u,b],H=[l,u,b];
    face(c,A,E,F,B);face(c,B,F,G,C,.92);
    face(c,C,G,H,D);face(c,D,H,E,A,.92);
    face(c,E,H,G,F);face(c,A,B,C,D,.69);
  }
  // Beam and cord share an orthonormal frame. Small lines are two crossed
  // ribbons, so they remain legible from both deck and water level.
  function strut(c,a,b,w,d=w,thin=false){
    const t=unit(sub(b,a)),v=unit(cross(t,Math.abs(t[1])>.97?[1,0,0]:[0,1,0]));
    const u=cross(v,t);
    if(thin){
      for(const n of [u,v])face(c,plus(a,n,-w*.5),plus(b,n,-w*.5),plus(b,n,w*.5),plus(a,n,w*.5));
      return;
    }
    const edge=(p,i,j)=>plus(plus(p,v,i*w*.5),u,j*d*.5);
    const section=p=>[edge(p,1,1),edge(p,-1,1),edge(p,-1,-1),edge(p,1,-1)];
    const l=section(a),r=section(b);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(c,l[i],r[i],r[j],l[j],i===2?.72:1);
    }
    face(c,...l);face(c,...r.reverse());
  }
  const line=(c,a,b,d)=>strut(c,a,b,d,d,true);

  // Horizontal elliptical rings with smooth sides. A zero-radius end is
  // represented by one vertex instead of a row of degenerate triangles.
  function rounds(c,x,z,profile,n=8){
    let prev;
    for(const [y,rx,rz=rx,shift=0,gain=1] of profile){
      const row=[];
      if(rx===0)row.push(vertex(c,[x,y,z+shift],gain));
      else for(let i=0;i<n;i++){
        const a=TAU*i/n;
        row.push(vertex(c,[x+rx*Math.cos(a),y,z+shift+rz*Math.sin(a)],gain));
      }
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        if(row.length===1)quad(prev[i],row[0],prev[j]);
        else if(prev.length===1)quad(prev[0],row[i],row[j]);
        else quad(prev[i],row[i],row[j],prev[j]);
      }
      prev=row;
    }
  }
  function oval(c,x,y,z,rx,ry,rz,n=7){
    rounds(c,x,z,[[y-ry,0],[y-.53*ry,rx*.85,rz*.85,0,.78],
      [y+.34*ry,rx*.94,rz*.94],[y+ry,0]],n);
  }
  // A turned band in a horizontal or vertical plane, for coils and tyres.
  function hoop(c,x,y,z,r,t,vertical=false,n=10){
    const pt=(a,k)=>{
      const v=k*TAU/5,d=r+t*Math.cos(v),b=t*Math.sin(v);
      return vertical?[x+b,y+d*Math.sin(a),z+d*Math.cos(a)]:[x+d*Math.cos(a),y+b,z+d*Math.sin(a)];
    };
    const start=coords.length/3;
    for(let i=0;i<n;i++)for(let k=0;k<5;k++)vertex(c,pt(TAU*i/n,k));
    for(let i=0;i<n;i++)for(let k=0;k<5;k++){
      const a=start+i*5,b=start+((i+1)%n)*5,j=(k+1)%5;
      quad(a+k,a+j,b+j,b+k);
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geometry.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
  return {vertex,quad,face,box,strut,line,rounds,oval,hoop,finish};
}

// Curved sheer, raked stems and transoms. Each station contains Z,
// half-breadth, gunwale elevation and rake towards the keel. Each course
// sets an elevation, beam factor, paint and rake factor. Shared normals
// run along the planks while hard edges are retained at the chines.
function shell(g,stations,courses,floorY,deck,inside,wide){
  const {vertex,quad,face}=g;
  const point=([z,b,h,r],[y,k,,a],s)=>[s*b*k,y>0?y*h:y,z+r*a];
  for(let j=1;j<courses.length;j++){
    const lower=courses[j-1],upper=courses[j],c=upper[2];
    for(const s of sides){
      let prev;
      for(const p of stations){
        const base=vertex(c,point(p,lower,s),.83),top=vertex(c,point(p,upper,s));
        if(prev)quad(prev[0],prev[1],top,base);
        prev=[base,top];
      }
    }
    for(const p of [stations[0],stations.at(-1)])
      face(c,point(p,lower,-1),point(p,upper,-1),point(p,upper,1),point(p,lower,1),.87);
  }
  // Fit the cockpit floor inside the raked ends. Its intersection with the
  // stem is farther inboard than the upper rim, especially on the skiff.
  const inner=(p,s,k=0)=>{
    const [z,b,h,r]=p,y=k?h-.048:floorY;
    const t=y/h,j=courses.findIndex(q=>q[0]>=t);
    const lo=courses[j-1],hi=courses[j],w=(t-lo[0])/(hi[0]-lo[0]);
    const rake=lo[3]+(hi[3]-lo[3])*w;
    const half=b*(lo[1]+(hi[1]-lo[1])*w);
    return [s*half*(wide?.915:.875),y,z+r*(rake+.016)];
  };
  const rail=courses.at(-1);
  for(let i=1;i<stations.length;i++){
    const p=stations[i-1],q=stations[i];
    face(deck,inner(p,-1),inner(q,-1),inner(q,1),inner(p,1),i%2===0?.98:.92);
    face(ink,point(p,courses[0],-1),point(p,courses[0],1),point(q,courses[0],1),point(q,courses[0],-1));
    for(const s of sides){
      face(inside,point(p,rail,s),point(q,rail,s),inner(q,s,1),inner(p,s,1));
      face(inside,inner(p,s,1),inner(q,s,1),inner(q,s),inner(p,s),.66);
    }
  }
  for(const p of [stations[0],stations.at(-1)]){
    face(inside,inner(p,-1),inner(p,1),inner(p,1,1),inner(p,-1,1),.68);
    face(inside,inner(p,-1,1),inner(p,1,1),point(p,rail,1),point(p,rail,-1));
  }
}

function net(g,x,y,z,w,d,h){
  const {rounds,oval,line}=g;
  rounds(0x317467,x,z,[[y,w*.48,d*.48,0,.62],[y+h*.51,w*.51,d*.45,0,.74],
    [y+h*.88,w*.38,d*.34,.03],[y+h,w*.14,d*.16],[y+h+.03,0]],9);
  // Loose scalloped bundles, bright cork floats and two visible head ropes.
  for(let i=0;i<3;i++){
    const a=x+(i-1)*w*.24;
    oval(i===1?0x468679:0x367567,a,y+h*.82,z+(i%2?.13:-.09)*d,w*.28,h*.34,d*.34,6);
    line(0x78a489,[a,y+.035,z-d*.4],[a,y+h*1.07,z+.01],.028);
  }
  let last;
  for(let i=0;i<10;i++){
    const a=TAU*i/9,v=[x+w*.512*Math.cos(a),y+h*(.748+.071*Math.cos(3*a)),z+d*.438*Math.sin(a)];
    if(last)line(rope,last,v,.04);
    if(i<9)oval(i%3===2?salt:orange,...v,.098,.102,.109,5);
    last=v;
  }
  for(let i=-2;i<=2;i++){
    let a;
    for(let j=-2;j<=2;j++){
      const v=[x+i*w*.169+j*.031,y+h*(1.14-.072*j*j-.024*i*i),z+j*d*.19];
      if(a)line(0x729588,a,v,.026);
      a=v;
    }
  }
}
function fishBox(g,x,y,z,w,d,h,c){
  const {box,face}=g;
  box(c,x,y+h/2,z,w,h,d);
  box(salt,x,y+h,z,w+.034,.047,d+.033);
  box(c,x,y+h+.027,z,w-.048,.021,d-.046);
  for(const s of sides){
    const p=x+s*(w*.5+.004),v=y+h*.72;
    face(ink,[p,v,z-d*.16],[p,v+.056,z-d*.16],[p,v+.056,z+d*.16],[p,v,z+d*.16]);
  }
}
function wheel(g,x,y,z){
  const {line,strut}=g;
  const point=i=>[x+.177*Math.cos(TAU*i/10),y+.165*Math.sin(TAU*i/10),z-.041*Math.sin(TAU*i/10)];
  for(let i=0;i<10;i++){
    line(rubber,point(i),point(i+1),.04);
    if(i%3===0)line(metal,[x,y,z],point(i),.029);
  }
  strut(ink,[x,y,z],[x,y-.044,z-.18],.07);
}
// Small, unmarked deck figures are part of the mesh, with no animation.
function crew(g,x,y,z,seated){
  const {strut,oval,rounds}=g;
  const waist=y+(seated?.57:.85),shirt=seated?0xbab191:0x99b3ae;
  for(const s of sides){
    const a=[x+s*.098,waist,z],b=[x+s*.129,y+(seated?.56:.42),z-(seated?.33:.06)];
    strut(ink,a,b,.15,.19);
    strut(ink,b,[x+s*.134,y+.055,b[2]-.052],.132,.146);
    strut(rubber,[x+s*.134,y+.066,b[2]],[x+s*.134,y+.066,b[2]-.216],.15,.11);
    const elbow=[x+s*.225,waist+.29,z-.12];
    strut(shirt,[x+s*.174,waist+.516,z-.031],elbow,.133,.13);
    strut(0x925f42,elbow,[x+s*.15,waist+.32,z-.402],.088);
  }
  rounds(shirt,x,z,[[waist-.06,.18,.156],[waist+.42,.235,.143,-.026],
    [waist+.56,.185,.122,-.05],[waist+.6,0,0,-.062]],7);
  oval(0x975f42,x,waist+.694,z-.079,.128,.164,.135);
  oval(salt,x,waist+.782,z-.066,.151,.096,.169);
  strut(salt,[x,waist+.764,z-.14],[x,waist+.75,z-.275],.201,.03);
}

// Folded metal traps carried above the after awning. Only the large ribs
// are modelled, avoiding a dense mesh pattern at distant viewing angles.
function trap(g,x,y,z,r){
  const {line}=g;
  const point=(a,t)=>[x+r*Math.cos(a)*Math.cos(t),y+r*.9*Math.sin(t),z+r*Math.sin(a)*Math.cos(t)];
  for(let i=0;i<10;i++){
    const a=TAU*i/10,b=TAU*(i+1)/10;
    for(const t of [0,.54,1.13])line(0xaab1ad,point(a,t),point(b,t),.037);
    for(let j=0;j<3;j++)line(0x7e8986,point(a,j*.5236),point(a,(j+1)*.5236),.033);
  }
}

function dhow(g){
  const {box,face,strut,line,hoop}=g;
  // The narrow forward stem and raked stern frame the hollow sheer.
  const stations=[
    [-9.13,.094,2.16,2.56],[-8.48,.481,1.985,2.11],[-7.43,1.052,1.704,1.52],
    [-6.14,1.68,1.501,1.01],[-4.62,2.126,1.328,.514],[-2.74,2.49,1.197,.14],
    [-.58,2.645,1.16,0],[1.45,2.65,1.174,0],[3.57,2.52,1.257,-.16],
    [5.61,2.235,1.406,-.48],[7.32,1.78,1.61,-.88],[8.67,1.211,1.785,-1.27],
    [9.5,.644,1.94,-1.73]
  ];
  shell(g,stations,[
    [-1.24,.119,ink,1],[-.84,.52,0x472e29,.842],[-.38,.711,0x644132,.693],
    [.049,.835,0x532d28,.55],[.131,.855,0x8e4930,.484],[.269,.89,0x784127,.42],
    [.418,.917,0x955533,.35],[.56,.941,0x854329,.278],[.702,.961,0x9c5930,.21],
    [.791,.968,0x713b23,.161],[.828,.974,cream,.13],[.949,.987,walnut,.036],
    [.97,1,salt,.015],[1,1,wood,0]
  ],.84,plank,oak,true);

  // Ivory stem cap, contrasting wooden nose and breast hooks.
  for(const s of sides){
    const x=s*.094;
    face(white,[x,2.16,-9.13],[x,2.77,-9.5],[x,2.69,-9.02],[x,2.082,-8.85]);
    face(wood,[x,.97,-7.89],[x,2.16,-9.13],[x,2.093,-8.8],[x,1.11,-7.83]);
    line(cream,[x,2.19,-9.16],[x,2.77,-9.46],.063);
    for(let i=2;i<=10;i++){
      const [z,b,h]=stations[i];
      strut(wood,[s*b*.79,.84,z],[s*b*.94,h+.162,z],.108);
      if(i<10){
        const [q,a,v]=stations[i+1];
        strut(plank,[s*b*.94,h+.13,z],[s*a*.94,v+.13,q],.092,.086);
      }
    }
  }
  face(white,[-.094,2.16,-9.13],[.094,2.16,-9.13],[.094,2.77,-9.5],[-.094,2.77,-9.5]);
  face(salt,[-.094,2.77,-9.5],[.094,2.77,-9.5],[.094,2.69,-9.02],[-.094,2.69,-9.02]);
  for(const i of [1,2,11,12]){
    const [a,x,h]=stations[i-1],[b,w,q]=stations[i];
    face(i<3?salt:plank,[-x,h,a],[x,h,a],[w,q,b],[-w,q,b]);
  }
  for(let j=-6;j<=6;j++){
    const x=.265*j,k=Math.abs(j);
    face(0x764830,[x,.845,-7.71+.38*k],[x+.021,.845,-7.71+.38*k],
      [x+.021,.845,8.31-.4*k],[x,.845,8.31-.4*k]);
  }
  box(oak,0,1.237,-6.62,1.83,.78,1.113);
  box(plank,0,1.632,-6.62,1.95,.098,1.165);
  hoop(rope,0,1.73,-6.6,.403,.055);
  hoop(0xe2c99b,0,1.73,-6.6,.277,.052);

  // Bare work mast, fishing boom and standing rigging. No lamp meshes.
  strut(oak,[0,.84,-3.2],[0,6.22,-3.2],.179);
  box(salt,0,6.285,-3.2,.14,.23,.14);
  strut(walnut,[-.94,5.48,-3.2],[.94,5.48,-3.2],.096);
  strut(plank,[0,2.528,-3.2],[0,3.558,-7.39],.118);
  line(rope,[0,6.021,-3.2],[0,3.558,-7.39],.033);
  line(rope,[0,3.56,-7.39],[0,2.61,-9.17],.031);
  for(const s of sides){
    line(0x836446,[0,5.83,-3.2],[s*2.324,1.25,-1.123],.034);
    line(rope,[0,5.74,-3.2],[s*1.954,3.51,1.73],.026);
    line(rope,[s*.92,5.48,-3.2],[s*1.843,1.43,-4.72],.021);
    for(const [z,x,y] of [[-4.62,2.197,.943],[5.61,2.299,.938]]){
      hoop(rubber,s*x,y,z,.324,.103,true,11);
      line(rope,[s*(x-.17),1.61,z-.178],[s*x,y+.238,z],.038);
    }
  }

  // Low wooden pilothouse with side windows and deep shade along its eaves.
  box(0xbe9665,0,1.964,3.96,3.05,2.25,3.88);
  box(walnut,0,2.426,3.96,3.097,.81,3.955);
  box(0x5c4230,0,3.115,3.96,3.41,.148,4.11);
  box(cream,0,3.217,3.96,3.422,.083,4.117);
  for(let i=-1;i<=1;i++){
    const x=i*.939;
    box(i===1?glass:ink,x,2.467,1.959,.821,.628,.072);
    box(0x3a5054,x,2.46,5.955,.815,.622,.071);
    box(oak,x-.442,2.46,1.958,.069,.786,.115);
  }
  box(wood,0,1.85,6.008,.87,1.995,.102);
  box(ink,0,2.34,6.075,.654,.645,.05);
  for(const s of sides){
    const x=s*1.568;
    for(let i=-1;i<=1;i++){
      box(i===-1?glass:ink,x,2.455,3.959+i*1.147,.048,.61,.981);
      box(plank,x,2.455,3.428+i*1.147,.063,.811,.078);
    }
    box(oak,x,1.89,3.959,.17,.152,3.945);
    for(const z of [.06,1.78,4.18,6.39,7.51]){
      const edge=z<5?2.247:z<7?1.841:1.49;
      strut(wood,[s*edge,.862,z],[s*2.013,3.476,z],.124);
    }
    strut(oak,[s*2.01,3.394,-.192],[s*2.01,3.394,7.792],.157,.184);
    strut(oak,[s*2.19,1.474,.05],[s*2.01,3.425,1.77],.083);
    line(rope,[s*1.451,1.83,7.82],[s*2.008,3.49,6.35],.041);
  }
  // Open battens forward; a sun-bleached, shallow-camber cloth roof aft.
  for(let i=0;i<11;i++){
    const z=-.12+i*.771;
    strut(plank,[-2.188,3.515,z],[2.188,3.515,z],.093,.092);
  }
  const edge=(f,z)=>[2.183*f,3.7-.139*f*f,z];
  for(let i=-4;i<4;i++){
    const a=i*.25,b=a+.25;
    face([0xd9bf89,0xdabf88,0xe0c797,0xe9d19f][(i+4)%4],edge(a,1.315),edge(b,1.315),edge(b,7.824),edge(a,7.824));
  }
  for(const s of sides){
    const x=2.183*s;
    face(0x997049,[x,3.561,1.315],[x,3.561,7.824],[x,3.366,7.824],[x,3.366,1.315]);
    trap(g,s*1.02,3.677,6.622,.956);
  }
  trap(g,0,3.699,4.93,1.01);
  line(rope,[-2.087,3.55,5.34],[0,4.62,4.93],.036);
  line(rope,[2.087,3.55,5.34],[0,4.62,4.93],.036);
  fishBox(g,1.398,.853,-.54,1.102,.822,.64,0x549097);
  fishBox(g,1.419,.853,-1.466,1.081,.829,.51,0xc6934b);
  net(g,-.982,.861,-1.32,2.18,2.78,.946);
  fishBox(g,-1.157,.861,-4.445,.902,.976,.628,salt);
  fishBox(g,1.055,.861,-4.779,.87,1.093,.581,0x638694);
  box(oak,.274,1.242,.859,.91,.783,.742);
  box(cream,.274,1.697,.859,.961,.112,.79);
  box(walnut,.274,1.893,.98,.623,.328,.282);
  wheel(g,.275,2.025,1.125);
  crew(g,.275,.86,1.503,false);
}
function skiff(g){
  const {face,box,strut,line,rounds,hoop}=g;
  const stations=[
    [-4.5,.051,1.117,1.282],[-4.154,.437,1.074,1.056],[-3.669,.794,.979,.739],
    [-3.046,1.059,.902,.43],[-2.312,1.22,.813,.189],[-1.366,1.283,.759,.069],
    [-.384,1.3,.735,0],[.81,1.296,.722,0],[2.13,1.276,.714,0],
    [3.104,1.244,.71,0],[3.697,1.194,.696,-.052]
  ];
  shell(g,stations,[
    [-.412,.082,ink,1],[-.19,.724,0x4b5457,.711],[-.03,.813,0x7b3730,.566],
    [.066,.843,0x983b2f,.521],[.138,.862,navy,.461],[.365,.914,blue,.321],
    [.422,.925,0x5eb5bd,.281],[.821,.978,white,.097],[.899,.984,navy,.058],
    [.946,1,ink,.026],[1,1,white,0]
  ],.242,salt,white,false);
  // Foredeck locker and low pulpit around the open cockpit.
  for(let j=1;j<4;j++){
    const [a,b,y]=stations[j-1],[v,w,h]=stations[j];
    face(salt,[-b,y-.04,a],[b,y-.04,a],[w,h-.04,v],[-w,h-.04,v]);
  }
  face(white,[-.789,.24,-3.044],[.789,.24,-3.044],[.942,.876,-3.044],[-.942,.876,-3.044]);
  hoop(rope,0,1.021,-3.603,.218,.038);
  for(const s of sides){
    let prev;
    for(let j=1;j<=6;j++){
      const [z,b,h]=stations[j],p=[s*b*.95,h+.331,z];
      if(j%2===1||j===6)strut(metal,[s*b*.95,h-.044,z],p,.036);
      if(prev)line(metal,prev,p,.043);
      prev=p;
    }
    for(const z of [-2.34,2.928]){
      const x=s*1.171;
      box(metal,x,z<0?.86:.76,z,.102,.072,.128);
      box(0x59696e,x,z<0?.912:.812,z,.067,.062,.299);
    }
  }
  strut(metal,[-.414,1.405,-4.154],[.414,1.405,-4.154],.036);
  net(g,-.114,.245,-1.969,1.651,1.819,.529);
  fishBox(g,-.584,.249,-.494,.647,.708,.425,0x467ea0);
  fishBox(g,.461,.249,-.621,.941,.599,.416,white);

  // Angled console with a dark windscreen, a narrow seat and a blue shade.
  box(white,0,.627,.178,1.074,.772,.722);
  box(white,0,1.094,.241,.986,.239,.516);
  box(navy,0,1.161,.519,.872,.137,.067);
  face(glass,[-.434,1.198,-.034],[.434,1.198,-.034],[.407,1.552,.112],[-.407,1.552,.112]);
  strut(metal,[-.416,1.553,.114],[.416,1.553,.114],.043);
  box(white,0,.481,1.194,1.371,.485,.508);
  box(blue,0,.762,1.19,1.402,.102,.547);
  box(navy,0,1.073,1.492,1.408,.249,.095);
  for(const s of sides){
    const x=s*.665;
    strut(metal,[x,.69,1.471],[x,1.155,1.492],.043);
    strut(metal,[s*.459,1.184,-.04],[s*.415,1.563,.118],.04);
    strut(metal,[s*.761,.247,-.089],[s*1.004,2.28,.007],.055);
    strut(metal,[s*.823,.247,1.881],[s*1.004,2.28,1.681],.055);
    strut(metal,[s*.963,1.836,1.725],[s*1.004,2.277,2.098],.045);
    strut(metal,[s*1.004,2.263,-.356],[s*1.004,2.263,2.178],.047);
    face(navy,[s*1.052,2.271,-.35],[s*1.052,2.271,2.167],[s*1.052,2.175,2.167],[s*1.052,2.175,-.35]);
  }
  const roof=(t,z)=>[t*1.052,2.37-.099*t*t,z];
  for(let j=-3;j<3;j++){
    const a=j/3,b=(j+1)/3;
    face(j%2?blue:0x247fac,roof(a,-.35),roof(b,-.35),roof(b,2.167),roof(a,2.167));
  }
  for(const z of [-.35,.874,2.167]){
    for(const s of sides)strut(metal,[0,2.344,z],[s*1.052,2.245,z],.04);
  }
  wheel(g,.128,1.14,.675);
  crew(g,.128,.246,1.091,true);
  fishBox(g,-.622,.245,2.438,.707,.775,.456,white);
  fishBox(g,.544,.245,2.764,.771,.832,.483,0xd5a74f);
  hoop(rope,-.627,.766,2.445,.216,.049);
  box(white,0,.512,3.403,2.151,.546,.518);
  box(0x377ca0,0,.817,3.409,2.162,.091,.555);

  // One outboard, with a rounded cowling, leg, cavitation plate and skeg.
  box(metal,0,.444,3.741,.482,.492,.306);
  box(rubber,0,.387,3.921,.424,.552,.381);
  rounds(0x2b333d,0,4.103,[[.437,.196,.229],[.598,.33,.356],
    [.966,.341,.397],[1.123,.291,.351],[1.178,.231,.271],[1.178,0]],12);
  rounds(0xb65742,0,4.103,[[.723,.341,.382],[.79,.345,.388]],12);
  rounds(0x39434c,0,4.103,[[.942,.345,.397],[.969,.344,.397]],12);
  for(const s of sides){
    for(let j=0;j<3;j++){
      const y=.838+.036*j;
      line(ink,[s*.346,y,4.028],[s*.334,y,4.234],.023);
    }
    line(rubber,[s*.49,.686,3.524],[s*.294,.482,3.867],.054);
  }
  rounds(0x414a52,0,4.042,[[-.453,.072,.189],[-.183,.126,.212],
    [.31,.169,.235],[.601,.252,.28]],8);
  box(rubber,0,-.184,4.063,.428,.077,.523);
  box(0x333b42,0,-.426,4.056,.184,.17,.451);
  face(0x39424b,[0,-.438,3.961],[0,-.438,4.228],[0,-.72,4.25],[0,-.691,4.147]);
  for(let j=0;j<3;j++){
    const point=(t,r,d)=>[Math.cos(t)*r,-.439+Math.sin(t)*r,4.317+d];
    const a=TAU*j/3;
    face(metal,point(a,.043,0),point(a,.19,.036),point(a+.47,.165,-.001),point(a+.32,.038,-.04));
  }
}

function geometry(T,kind){
  let cache=templates.get(T);
  if(!cache){cache=new Map();templates.set(T,cache);}
  if(!cache.has(kind)){
    const g=workshop(T);
    if(kind==='dhow')dhow(g);else skiff(g);
    const mesh=g.finish();
    // As in makeBoat, instances may share geometry but keep their own
    // transform. Drop the cached template when the caller frees it.
    mesh.addEventListener('dispose',()=>{if(cache.get(kind)===mesh)cache.delete(kind);});
    cache.set(kind,mesh);
  }
  return cache.get(kind);
}

export function skiffBoat(T,spec){
  const kind=spec.model==='dhow'?'dhow':'skiff';
  const [length,beam]=kind==='dhow'?[19,5.3]:[9,2.6];
  const L=spec.length>0?spec.length:length,B=spec.beam>0?spec.beam:beam;
  const material=new T.MeshLambertMaterial({vertexColors:true});
  // Thin canvas, wire traps and lines must be visible from either side.
  material.side=T.DoubleSide;
  const group=new T.Group(),mesh=new T.Mesh(geometry(T,kind),material);
  group.name='Gulf / '+kind;
  group.userData.length=L;
  group.userData.beam=B;
  group.userData.fleetKey=kind;
  mesh.scale.set(B/beam,Math.sqrt(L*B/(length*beam)),L/length);
  group.add(mesh);
  return group;
}
