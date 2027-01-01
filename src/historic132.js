import * as T from 'three';
import {hullEnamel,finishHull} from './paint.js';

// One baked mesh, reusable for the memorial and the sailing interpretation.
// Metres, origin amidships at water level, bow along -Z.
const cache=new Map();
const paint=hullEnamel(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}));
const sides=[-1,1],tau=Math.PI*2;
const steel=0x707980,light=0x969ea2,mid=0x626d75,gun=0x515d65,edge=0x3e494e,
  dark=0x222930,black=0x11171c,chain=0x35373a,glass=0x182d37,
  teak=0xb48c61,oak=0x865b39,bright=0xdac59b,brass=0xb58639,gold=0xf2bf4b,
  ivory=0xe6e3d6,red=0xb7242a;

// All faces are vertex-coloured so no maps or network requests are needed.
function builder(){
  const points=[],rgb=[],col=new T.Color();
  function tri(c,a,b,d){
    points.push(...a,...b,...d);
    col.setHex(c);
    for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b);
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e);}
  function band(c,a,b){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(c,a[i],a[j],b[j],b[i]);
    }
  }
  function cap(c,a){
    for(let i=2;i<a.length;i++)tri(c,a[0],a[i-1],a[i]);
  }
  function box(c,x,y,z,w,h,l){
    const rim=dy=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+w*u/2,y+dy,z+l*v/2]);
    const a=rim(-h/2),b=rim(h/2);
    band(c,a,b);cap(c,a);cap(c,b);
  }
  function rod(c,a,b,r=.05,n=5,r2=r,ends=false){
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=new T.Vector3(Math.abs(axis.y)<.8?0:1,Math.abs(axis.y)<.8?1:0,0);
    const v=new T.Vector3().crossVectors(axis,u).normalize();
    u.crossVectors(v,axis);
    const p=[],q=[];
    for(let i=0;i<n;i++){
      const t=tau*i/n,f=Math.cos(t),g=Math.sin(t);
      const x=u.x*f+v.x*g,y=u.y*f+v.y*g,z=u.z*f+v.z*g;
      p.push([a[0]+x*r,a[1]+y*r,a[2]+z*r]);
      q.push([b[0]+x*r2,b[1]+y*r2,b[2]+z*r2]);
    }
    band(c,p,q);
    if(ends){cap(c,p);cap(c,q);}
  }
  function post(c,x,y,z,h,r,n=12,r2=r){rod(c,[x,y,z],[x,y+h,z],r,n,r2,true);}
  function wire(c,a,b,r=.035){rod(c,a,b,r,4);}
  function path(c,pts,r=.035){for(let i=1;i<pts.length;i++)wire(c,pts[i-1],pts[i],r);}
  function rail(a,b,h=1,spacing=1.85,c=steel){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/spacing);
    const up=(p,y)=>[p[0],p[1]+y,p[2]];
    for(let i=0;i<n;i++){
      const p=a.map((x,j)=>x+(b[j]-x)*i/n);
      wire(c,p,up(p,h),.042);
    }
    for(const k of [.47,1])wire(c,up(a,h*k),up(b,h*k),k===1?.036:.024);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  return {tri,quad,band,cap,box,rod,post,wire,path,rail,geometry};
}

// Half breadth and rise of the upper deck. Leave a fine stem, long parallel
// mid-body and a round transom with a projecting admiral's walk.
const stations=[
  [-65.35,.11,7.44],[-63.1,1.33,7.32],[-59,3.36,7.13],[-53.5,5.68,6.89],
  [-47,7.79,6.68],[-40,9.46,6.46],[-33,10.61,6.29],[-26,11.25,6.25],
  [-18,11.6,6.25],[18,11.6,6.25],[30,11.25,6.25],[39,10.66,6.23],
  [47,9.44,6.22],[54,8.05,6.20],[59.5,6.56,6.2],[62.8,5.17,6.21],
  [64.4,3.44,6.23],[65.35,1.68,6.25],[65.85,.14,6.25]
];
function section(z){
  const i=Math.max(1,stations.findIndex(p=>p[0]>=z));
  const [u,a,b]=stations[i-1],[v,c,d]=stations[i],f=(z-u)/(v-u);
  return [a+(c-a)*f,b+(d-b)*f];
}

function hull(g,display){
  const {quad,wire,box,rod,post,rail}=g;
  // The submerged ram projects past the stem. Dark boot-topping above red.
  const strips=[[-8.28,.45,0x60302a],[-6.6,.82,0x72352b],[-4,.95,0x773b32],
    [-.45,.988,0x813e35],[.52,.999,dark],[.69,1,edge],[1,1,mid],
    [1.12,1,gun],[4.25,.994,steel],[4.31,.994,gun],[5.89,.981,steel],
    [6.06,.98,light],[6.23,.977,gun],[6.25,.968,steel]];
  function pos([z,w,h],[y,f],s){
    const bow=Math.max(0,(-z-58)/7.35),aft=Math.max(0,(z-55)/10.85);
    const rake=bow*(Math.max(0,-y-2.4)*1.14-.5*Math.max(0,1-Math.abs(y+2.4)/2.4))+
      .34*bow*Math.max(0,1-Math.abs(y-2.8)/3.5);
    return [s*w*f,y<0?y:h*y/6.25,z+rake-aft*Math.max(0,3.3-y)*1.04];
  }
  for(let j=1;j<stations.length;j++){
    const a=stations[j-1],b=stations[j];
    for(const s of sides){
      for(let i=1;i<strips.length;i++){
        const p=strips[i-1],q=strips[i];
        quad(q[2],pos(a,p,s),pos(b,p,s),pos(b,q,s),pos(a,q,s));
      }
      const top=strips.at(-1);
      const from=pos(a,top,s),to=pos(b,top,s);
      if(!display||s===1||a[0]>=39.3||b[0]<=36.7)rail(from,to,1.03,1.9,light);
      else if(a[0]<36.7)rail(from,[-10.45,6.25,36.7],1.03,1.9,light);
      else rail([-10.28,6.25,39.3],to,1.03,1.9,light);
      // Taper the margins of individual teak strakes to follow the outline.
      const widthA=Math.abs(from[0]),widthB=Math.abs(to[0]);
      quad(oak,from,to,[0,to[1],to[2]],[0,from[1],from[2]]);
      for(let x=0,i=0;x<Math.max(widthA,widthB);x+=.33,i++){
        const plank=(p,w,d)=>[s*Math.min(w,x+d),p[1]+.013,p[2]];
        quad([teak,0xbe9b70,0xb79167,0xc39e73,0xb99569][(i*3+j)%5],
          plank(from,widthA,0),plank(from,widthA,.315),plank(to,widthB,.315),plank(to,widthB,0));
      }
    }
    quad(0x552c29,pos(a,strips[0],-1),pos(a,strips[0],1),pos(b,strips[0],1),pos(b,strips[0],-1));
  }
  for(const a of [stations[0],stations.at(-1)])for(let i=1;i<strips.length;i++){
    const p=strips[i-1],q=strips[i];
    quad(q[2],pos(a,p,-1),pos(a,p,1),pos(a,q,1),pos(a,q,-1));
  }
  for(const s of sides){
    // Brass rims, dark glass and little eyebrows above the upper portholes.
    for(const y of [2.39,4.98])for(let i=0;i<61;i++){
      const z=-58.5+1.985*i+(y<3?.4:0);
      if(y>3&&Math.abs(z)<33)continue;
      const x=section(z)[0]*(y<3?.999:.992);
      const at=d=>[s*(x+d),y,z];
      rod(mid,at(-.13),at(.075),.285,10,.255,true);
      rod(dark,at(.071),at(.093),.193,10,.193,true);
      if(y>3)box(light,s*(x+.084),y+.25,z,.115,.055,.42);
    }
    // Two hawse pipes, anchors with shanks and flukes, and chain leads.
    for(const z of [-57.8,-54.1]){
      const x=section(z)[0];
      rod(edge,[s*(x-.45),5.47,z],[s*(x+.21),5.47,z],.68,12,.61,true);
      rod(black,[s*(x+.21),5.47,z],[s*(x+.26),5.47,z],.4,12,.4,true);
      if(z< -56){
        const p=[s*(x+.55),3.03,z+.66];
        rod(dark,[s*(x+.29),5.5,z],p,.195,7);
        for(const d of sides){
          const a=[p[0]+s*d*.54,3.34,p[2]+d*1.05];
          rod(chain,p,a,.17,7);
          rod(dark,a,[a[0],4.01,a[2]+d*.33],.32,5,.065,true);
        }
      }
      const start=[s*x*.71,section(z)[1]+.18,z];
      wire(chain,start,[s*2.4,7.03,-51],.14);
    }
    for(const z of [-51.1,51,57.4]){
      const x=s*Math.min(4.8,section(z)[0]-.98),y=section(z)[1];
      post(gun,x,y,z,.86,.44);post(edge,x,y+.72,z,.15,.58);
      post(steel,x,y+.87,z,.18,.33);
    }
    for(const z of [-42,42,54,-53.4]){
      const x=s*(section(z)[0]-.97),h=section(z)[1];
      post(mid,x,h,z,.78,.21,9);
      post(light,x,h+.7,z,.1,.33,9);
      post(gun,x,h+.8,z,.16,.346,9,.24);
    }
    for(const z of [-37,35,48,-48]){
      const x=s*(section(z)[0]*.94-1.12),y=section(z)[1];
      box(mid,x,y+.09,z,.85,.22,2.12);
      for(const d of sides)post(edge,x,y+.11,z+.53*d,.59,.235,8,.28);
    }
  }
}

function batteries(g){
  const {post,box,rod,wire}=g;
  for(const d of sides){
    const z=36*d;
    // Ring of armour and riveted seam below a squat, rounded gunhouse.
    post(edge,0,6.22,z,.36,6.38,32);post(steel,0,6.55,z,1.46,6.28,32,6.21);
    post(gun,0,7.97,z,.16,6.24,32);post(dark,0,8.12,z,.15,5.77,32);
    post(mid,0,8.25,z-.58*d,2.26,5.38,28,5.2);
    post(steel,0,10.51,z-.58*d,.43,5.24,28,4.64);
    post(light,0,10.94,z-.58*d,.1,4.67,28,4.56);
    for(let j=0;j<28;j++){
      const x=Math.sin(tau*j/28)*6.25,u=Math.cos(tau*j/28)*6.25;
      wire(gun,[x,6.64,z+u],[x*.995,7.94,z+u*.995],.037);
    }
    for(const s of sides){
      const x=s*1.91;
      const at=u=>[x,9.45+u*.053,z+u*d];
      const gunTube=(color,a,b,r,r1)=>rod(color,at(a),at(b),r,16,r1,true);
      gunTube(dark,3.15,4.45,.88,.88);
      gunTube(gun,4.12,4.91,.76,.74);
      gunTube(mid,4.9,8.23,.63,.55);
      gunTube(edge,8.23,8.44,.56,.54);
      gunTube(mid,8.44,13.62,.46,.36);
      gunTube(gun,13.53,13.81,.395,.394);
      gunTube(black,13.81,13.828,.255,.254);
      post(gun,x,11,z-1.95*d,.53,.64,12,.54);
      post(dark,x,11.4,z-1.95*d,.12,.565,12);
      post(steel,x,11.52,z-1.95*d,.14,.595,12,.48);
      box(gun,s*3.48,11.1,z,.62,.18,.89);
      for(let j=0;j<5;j++)box(edge,s*3.48,11.2,z+(j-2)*.14,.49,.04,.05);
      for(let j=0;j<3;j++)wire(light,[s*2.64,11.12,z+j*.45*d],[s*2.98,11.12,z+j*.45*d],.036);
    }
  }
  // Five casemates below and two above the upper deck on each side.
  for(const s of sides){
    for(const z of [-23.2,-11.6,0,11.6,23.2]){
      const x=s*section(z)[0];
      box(mid,x,4.61,z,.29,2.24,3.2);
      box(edge,x+s*.155,4.69,z,.12,1.83,2.72);
      box(dark,x+s*.24,4.69,z,.16,1.24,1.95);
      box(steel,x+s*.22,5.63,z,.46,.15,3.09);
      const a=z/23.2;
      rod(gun,[x,4.7,z],[x+1.05*s,4.81,z+.5*a],.42,9,.34,true);
      rod(mid,[x,4.72,z],[x+s*(4.15-1.5*a*a),4.98,z+3.4*a],.254,9,.16,true);
    }
    for(const d of sides){
      const x=s*9.06,z=22.15*d;
      post(mid,x,6.26,z,2.46,1.84,16,1.69);
      post(light,x,8.69,z,.16,1.79,16);
      rod(dark,[x,7.51,z],[x+s*1.49,7.51,z+d*1.22],.62,10,.51,true);
      rod(gun,[x+s*1.36,7.51,z+d*1.15],[x+s*4.41,7.76,z+d*4.74],.29,10,.172,true);
    }
    for(const z of [-9,-3,3,9]){
      const x=9.42*s;
      post(gun,x,6.26,z,.84,.35,8,.22);box(mid,x,7.21,z,.67,.67,.93);
      rod(gun,[x,7.33,z],[12.88*s,7.56,z],.147,8,.087,true);
    }
  }
}

function ladder(g,x,y,z,to,run,w=.76){
  for(const s of sides){
    const a=[x+s*w*.5,y,z],b=[x+s*w*.5,to,z+run];
    g.wire(mid,a,b,.088);
    g.wire(light,[a[0],y+.78,z],[a[0],to+.78,z+run],.044);
    for(const p of [a,b])g.wire(mid,p,[p[0],p[1]+.78,p[2]],.054);
  }
  const n=Math.ceil((to-y)/.29);
  for(let i=0;i<n;i++)g.box(steel,x,y+(to-y)*i/n,z+run*i/n,w,.085,Math.abs(run)/n+.06);
}

function bridges(g){
  const {post,box,rod,wire,rail}=g;
  for(const d of sides){
    const z=d*24.8;
    // Rounded conning position below the open bridge.
    post(gun,0,6.28,z,4.52,2.75,20);post(dark,0,10.8,z,.35,2.68,20);
    post(mid,0,11.15,z,.39,2.87,20);
    for(const s of sides){
      for(const zz of [19.6,23.8]){
        post(mid,7.3*s,6.26,zz*d,5.64,.205,8);
        wire(gun,[7.3*s,8.33,zz*d],[9.8*s,11.83,zz*d],.127);
        wire(gun,[7.3*s,8.33,zz*d],[5.09*s,11.83,zz*d],.127);
      }
      ladder(g,6.45*s,8.85,16*d,11.87,4.15*d);
    }
    box(mid,0,11.74,22.4*d,21.55,.35,6.12);
    box(teak,0,11.94,22.4*d,21.61,.105,6.14);
    for(const s of sides){
      rail([s*10.73,12,19.36*d],[s*10.73,12,25.43*d]);
      rail([s*10.73,12,25.43*d],[s*4.63,12,25.43*d]);
      rail([s*10.73,12,19.36*d],[s*7.12,12,19.36*d]);
      // Broad-wing searchlights with reflectors and glazed faces.
      post(mid,9.49*s,12,22.86*d,1.21,.26,9);
      const p=[s*9.49,13.1,22.86*d],q=[s*9.73,13.16,23.59*d];
      rod(gun,p,q,.57,12,.54,true);
      rod(bright,q,[9.75*s,13.16,23.68*d],.47,12,.45,true);
    }
    if(d>0){
      box(gun,0,12.59,23.08,8,.97,4.43);
      box(teak,0,13.16,23.08,8.13,.21,4.55);
      rail([-4,13.29,25.28],[4,13.29,25.28]);
      continue;
    }
    box(steel,0,12.05,-27,9.3,.32,9.41);
    box(mid,0,12.83,-27,8.91,1.39,8.75);
    box(glass,0,14.12,-27,8.84,1.23,8.74);
    for(let i=-5;i<=5;i++){
      box(light,i*.88,14.1,-31.395,.095,1.25,.13);
      for(const s of sides)box(steel,s*4.45,14.1,-27+i*.87,.12,1.25,.085);
    }
    box(steel,0,15.03,-27,9.72,.62,10.9);
    box(teak,0,15.365,-27,9.67,.1,10.82);
    box(mid,0,15.94,-32.42,9.81,1.09,.14);
    box(oak,0,16.52,-32.42,9.85,.094,.21);
    for(const s of sides){
      box(steel,s*4.81,15.92,-28.78,.14,1.08,7.3);
      box(oak,s*4.81,16.52,-28.78,.18,.085,7.34);
      ladder(g,5.54*s,12,-22.06,15.39,-3.49);
      // Paired compass repeaters and binoculars, keeping the central view clear.
      const x=s*3.26;
      post(mid,x,15.4,-31,1.16,.245,9,.13);
      post(brass,x,16.54,-31,.23,.256,9,.29);
      for(const u of [-.13,.13])rod(dark,[x+u,16.82,-30.73],[x+u,16.85,-31.44],.081,8,.135,true);
    }
    rail([-4.8,15.39,-21.62],[4.8,15.39,-21.62]);
  }
}

function crestAndWalk(g){
  const {tri,quad,rod,wire,rail,post}=g;
  // Two alternating whorls of sixteen petals, standing proud of the stem.
  rod(gun,[0,6.52,-65.52],[0,6.52,-64.61],1.19,32,.9,true);
  rod(brass,[0,6.52,-65.57],[0,6.52,-65.5],1.09,32,1.09,true);
  for(let i=0;i<32;i++){
    const a=i*tau/32,front=i%2===0;
    const pt=(radius,offset,z)=>[Math.sin(a+offset)*radius,6.52+Math.cos(a+offset)*radius,-65.56-z];
    const p=pt(.19,0,.2),b=pt(.89,-.178,.07),c=pt(1.064,0,.02),d=pt(.89,.178,.07);
    const tip=pt(.87,0,front?.16:.065);
    tri(front?gold:brass,p,b,tip);tri(front?0xd49c36:brass,p,tip,d);
    tri(front?0xf6cc6b:brass,b,c,tip);tri(front?gold:brass,tip,c,d);
  }
  rod(gold,[0,6.52,-65.85],[0,6.52,-65.7],.205,18,.25,true);
  post(mid,0,7.35,-64.95,5,.079,8,.045);
  post(brass,0,12.34,-64.95,.12,.126);
  for(const s of sides){
    const pts=[[60,6.61],[62.8,5.08],[64.4,3.39],[65.35,1.6],[65.85,0]];
    const at=([z,x],d)=>[s*x*(1+d*.135),3.9,z-.52+d*(.4+.6*(z-60)/5.85)];
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      quad(teak,at(a,0),at(a,1),at(b,1),at(b,0));
      rail(at(a,1),at(b,1),1.0,1.16,light);
      wire(oak,at(a,1),at(b,1),.11);
      wire(gun,at(a,1),[s*a[1]*.88,2.65,a[0]-1.1],.075);
    }
  }
  // Gold old-style stern lettering, read from starboard to port.
  const letters=[
    [[[-.39,-.41],[.16,-.41],[-.08,.19],[-.18,.39],[-.35,.38],[-.43,.23],[-.33,.07],[0,.02],[.47,.2]],
      [[.31,-.22],[.22,.24],[.08,.44]]],
    [[[-.49,-.09],[.03,-.18],[.16,-.08],[.09,.32],[-.01,.41],[-.14,.34]],
      [[-.18,-.47],[-.32,.1],[-.5,.42]],[[.25,-.23],[.46,.13]]],
    [[[-.44,-.16],[.01,-.2],[.35,-.31]],
      [[-.1,-.5],[.2,.03],[.27,.14],[.04,.09]],
      [[-.35,.05],[-.42,.23],[-.19,.38],[.21,.38]]]
  ];
  for(let i=0;i<3;i++){
    const location=([u,v])=>{
      const x=(1-i)*1.48+u*1.18;
      const span=Math.abs(x);
      const z=65.9-.33*Math.max(0,span-.14)-.22*Math.max(0,span-1.65);
      return [x,5.45-v*1.12,z];
    };
    for(const stroke of letters[i])g.path(gold,stroke.map(location),.072);
  }
}

function stacksAndBoats(g,display){
  const {box,wire,rod,post,rail,quad,path}=g;
  box(steel,0,7.55,0,12.04,2.61,41.43);
  box(gun,0,8.64,0,13.37,.29,41.91);
  box(teak,0,8.82,0,13.4,.145,42.02);
  for(const s of sides){
    for(let i=-9;i<=9;i++){
      const z=i*2.08;
      box(mid,6.06*s,7.57,z,.16,1.98,.118);
      rod(dark,[6*s,7.79,z+.71],[6.14*s,7.79,z+.71],.205,8,.21,true);
    }
    // The walkway rests on slender deck brackets.
    for(let i=-4;i<=4;i++){
      const z=i*4.75;
      post(mid,7.69*s,6.25,z,2.5,.097,6);
      wire(mid,[7.69*s,6.69,z],[6.56*s,8.79,z],.093);
    }
    box(mid,7.43*s,8.73,0,1.63,.22,38);
    box(teak,7.43*s,8.87,0,1.63,.079,38);
    rail([8.2*s,8.93,-18.94],[8.2*s,8.93,18.94],1,2);
    ladder(g,8.36*s,6.26,-16.46,8.9,3.73);
  }
  for(const d of sides){
    const z=d*7.25;
    post(mid,0,8.88,z,1.39,3.02,20,2.83);
    post(steel,0,10.21,z,14.18,2.49,24,2.35);
    for(const h of [10.55,12.35,14.18,16.01,17.84,19.68,21.52,23.42]){
      post(mid,0,h,z,.108,2.65-(h-10)*.013,24);
    }
    post(display?mid:dark,0,23.44,z,1.02,2.39,24);
    post(display?light:0xd0a246,0,23.26,z,.24,2.43,24);
    post(edge,0,24.44,z,.13,2.48,24);
    post(black,0,24.57,z,.025,2.26,24);
    for(const s of sides){
      const x=s*2.52;
      post(light,x,9.53,z,14.33,.144,9);
      post(mid,x,23.79,z,.12,.21);
      for(const dir of sides)wire(edge,[x,21.46,z],[s*6.55,8.88,z+dir*5.9],.037);
      // Cowl intakes on either side of each funnel.
      for(const dir of sides){
        const a=s*3.68,b=z+dir*3.94,h=dir===d?14.9:13.2;
        post(steel,a,8.86,b,h-8.86,.62,12,.59);
        post(mid,a,9.04,b,.23,.74);
        post(gun,a,h-1.24,b,.12,.64,12);
        rod(steel,[a,h-.41,b],[a,h+.1,b+.5*dir],.645,14,.75,true);
        rod(light,[a,h+.11,b+.42*dir],[a,h+.14,b+1.17*dir],.76,14,.97,true);
        rod(dark,[a,h+.14,b+1.16*dir],[a,h+.14,b+1.2*dir],.865,14,.855,true);
      }
      // Two clinker-built boats with ribs and thwarts, davits and falls.
      const bx=9.29*s;
      const skiff=[[-5.25,.05,.48],[-4.65,.57,.25],[-3.15,1.03,.08],
        [-1,1.19,0],[2.45,1.11,.03],[4.34,.79,.18],[4.86,.59,.27]];
      const at=([u,w,h],side,scale,rise)=>[bx+side*w*scale,9.49+h+rise,z+u];
      for(let i=1;i<skiff.length;i++){
        const a=skiff[i-1],b=skiff[i];
        for(const q of sides){
          quad(gun,at(a,q,.29,0),at(b,q,.29,0),at(b,q,.88,.63),at(a,q,.88,.63));
          quad(ivory,at(a,q,.88,.63),at(b,q,.88,.63),at(b,q,1,1.13),at(a,q,1,1.13));
          wire(oak,at(a,q,1,1.13),at(b,q,1,1.13),.093);
        }
        quad(oak,at(a,-1,.94,.8),at(b,-1,.94,.8),at(b,1,.94,.8),at(a,1,.94,.8));
      }
      for(let i=-3;i<=3;i++)box(teak,bx,10.48,z+i*1.08,1.95-.051*i*i,.09,.23);
      for(const q of sides){
        const bz=z+q*3.38;
        path(mid,[[s*7.68,8.88,bz],[s*7.68,11.75,bz],[s*8.01,12.36,bz],[bx,12.36,bz]],.129);
        wire(chain,[bx,12.36,bz],[bx,10.43,bz]);
        wire(steel,[7.68*s,11.42,bz],[bx,12.36,bz],.083);
        box(mid,s*8.75,9.47,bz,2.62,.22,.22);
      }
    }
  }
}

function masts(g){
  const {rod,post,wire,path}=g;
  for(const d of sides){
    const z=d===-1?-24.8:25.5,top=d===-1?42.43:40.9;
    post(mid,0,11.56,z,14.45,.81,16,.63);
    post(gun,0,25.9,z,5.58,.41,12,.35);
    post(steel,0,30.53,z,top-30.53,.26,10,.135);
    post(brass,0,top,z,.2,.27);
    for(const h of [16.29,18.87,21.43,23.85])post(light,0,h,z,.14,.81-(h-16)*.013,16);
    for(const [h,r] of [[24.55,2.48],[30.78,1.47]]){
      post(gun,0,h-.8,z,.76,r*.53,16,r);
      post(steel,0,h-.04,z,.91,r,16,r*.98);
      post(light,0,h+.87,z,.12,r*1.025,16);
      post(teak,0,h+.99,z,.052,r*.92,16);
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        wire(mid,[0,h-2.26,z],[Math.sin(a)*r,h,z+Math.cos(a)*r],.079);
      }
    }
    for(const [h,r] of [[27.33,9.65],[34.52,6.7],[38.9,4.86]]){
      for(const s of sides){
        rod(gun,[0,h,z],[s*r,h+.23,z],.18,7,.089,true);
        wire(chain,[s*r,h+.23,z],[0,Math.min(top-.25,h+4.59),z],.032);
        if(r===9.65){
          for(const t of [.56,.73,.9,1])wire(edge,[s*r*t,h+.23,z],[t*s*9,12.6,z-1.08*d],.026);
        }
      }
    }
    for(const s of sides){
      for(const k of [0,1,2,3]){
        wire(chain,[s*.43,23.94,z],[s*9.43,12.69,z-(k*1.76+.33)*d],.041);
      }
      for(let k=1;k<15;k++){
        const t=k/16;
        wire(edge,[s*(.43+9*t),23.94-11.25*t,z-.33*t*d],
          [s*(.43+9*t),23.94-11.25*t,z-5.61*t*d],.021);
      }
      wire(chain,[0,34.43,z],[s*6.64,10.01,z-10.67*d],.041);
      wire(edge,[0,31.88,z],[s*8.54,6.28,38*d],.039);
      wire(edge,[0,29.08,z],[s*5.42,d<0?6.76:6.2,d*49.28],.026);
    }
    if(d>0)wire(edge,[0,38.9,z],[0,12.11,64.74],.044);
    else for(const s of sides)wire(edge,[0,38.9,z],[s*3.1,7.04,-58.1],.024);
    wire(mid,[0,top-.26,z],[0,27.71,d===1?-24.8:25.5],.034);
    if(d===1){
      post(mid,0,6.19,64.74,6.04,.11,10,.068);
      post(brass,0,12.2,64.74,.18,.16);
    }
  }
  for(const [x,h] of [[0,41.51],[-1.04,34.53],[1.04,34.53],[0,28.3]]){
    path(edge,Array.from({length:7},(_,i)=>[x,h-.15*i-1.17*Math.sin(i*Math.PI/6),-24.8+50.3*i/6]),.042);
  }
}

// Tessellated fabrics. Signal flags are part of the display and never an order.
function colours(g,display){
  const {tri,quad}=g;
  const a=display?-.94:.23,b=Math.sqrt(1-a*a);
  const cloth=(x,y,z,w,h)=>(u,v)=>[x+w*u*a+Math.sin(7*u+v)*u*w*.065,
    y-h*v-h*.08*u+.04*h*Math.cos(8*u)*u,z+w*u*b+Math.sin(6*u+v)*u*w*.075];
  // Distinct flags: the stern naval ensign, and the mainmast rank flag
  // for this historical flagship interpretation (Meiji 30, arts. 13, 22).
  function rays(ensign,sun,count,phase=0){
  const pt=t=>{
    const x=Math.cos(t),y=Math.sin(t)*1.5;
    const l=Math.min((x<0?-sun:1-sun)/x,.5/Math.abs(y));
    return ensign(sun+x*l,.5+y*l);
  };
  const circle=t=>ensign(sun+.17*Math.cos(t),.5+.255*Math.sin(t));
  const corners=[];
  for(const x of [0,1])for(const y of [-.5,.5])corners.push((Math.atan2(y/1.5,x-sun)+tau)%tau);
  for(let i=0;i<count*2;i++){
    const lo=i*tau/(count*2)+phase,hi=(i+1)*tau/(count*2)+phase;
    const ring=[lo,...corners.filter(u=>u>lo&&u<hi).sort((p,q)=>p-q),hi];
    for(let j=1;j<ring.length;j++){
      const u=ring[j-1],v=ring[j];
      quad(i%2?red:ivory,circle(u),pt(u),pt(v),circle(v));
      tri(red,ensign(sun,.5),circle(u),circle(v));
    }
  }
  }
  rays(cloth(0,12.04,64.74,1.95,1.3),.36,16);
  rays(cloth(0,40.88,25.5,1.65,1.1),.5,8,Math.PI/16);
  if(display){
  const flag=cloth(-9.5,27.18,-24.8,1.5,1),p=flag(.5,.5);
  const cornersZ=[flag(0,0),flag(1,0),flag(1,1),flag(0,1)];
  [0xffce28,0x123969,red,0x181a1d].forEach((c,i)=>tri(c,p,cornersZ[i],cornersZ[(i+1)%4]));
    // Gangway landing on the park side. The inclined stairs belong to the site.
    g.box(mid,-10.57,6.13,38,2.15,.24,2.55);
    for(const z of [36.74,39.26])g.rail([-11.44,6.26,z],[-9.92,6.26,z],1,.9,light);
  }
}

export function makeHistoric132(display=false){
  if(!cache.has(display)){
    const g=builder();
    hull(g,display);
    crestAndWalk(g);
    batteries(g);
    bridges(g);
    stacksAndBoats(g,display);
    masts(g);
    colours(g,display);
    cache.set(display,finishHull(g.geometry()));
  }
  const root=new T.Group();
  root.name=display?'記念艦 131.7m級':'戦艦 131.7m級';
  root.add(new T.Mesh(cache.get(display),paint));
  return root;
}
