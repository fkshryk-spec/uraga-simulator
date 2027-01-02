// Original scenery for the Red Sea departure. All positions, dimensions and
// arrangements are illustrative. No navigation marks or collision geometry.
// The origin and initial heading are shared with oilIsland. +Z aft, -X inland.
import {offset,move,rad} from './north-voyage.js';
import {isLand,landMeshHeight} from './north-land.js';
import {portKit} from './ras-tanura.js';

const {batch,finishMaterial,lightField,glints}=portKit;
const salt=0xe1dfcf,ivory=0xf5eddb,galv=0xb8c0bc,silver=0xcad0ca,pipe=0xb1b5ae,
  deck=0xc5bcaa,stone=0xab9080,ochre=0xc78037,steel=0x627177,iron=0x49565a,
  rubber=0x282f32,deep=0x334647,amber=0xedab37,lemon=0xffce5d,red=0xbf5036,
  glass=0x385c6b,green=0x69847b,slate=0x6b808a,warm=0xffb454,cool=0xcfe7ff;
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const random=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

// Work in metres along the wharf and inland. Keep a returned null (sea)
// distinct from undefined (optional higher resolution relief unavailable).
function plan(origin,ground){
  const c=Math.cos(origin.heading*rad),s=Math.sin(origin.heading*rad),sections=new Map();
  function level(u,z){
    const p=move(origin,-u*c-z*s,-u*s+z*c);
    const y=ground?.(p.lon,p.lat);
    if(y!==undefined)return y;
    return isLand(p.lon,p.lat)?Math.max(1.55,landMeshHeight(p.lon,p.lat)??1.55):null;
  }
  function coast(z){
    if(sections.has(z))return sections.get(z);
    let u=z<-6900?-2500:0;
    // Skip isolated reef tops and very narrow spits for the foundations.
    for(;u<9500;u+=48)if(level(u,z)!=null&&level(u+60,z)!=null&&level(u+120,z)!=null)break;
    if(u>=9500){sections.set(z,null);return null;}
    let a=u-48;
    for(let i=0;i<6;i++){
      const b=(u+a)*.5;
      if(level(b,z)==null)a=b;else u=b;
    }
    sections.set(z,u);
    return u;
  }
  // A footing embedded in the slope on each side of a dry plot.
  function pad(u,z,w,d){
    const h=[level(u,z),level(u-w,z),level(u+w,z),level(u,z+d),level(u,z-d)];
    if(h.some(v=>v==null))return null;
    const y=Math.max(...h),lo=Math.min(...h);
    return y-lo<Math.max(5,w*.33)?{x:-u,y,lo,z}:null;
  }
  return {level,coast,pad};
}

function lantern(g,x,y,z,side=1,h=8,glow=.6){
  g.beam(steel,[x,y,z],[x,y+h-.6,z],.2);
  g.beam(steel,[x,y+h-.6,z],[x,y+h,z+side*1.3],.16);
  g.box(salt,x,y+h,z+side*1.35,.43,.19,1.05,-.6);
  g.lamp(x,y+h-.1,z+side*1.35,cool,.94,glow);
}

function rail(g,a,b,y,z,step){
  const n=Math.ceil((b-a)/step);
  for(const h of [.56,1.13])g.beam(lemon,[-a,y+h,z],[-b,y+h,z],.105);
  for(let i=0;i<=n;i++){
    const x=-a-i*(b-a)/n;
    g.line(amber,[x,y,z],[x,y+1.18,z],.13);
  }
}

function piles(g,x,z,d,close){
  for(const side of [-1,1]){
    const a=z+d*side;
    g.cylinder(iron,x,a,-2,8.3,.67,7);
    g.lod(1,()=>{
      g.cylinder(ochre,x,a,1.8,3.61,.69,7);
      g.cylinder(deep,x,a,-.35,1.85,.73,7);
    });
    if(close)g.lod(2,()=>{
      g.cylinder(rubber,x,a,1.35,.18,.78,8);
      g.beam(steel,[x,1.6,a],[x,5.94,z-d*side],.24);
    });
  }
  g.box(steel,x,5.98,z,1.6,.88,d*2+2.16);
}

// Joint at x=-65, y=7.8. Four swept tubes line up with the live island.
function trestle(g,end){
  const start=65,mid=(start+end)*.5,n=Math.ceil((end-start)/29),stride=(end-start)/n;
  g.box(iron,-mid,6.68,0,end-start,1.08,9.22);
  g.box(deck,-mid,7.5,0,end-start,.6,10);
  for(const z of [-3,-1,1,3]){
    g.tube(pipe,[[-65,9,z],[-end,9,z]],.55,12);
    g.lod(1,()=>g.box(steel,-mid,7.818,z+.17,end-start,.028,1.58));
    g.lod(2,()=>{
      for(let u=66;u<Math.min(end,410);u+=14){
        g.tube(iron,[[-u,9,z],[-u-.24,9,z]],.675,10);
        g.tube(galv,[[-u-.09,9,z],[-u-.17,9,z]],.701,10);
      }
    });
  }
  for(const sign of [-1,1]){
    g.box(ochre,-mid,7.23,sign*4.91,end-start,.43,.22);
    g.lod(1,()=>rail(g,65,end,7.8,sign*4.87,4.35));
  }
  for(let i=0;i<n;i++){
    const u=start+stride*i;
    if(i)piles(g,-u,0,3.65,u<440);
    g.lod(1,()=>{
      for(let j=0;j<3;j++)g.box(steel,-u-(j+.5)*stride/3,8.14,0,.54,.63,7.6);
    });
    if(i%2===0)lantern(g,-u-stride*.35,7.8,4.67,-1,8,.47);
    if(i%6===3){
      const x=-u;
      g.box(steel,x,7.03,0,10,1.3,16);
      g.box(deck,x,7.72,0,10,.16,16);
      g.lod(1,()=>{
        for(const z of [-7.8,7.8])rail(g,u-5,u+5,7.8,z,3.35);
        for(const z of [-3,-1,1,3]){
          g.cylinder(ochre,x, z,9.37,1.03,.34,7);
          g.cylinder(red,x,z,10.4,.16,.55,8);
        }
        g.box(salt,x,8.85,6.2,2.8,2.1,1.2);
        g.box(glass,x+1.42,8.95,6.2,.05,.41,.85,-.24);
      });
    }
  }
  // The road runs all the way to the main berth's rear deck. A widened
  // bay ends vehicle access and a walkway enters its existing rail gap.
  const road=92,len=end-road;
  g.box(steel,-road-len*.5,6.7,-16,len,1.23,7.3);
  g.box(deck,-road-len*.5,7.45,-16,len,.66,8.2);
  g.box(0x85817b,-road-len*.5,7.79,-16,len,.04,7.56);
  // Slabs have a common edge at x=-65, where oilIsland begins. The back
  // rail at x=-64.7 ends at z=-7, leaving a passage next to the pipe rack.
  g.box(iron,-78.5,6.71,-14.55,27,1.22,18.42);
  g.box(deck,-78.5,7.46,-14.55,27,.68,19.10);
  g.box(0x85817b,-80.2,7.823,-16.2,23.6,.046,13.2);
  for(const x of [-88.5,-69.5]){
    piles(g,x,-18.8,3.9,false);
    piles(g,x,-9.4,3.19,false);
  }
  // A raised kerb, bright wheel stops and a marked pedestrian route.
  g.box(ochre,-78.5,7.44,-24.04,27,.48,.23);
  g.box(salt,-78.5,8.04,-23.84,27,.49,.42);
  g.box(salt,-65.31,8.12,-15.55,.52,.65,16.6);
  g.box(0xd6cbb5,-72.75,7.863,-5.985,15.5,.11,1.93);
  g.box(0xd6cbb5,-78.12,7.866,-8.39,4.69,.12,3.19);
  g.box(amber,-69.64,8.07,-16.35,.61,.47,11.97);
  for(const z of [-21.4,-16.35,-11.3]){
    g.cylinder(amber,-69.62,z,7.87,1.33,.25,7);
    g.cylinder(rubber,-69.62,z,8.68,.22,.265,7);
  }
  lantern(g,-87.8,7.8,-23.42,1,8.5,.4);
  g.lod(1,()=>{
    rail(g,65,92,7.8,-23.91,3.86);
    for(let j=0;j<8;j++){
      g.box(rubber,-69.64,8.315,-21.67+j*1.5,.62,.04,.68);
      g.box(ivory,-78.2,7.863,-10.18-j*1.59,3.87,.032,.81);
    }
    for(const z of [-19.75,-12.25])g.box(lemon,-86.71,7.864,z,10.56,.034,.23);
    g.box(ivory,-81.9,7.865,-16,.56,.037,7.6);
    for(const x of [-72.3,-89.9])g.box(steel,x,8.39,-22.69,1.29,1.21,.82);
  });
  const m=Math.ceil(len/33);
  for(let i=0;i<m;i++){
    const x=-road-len*(i+.08)/m;
    piles(g,x,-16,2.86,false);
    if(i%4===0)lantern(g,x,7.78,-19.7,1,9,.36);
    if(i%7===4)g.box(deck,x,7.24,-8.6,6.2,1.1,8.1);
    g.lod(1,()=>{
      for(const z of [-19.94,-12.06])g.box(salt,x+len*(.08-.5)/m,8.09,z,len/m,.67,.35);
      for(let j=0;j<3;j++)g.box(ivory,x-(j+.28)*len/(3*m),7.83,-16,5,.04,.18);
    });
  }
}

// Two idle berths beyond the active sea island. These silhouettes are
// fixed scenery and never participate in the vessel or loading animation.
function sideBerth(g,u,z){
  const x=-u,sign=Math.sign(z),span=Math.abs(z);
  const a0=sign<0?24:4,mid=sign*(span+a0)/2;
  g.box(iron,x,6.59,mid,8.3,1.17,span-a0);
  g.box(deck,x,7.41,mid,9.2,.49,span-a0);
  if(sign<0){
    for(const d of [-3.8,3.8]){
      for(const k of [-23,-7])g.beam(steel,[x+d,-1,k],[x+d,14,k],.76);
      g.beam(ochre,[x+d,13.61,-23],[x+d,13.61,-7],.68);
    }
    for(const k of [-23,-7])g.box(steel,x,13.44,k,8.8,.73,1.31);
  }
  const n=Math.ceil(span/30);
  for(let i=1;i<n;i++){
    const t=z*i/n;
    if(sign<0&&i===1)continue;
    for(const k of [-3.2,3.2])g.beam(steel,[x+k,-1.8,t],[x+k,6.4,t],1.2);
    if(i%2===1)lantern(g,x+4,7.66,t,sign,7.8,.48);
    g.lod(1,()=>g.box(ochre,x,6.13,t,9.3,.87,1.36));
  }
  // Raised pipe crossing leaves the parallel service road clear.
  for(const k of [-2,0,2]){
    const a=x+k;
    const rise=sign<0?[[a,9,-4],[a,10,-5.4],[a,13.7,-5.4],[a,14.4,-7],
      [a,14.4,-23],[a,13.7,-24.2],[a,9.5,-24.2],[a,8.53,-26]]:[];
    g.tube(silver,[[a,9,sign*3],...rise,[a,8.53,z-sign*9],[a+1,8.53,z-sign*6],
      [a+4,8.53,z-sign*5],[a+23,8.53,z-sign*5]],.52,7);
  }
  const b=x+21;
  g.box(iron,b,6.57,z,34,1.8,77);
  g.box(amber,b,7.48,z,34,.61,77);
  g.box(deck,b,7.81,z,33.5,.1,76);
  g.box(steel,x+4,7.18,z,10,1.17,33);
  for(let j=-3;j<=3;j++){
    piles(g,b-11,z+j*11,3.5,false);
    piles(g,b+12,z+j*11,3.5,false);
  }
  for(const dir of [-1,1]){
    const f=b+14;
    for(let i=0;i<3;i++){
      const a=z+dir*(38+48*i),t=a+dir*48;
      g.box(ochre,f,7.32,(a+t)*.5,3,.82,48);
      g.lod(1,()=>{
        for(let j=0;j<10;j++)g.line(amber,[f+1.47,j%2?7.51:5.96,a+j*dir*4.8],
          [f+1.47,j%2?5.96:7.51,a+(j+1)*dir*4.8],.29);
        g.line(steel,[f+1.47,5.94,a],[f+1.47,5.94,t],.38);
      });
      for(const k of [-3.65,3.65])piles(g,f+k,t,3.68,false);
      g.box(steel,f,6.77,t,11.8,1.84,11.8);
      g.box(amber,f,7.71,t,12,.39,12);
      g.box(rubber,f+6.35,4.62,t,2.07,5.4,6.75);
      g.box(amber,f,8.42,t,2.47,1.48,1.8);
      lantern(g,f-4.64,7.93,t,dir,7.6,.79);
    }
    const p=b-11;
    g.beam(steel,[p,7.8,z+dir*31],[p,29,z+dir*31],.62);
    g.box(salt,p,28.96,z+dir*31,2.2,.92,3,-.65);
    g.lamp(p+1,28.93,z+dir*31,cool,2.55,1.15);
  }
  // Raised loading booms and their counterweights, seen in side profile.
  for(let i=0;i<4;i++){
    const q=z+4.8*i-7.2,a=b+7.8,h=28.6+(i%2)*1.7;
    g.cylinder(ochre,a,q,7.84,10,1.19,8);
    g.tube(salt,[[a,17,q],[a-2.75,h,q],[a-1.85,h+.96,q],[a-.6,h+.94,q],
      [a+6.2,17.52,q],[a+7.85,17.45,q]],.63,8);
    g.beam(amber,[a+1,17.42,q],[a-1.4,h,q],.61);
    g.box(red,a-2.3,h+.23,q,1.78,1.69,2.39);
    g.beam(iron,[a,17.73,q],[a-6.77,14.86,q],1.18);
    g.box(steel,a-6.77,14.86,q,2.3,3.25,2.43);
    g.lod(1,()=>{
      g.beam(steel,[a-6.77,16.32,q],[a-2.65,h,q],.29);
      g.cylinder(red,a,q,17.51,1.09,1.78,8);
      g.tube(iron,[[a+7.54,17.45,q],[a+8.04,17.45,q]],.87,8);
    });
  }
  g.box(salt,b-7,10.43,z+18,10,5.16,12);
  g.box(glass,b-7,12.6,z+18,10.2,1.42,12.15,-.47);
  g.box(ivory,b-7,13.58,z+18,11.7,.68,13.5);
  g.lamp(b-2,12.69,z+18,warm,1.21);
}

function causeway(g,start,edge,site){
  const rng=random(1976),end=edge+66,y=Math.max(3.45,site.level(end,0)??2)+.55;
  const a=start+22,b=edge-60;
  const points=[[start,7.8],[a,7.8],[b,5.34],[end,y]];
  for(const z of [-3,-1,1,3]){
    g.tube(pipe,points.map(([u,v])=>[-u,v+1.2,z]),.55,9);
  }
  for(let i=1;i<points.length;i++){
    const [u,h]=points[i-1],[v,k]=points[i];
    const strip=(z,t,q,r,c)=>g.face(c,[-u,t,z],[-v,r,q],[-v,-2,q],[-u,-2,z]);
    const top=(c,s,t,d)=>g.face(c,[-u,h+d,s],[-v,k+d,s],[-v,k+d,t],[-u,h+d,t]);
    top(deck,-23,8,0);top(0x837e74,-20,-12,.045);
    for(const z of [-20,-12])top(salt,z-.1,z+.1,.07);
    for(const s of [-1,1]){
      const z=s===1?8:-23;
      for(const [p,q,r,t,c] of [[0,1.1,0,-.65,0xd3b597],[1.1,8,-.65,-4,stone],[8,12,-4,-6,0x7e6a5d]]){
        g.face(c,[-u,h+r,z+p*s],[-v,k+r,z+p*s],[-v,k+t,z+q*s],[-u,h+t,z+q*s]);
      }
      strip(z+12*s,h-6,z+12*s,k-6,0x655b55);
    }
    const n=Math.max(1,Math.ceil((v-u)/52));
    for(let j=0;j<n;j++){
      const f=(j+.5)/n,x=-u-(v-u)*f,m=h+(k-h)*f;
      lantern(g,x,m,-20.5,1,9,.33);
      g.lod(1,()=>{
        for(const s of [-1,1]){
          const z=s===1?8:-23;
          for(let t=0;t<6;t++){
            const w=2.2+rng()*4,p=1+rng()*7,d=x+(rng()-.5)*(v-u)/n;
            const a=[d-w,m-p*.55,z+s*p],b=[d+w,m-p*.55,z+s*p];
            const r=[d,m-p*.55+w*.44,z+s*(p+1.1)],q=[d,m-p*.55-2.4,z+s*(p+4.9)];
            g.face(rng()>.34?0xc2a487:0x90786a,a,r,q);
            g.face(rng()>.4?0x998175:0xb99b89,b,r,q);
          }
        }
        for(let t=0;t<4;t++)g.box(steel,x+(v-u)*(t-1.5)/(4*n),m+.32,0,.74,.68,7.55);
      });
    }
  }
  for(const [u,h] of [points[0],points.at(-1)]){
    g.box(stone,-u,h*.5-1,-7.5,1.3,h+2,31.1);
  }
  g.box(salt,-end,y+.5,0,8,1.05,11);
  const d=Math.max(2.6,site.level(end+80,0)??y);
  for(const z of [-3,-1,1,3])
    g.tube(silver,[[-end,y+1.2,z],[-end-80,d+2,z],[-end-95,d+2,z],[-end-95,d+1,z-26]],.57,7);
}

function tank(g,p,r,h,i,far=false){
  const {x,y,z,lo}=p,t=y+h,n=far?12:24;
  const c=[0xdddacb,0xe8e4d7,0xc8cdc4,0xd9d0ba,0xe3e0cf][i%5];
  g.turn(x,z,[[lo-1.25,r+1.5,0x807c70],[y+1,r+1.5,0x9c978b],[y+1.3,r,c,.79,.017,1.2],
    [t,r,iron],[t+.98,r+.17,0xb3b1a8],[t+.98,0]],n);
  g.lamp(x+r,y+3.92,z,warm,1.4);
  if(far)return;
  g.lod(1,()=>{
    g.turn(x,z,[[t-2.4,r+.3,silver],[t-1.75,r+.3,c],[t+.94,r+.43,ivory],[t+1.56,r+.43]],n);
    g.turn(x,z,[[t+1,r-2.5,0xbfc1b8],[t+1.84,r-4,salt],[t+1.84,0]],n);
    const pt=j=>[x+(r+1.27)*Math.cos(j*.125-.96),y+1.3+h*j/15,z+(r+1.27)*Math.sin(j*.125-.96)];
    for(let j=0;j<15;j++)g.beam(steel,pt(j),pt(j+1),1.69,.38);
    for(let j=0;j<15;j++)g.line(amber,pt(j).map((a,i)=>i===1?a+1:a),pt(j+1).map((a,i)=>i===1?a+1:a),.16);
    const [a,b,d]=pt(15);
    g.box(ochre,a,b,d,4.26,.43,4.91);
    g.beam(steel,[a,b,d],[a,b+4.65,d],.34);
    g.lamp(a,b+4.47,d,cool,.93);
  });
}

function office(g,p,w,d,h,i){
  const {x,y,z,lo}=p,a=lo-1,b=y+h;
  g.box(i%2?salt:0xcba67a,x,(a+b)/2,z,w,b-a,d,0,false);
  g.box(i%2?green:steel,x,b,z,w+2.4,1.38,d+2.4);
  g.box(ivory,x,b+.84,z,w+3,.45,d+3);
  for(let t=0;t<Math.floor(h/4);t++){
    g.box(glass,x+w*.5,b-2.8-t*4.2,z,.35,1.87,d*.85,t%2?.15:-.17);
    g.box(0xd4c19c,x+w*.5,b-1.73-t*4.2,z,2,.24,d*.89);
  }
  g.lod(1,()=>{
    for(let q=-.43;q<.45;q+=4.2/d)g.box(salt,x+w*.5+.23,b-2.82,z+q*d,.27,2.71,.35);
    g.box(galv,x,b+1.89,z,w*.44,2,d*.33);
  });
  g.lamp(x+w*.5+1,b-2,z,warm,1.38);
}

function tankFarm(g,site,edge){
  const rng=random(677);
  for(let i=0;i<9;i++)for(let j=0;j<3;j++){
    const z=-598+j*220+Math.floor(i/4)*8,u=edge+600+i*171;
    const r=44+7*rng(),p=site.pad(u,z,r,r);
    if(p)tank(g,p,r,20+4*rng(),i*3+j);
  }
  for(let i=0;i<11;i++){
    const z=121+(i%4)*93,u=edge+269+Math.floor(i/4)*102,p=site.pad(u,z,19,32);
    if(p)office(g,p,33,54,i%4?10:18,i);
  }
  for(const z of [-333,-54,36]){
    let prev;
    for(let i=0;i<21;i++){
      const u=edge+148+94*i,v=site.level(u,z);
      if(v==null){prev=null;continue;}
      const x=-u,h=v+4.9;
      g.box(steel,x,h-2.63,z,1.78,6,12.6);
      if(prev)for(const d of [-3,-1,1,3]){
        g.beam(d===-1?ochre:silver,[prev.x,prev.h,z+d],[x,h,z+d],1.52);
      }
      if(i%3===0)g.lamp(x,h+1,z,warm,1.34);
      prev={x,h};
    }
  }
}

// A low gravel apron, vehicle lanes, pipe gantries and floodlight towers
// break up the coast behind the trestle. These are invented game props.
function aprons(g,site,edge){
  const rng=random(224);
  function slab(c,x,z,w,d,y,depth=1){
    g.box(c,x,y-depth/2,z,w,depth,d,0,false);
  }
  function roadway(u,z,a,b,w,c=0x8b8070){
    const n=Math.ceil(Math.hypot(u-a,z-b)/51),hw=w*.5;
    let prev;
    for(let i=0;i<=n;i++){
      const f=i/n,x=u+(a-u)*f,v=z+(b-z)*f;
      const y=site.level(x,v);
      if(y==null){prev=null;continue;}
      const q=[-x,y+.47,v];
      if(prev)g.beam(c,prev,q,w,.21);
      prev=q;
    }
  }
  roadway(edge+60,-16,edge+2170,-16,15);
  roadway(edge+183,-716,edge+183,537,12);
  roadway(edge+526,-718,edge+526,528,11);
  for(let i=0;i<4;i++)roadway(edge+489,-704+i*214,edge+2078,-704+i*214,12);
  // Light sand bunds, two rows of pipes along the service lanes.
  for(const z of [-700,-483,-261,-48]){
    const a=edge+514;
    for(let i=0;i<9;i++){
      const u=a+i*171+86,m=site.level(u,z);
      if(m==null)continue;
      slab(0xb89c77,-u,z,170,9.7,m+2.1,3.45);
      g.lod(1,()=>slab(0xd9bd92,-u,z,170,5.2,m+2.72,1.56));
    }
  }
  for(let i=0;i<9;i++){
    const u=edge+226+(i%3)*100,z=-122-Math.floor(i/3)*99,p=site.pad(u,z,44,22);
    if(!p)continue;
    const {x,y}=p;
    slab(0xb4a38b,x,z,98,73,y+.31,3.25);
    // Light roofs, ventilated sides and open steel subframes.
    const h=12+(i%3)*1.43;
    slab(i%3?0xc7cdc3:green,x,z,83,41,y+h,1.71);
    for(const t of [-16,16]){
      for(let j=-36;j<=36;j+=18){
        g.beam(steel,[x+j,y-1,z+t],[x+j,y+h,z+t],.91);
      }
      g.box(ochre,x,y+h-2.41,z+t,77,1,.74);
    }
    for(const t of [-18,0,18])g.box(i%2?slate:0xab8968,x+t,y+3.8,z,16,7.6,29);
    g.lamp(x+34,y+h-1.2,z,cool,1.31);
  }
  for(const z of [-428,-35,48,478]){
    const u=edge+103,m=site.level(u,z);
    if(m==null)continue;
    const x=-u;
    for(const dir of [-1,1]){
      g.beam(steel,[x,m-1,z+dir*3.22],[x,m+34,z+dir*.89],.82);
      g.beam(steel,[x+dir*2.23,m-1,z],[x+dir*.7,m+34,z],.65);
    }
    for(let i=0;i<6;i++){
      const d=3.2-.38*i,h=m+i*5.5;
      g.line(ochre,[x,h,z-d],[x,h+5.5,z+d-.4],.58);
      g.line(ochre,[x,h,z+d],[x,h+5.5,z-d+.4],.58);
    }
    slab(iron,x,z,4.6,7.2,m+34,.78);
    for(const d of [-2.41,0,2.41]){
      g.box(ivory,x+.47,m+35.1,z+d,1.4,1.94,2.17,-.36);
    }
    g.lamp(x+1.23,m+35.2,z,cool,2.57);
  }
  for(const z of [81,347,439,511]){
    const d=z===81?139:441;
    for(let i=0;i<9;i++){
      const u=edge+d+42*i,m=site.level(u,z);
      if(m==null)continue;
      const x=-u;
      if(i%2===0)g.lamp(x,m+7,z,warm,.96);
      if(rng()>.6)continue;
      g.lod(1,()=>palm(g,x,m-.3,z,8+rng()*6,rng));
    }
  }
}

function palm(g,x,y,z,h,rng){
  const a=x+1.42,b=z+.87;
  g.beam(0x876446,[x,y-1,z],[a,y+h,b],.91);
  const col=[0x526b45,0x62764a,0x86874d];
  for(let i=0;i<8;i++){
    const t=i*tau/8,r=3.1+rng()*1.84,k=Math.cos(t),l=Math.sin(t);
    g.face(col[i%3],[a,y+h,b],[a+r*k*.5-l*1.22,y+h+1.75,b+r*l*.5+k*1.22],
      [a+r*k,y+h-1.91+rng()*2,b+r*l],[a+r*k*.5+l*1.22,y+h+1.75,b+r*l*.5-k*1.22]);
  }
}

// Follow the display coastline instead of laying a second strip of land.
function waterfront(g,site,edge){
  const rng=random(85);
  let prev;
  for(let z=-560;z<=2420;z+=47){
    const u=site.coast(z);
    if(u==null){prev=null;continue;}
    const y=site.level(u+22,z)??1.45,x=-u;
    if(prev&&Math.abs(prev.x-x)<72){
      const {x:a,y:b,z:t}=prev;
      g.face(0x987863,[a+3,-1,t],[x+3,-1,z],[x-4,y+1.16,z],[a-4,b+1.16,t]);
      g.face(0xd2b791,[a-4,b+1.16,t],[x-4,y+1.16,z],[x-12,y+.4,z],[a-12,b+.4,t]);
      if(z>46||z<-54){
        g.beam(0xb09877,[a-18,b+.46,t],[x-18,y+.46,z],13.6,.43);
        if(z%3===0)lantern(g,x-14,y,z,-1,10,.1);
      }
    }
    prev={x,y,z};
    if(z<523||z>2190)continue;
    if(rng()>.37){
      for(let k=0;k<6;k++){
        const m=u+35+rng()*16,q=z+k*6.7,h=site.level(m,q);
        if(h!=null)g.lod(1,()=>palm(g,-m,h,q,6+rng()*6,rng));
      }
    }
    if(z%3!==0)continue;
    const base=Math.max(edge+340,u+197);
    const plot=site.pad(base,z,40,52);
    if(!plot)continue;
    const h=8+rng()*8;
    office(g,plot,63,62+rng()*36,h,z%2);
    if(z%2){
      g.box(0xa58a68,plot.x-72,plot.y+4,z,62,9,81);
      g.box(0xd8d1be,plot.x-72,plot.y+9,z,67,.93,83);
      for(let j=-2;j<=2;j++)g.box(steel,plot.x-40,plot.y+3.65,z+j*14,1,6.74,9);
    }
  }
  // A utility complex at a distance, in the departure camera's sightline.
  for(let i=0;i<12;i++){
    const z=650+i*135,a=site.coast(z);
    if(a==null)continue;
    const u=Math.max(edge+498,a+474),p=site.pad(u,z,43,56);
    if(!p)continue;
    const {x,y}=p,h=13+rng()*9;
    g.box(i%2?0xc7b197:0xbab9a8,x,y+h/2-1,z,88,h+2,98,0,false);
    g.box(i%3?slate:green,x,y+h+.14,z,91,1.6,102);
    g.box(steel,x+44,y+h-4.4,z,.64,3.2,92,-.08);
    g.lamp(x+45,y+h-4,z,warm,1.27);
    for(let j=-2;j<=2;j++)g.box(silver,x,y+h+1.5,z+j*16,27,1.68,9);
    if(i%4===0){
      g.turn(x-23,z,[[y+h,3.6,0xbbad99],[y+h+31,2.4,red],[y+h+38,2.3,ivory],[y+h+43,2.28,iron],[y+h+43,0]],9);
      g.lamp(x-23,y+h+44,z,warm,1.84);
    }
    if(i>=3&&i<=8){
      const r=14.6+rng()*3;
      g.turn(x-131,z,[[y-1,11,steel],[y+11,11,galv],[y+17,r,silver],[y+24,r,ivory],[y+32,r*.64,ivory],[y+34,0]],12);
      for(const side of [-1,1])g.beam(iron,[x-131,y-1,z+side*15],[x-131,y+19,z+side*13],1.35);
    }
  }
}

function works(g,site,z0,far){
  const rng=random(z0),e=site.coast(z0);
  if(e==null)return;
  for(let i=0;i<21;i++){
    const z=z0+(i%7-3)*(z0===5800?149:91)+17*rng(),u=e+474+Math.floor(i/7)*136;
    const p=site.pad(u,z,13,19);
    if(!p)continue;
    const {x,y}=p,h=21+rng()*(z0===5800?22:42)+(i%5===1&&z0!==8850?40:0),r=3.7+rng()*5;
    g.box(i%2?slate:0x977a58,x,y+7,z,51,18,62,.04,false);
    g.box(steel,x,y+17,z,53,2,63);
    g.turn(x,z,[[y+12,r,galv,.65,0,.83],[y+h,r,salt],[y+h+1,r*.81,steel],[y+h+1,0]],9);
    g.lamp(x+r+1,y+h-2,z,warm,1.42);
    for(let j=23;j<h-2;j+=13){
      g.box(ochre,x,y+j,z,2*r+3,1.3,2*r+3,.17);
      g.lamp(x+r+1,y+j,z+2,cool,.95);
    }
    const a=x+18;
    g.beam(steel,[a,y+15,z],[a,y+h-3,z],1.67);
    g.beam(silver,[a,y+h-3,z],[x,y+h-3,z],1.64);
    if((i+Math.floor(z0/500))%(z0===5800?12:6)===0){
      const k=y+(z0===5800?66:84)+57*rng();
      g.turn(x-32,z,[[y-2,6.6,0xb2aba0],[k-24,4.3,red],[k-18,4.16,ivory],
        [k-12,4,red],[k-6,4,ivory],[k,3.9,deep],[k,0]],10);
      g.lamp(x-32,k+1,z,warm,1.7);
    }
    g.lod(1,()=>{
      for(const t of [-18,18]){
        g.box(salt,x,t>0?y+7:y+11,z+t,54,1.1,2.5,-.15);
        g.beam(steel,[x+18,y+15,z+t],[x+18,y+h*.71,z+t],1.56);
        g.beam(silver,[x+18,y+h*.71,z+t],[x,y+h*.71,z],1.37);
      }
      for(let j=15;j<h*.71-6;j+=7){
        g.line(steel,[x+18,y+j,z-18],[x+18,y+j+7,z+18],1.1);
        g.line(galv,[x+18,y+j,z+18],[x+18,y+j+7,z-18],1.1);
      }
    });
  }
  for(let i=0;i<10;i++){
    const z=z0+(i-4)*104,u=e+257,p=site.pad(u,z,32,32);
    if(p){
      if(i%4===0)office(g,p,45,57,14,i);
      else tank(g,p,28+rng()*7,16+rng()*7,i,far);
    }
  }
}

function buildPlaces(add,site){
  const edge=site.coast(0);
  if(edge==null||edge<540)return;
  const end=edge*.62;
  add('pile bridge',16000,3400,580,g=>trestle(g,end));
  for(const dir of [-1,1]){
    const u=Math.min(end-42,dir<0?362:504);
    add(dir<0?'south berth':'north berth',18000,2300,680,g=>sideBerth(g,u,dir*524));
  }
  add('stone approach',17000,3900,1600,g=>causeway(g,end,edge,site));
  add('terminal yard',24500,4800,2100,g=>tankFarm(g,site,edge));
  add('apron and service lanes',18000,4700,1600,g=>aprons(g,site,edge));
  add('inner waterfront',21500,5470,2000,g=>waterfront(g,site,edge));
  for(const z of [3320,5800,8850,12240]){
    add('industrial waterfront '+z,30000,5900,1450,g=>works(g,site,z,z>4400));
  }
}

export function yanbu(T,scene,track,ground=null){
  const origin=track.points[0],h=origin.heading*rad,c=Math.cos(h),s=Math.sin(h);
  const root=new T.Group();
  root.name='Yanbu / Red Sea departure';
  root.rotation.y=-h;
  const uniforms={rtNight:{value:0},rtTime:{value:0},rtFog:{value:0}};
  const material=finishMaterial(T,uniforms.rtNight),places=[];
  material.name='Yanbu / salt, ochre and steel';
  let light,reflection,built=false,closed=false,ready=false;
  function clear(){
    root.removeFromParent();
    for(const {mesh} of places)mesh.geometry.dispose();
    for(const obj of [light,reflection])if(obj){obj.geometry.dispose();obj.material.dispose();}
    root.clear();places.length=0;light=reflection=null;built=false;
  }
  function build(){
    const lamps=[];
    buildPlaces((name,range,fine,close,draw)=>{
      const g=batch(T,lamps);
      draw(g);
      const geo=g.finish();
      if(!geo.index.count){geo.dispose();return;}
      const mesh=new T.Mesh(geo,material);
      mesh.matrixAutoUpdate=false;
      mesh.name='Yanbu / '+name;
      root.add(mesh);
      places.push({mesh,range,fine,close});
    },plan(origin,ground));
    light=lightField(T,lamps,uniforms);
    reflection=glints(T,lamps.filter(l=>l.strength>0),uniforms);
    light.name='Yanbu / steady service lamps';
    reflection.name='Yanbu / reflected pier lights';
    root.add(light,reflection);
    scene.add(root);built=true;
  }
  function draw(state,day,detail,time){
    if(closed)return;
    if(state.region!=='me'){root.visible=false;return;}
    const eye=offset(state,origin);
    if(eye.d>36000){root.visible=false;return;}
    if(ground&&!ready&&ground(origin.lon,origin.lat)!==undefined){
      ready=true;
      if(built)clear();
    }
    if(!built)build();
    root.visible=true;
    root.position.set(eye.x,0,eye.z);
    const f=clamp((.86-day)/.67);
    uniforms.rtNight.value=f*f*(3-2*f);
    uniforms.rtTime.value=time;
    uniforms.rtFog.value=scene.fog?.density??.0001;
    light.visible=f>.004;
    reflection.visible=light.visible&&eye.d<6500&&detail<3;
    const k=[1,.89,.63,.38][detail]??1;
    const x=c*eye.x+s*eye.z,z=-s*eye.x+c*eye.z;
    for(const {mesh,range,fine,close} of places){
      const {boundingSphere:b,userData:{ranges}}=mesh.geometry;
      const r=Math.max(0,Math.hypot(b.center.x+x,b.center.z+z)-b.radius);
      mesh.visible=r<range;
      const i=detail>=3?0:r<close*k&&detail<2?2:r<fine*k?1:0;
      mesh.geometry.setDrawRange(0,ranges[i]);
    }
  }
  function dispose(){
    if(closed)return;
    closed=true;
    clear();material.dispose();
  }
  return {draw,dispose};
}
