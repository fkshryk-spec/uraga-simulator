// Original civilian-style cargo arrangements for the simulator, estimated
// from Naikai Zosen's public profiles. Units m. Bow -Z, starboard +X.
const grey=0x798899,rim=0xa0acb9,shade=0x576575,steel=0x56606c,deck=0x4b575f,
  dark=0x212a35,glass=0x182839,red=0x813b39,ivory=0xd1d4d0,yellow=0xd9b359;
const both=[-1,1];
export function transportHull(g,large){
  const {hull,tube,box,loft,quad}=g;
  const B=large?11.5:8.5,D=large?2.6:1.17,F=large?6.6:5.9,H=large?13.8:11.2;
  const rows=large?[[-60,.1,D,1.34],[-58,2.96,D,1.22],[-55,5.81,D,.99],[-50,8.42,D,.34],
    [-44,10.28,D],[-37,11.22,D],[-30,B,D],[37,B,D],[48,11.21,D],[56,10.81,D,-1.6],[60,10.32,D,-2]]:
    [[-40,.07,D,.67],[-39.5,2.03,D,.52],[-38.31,3.46,D,.24],[-37,3.8,D],[-34,6.2,D],[-28,7.88,D],[-23,B,D],[29,B,D],[36,8.2,D],[40,7.91,D,-.96]];
  hull(rows,[[large?-1.54:-2.57,.71],[large?-.95:-1.3,.93,red],[.13,.987,red],[.5,.998,grey],[1,1,grey]],deck,large?-4:-3);
  if(large)tube(red,[0,-1.97,-54],[0,-1.53,-58.45],1.16,14);
  const rod=(a,b,r=.05,c=rim)=>tube(c,a,b,r,6);
  function rail(a,b){
    const L=large?59.94:39.94;
    const inset=p=>[Math.max(-B+.06,Math.min(B-.06,p[0])),p[1],Math.max(-L,Math.min(L,p[2]))];
    a=inset(a);b=inset(b);
    const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.98);
    const point=(t,h)=>a.map((n,k)=>n+(b[k]-n)*t+(k===1?h:0));
    for(const h of [.47,.97])rod(point(0,h),point(1,h),.035);
    for(let i=0;i<=count;i++)rod(point(i/count,0),point(i/count,.97),.041);
  }
  const aft=large?43:33,bf=large?17:10,bt=large?17.7:16.6;
  // Side walls around a recessed, open vehicle deck. The two starboard
  // apertures are left clear right up to the movable hinge plates.
  for(const s of both){
    const perimeter=large?
      [[-60,.1,H],[-58,2.96,H],[-55,5.81,H],[-50,8.42,H],[-44,10.28,H],[-37,11.22,H],[-30,B,H],[-19,B,F],[37,B,F],[46,11.29,F],[54,10.92,F],[60,10.32,F]]:
      [[-37,3.8,H],[-34,6.2,H],[-28,7.88,H],[-23,B,H],[-17,B,H],[-13,B,F],[29,B,F],[36,8.2,F],[40,7.91,F]];
    for(let i=1;i<perimeter.length;i++){
      const [z,x,y]=perimeter[i-1],[u,a,h]=perimeter[i];
      if(large&&s>0&&(z===-50||z===46))continue;
      const p=[s*x,y,z],q=[s*a,h,u],r=[s*x,D,z],t=[s*a,D,u];
      quad(grey,p,q,t,r);
      const inside=([x,y,z])=>[x*.903,y,z];
      quad(shade,inside(r),inside(t),inside(q),inside(p));quad(rim,p,inside(p),inside(q),q);
      quad(shade,r,inside(r),inside(p),p);quad(shade,t,inside(t),inside(q),q);
      rail(p,q);
      if(h>F&&y>F){
        const lane=large&&u<=-50?0:3.6;
        quad(shade,[s*lane,y,z],inside(p),inside(q),[s*lane,h,u]);
      }
      if((!large||s<0||z>=-37&&z<=37)&&y===F&&h===F){
        rod([s*(x-.105),1.84,z],[s*(a-.105),1.84,u],.096);
      }
    }
    for(const z of large?[-24,-21,-18,-9,-6,-3,11,14,17,22]:[-11,-9.1,-7.2,2.9,4.8,8.6]){
      box(dark,s*(B-.017),2.79,z,.04,.65,1.45);
      box(rim,s*(B-.014),2.8,z,.04,.06,1.44);
    }
    const az=large?-52:-30,ax=large?7.37:7.32;
    rod([s*(ax-.6),7.54,az],[s*(ax+.2),7.54,az],.8,shade);
    rod([s*ax,7.74,az],[s*(ax+.66),6.2,az],.19,steel);
    box(rim,s*(ax+.65),6.14,az,.32,.54,2.13);
    for(const z of [-7,1,8]){
      box(ivory,s*2.04,D+.015,z,.073,.024,5.7);
    }
    // Compact hinged ladder on the forward shoulder.
    for(let i=0;i<12;i++)box(rim,s*(B-.55),F+.22+i*(H-F)/12,(large?-19:-13)-i*(large?11:4)/12,.83,.12,.39);
  }
  box(grey,0,(D+F)/2,large?59.86:39.88,large?20.5:15.77,F-D,.24);
  if(large){
    box(grey,0,(H+D)/2,-50.1,14.65,H-D,.19);
  }
  // Raised accommodation aft. For 120 m leave the centreline passage open.
  const base=large?7.87:F+1.09,w=2*B-2.28,mz=(bf+aft)/2;
  for(const s of both){
    box(shade,s*(w*.25+1.33),(D+base)/2,mz,w/2-2.68,base-D,aft-bf);
    for(let z=bf+.8;z<aft;z+=2.9)box(grey,s*(w/2+.02),base-1.46,z,.4,2.89,.19);
    for(let z=bf+2.02;z<aft-2;z+=2.2)box(ivory,s*(w/2),base-.69,z,.45,.57,1.32);
  }
  if(!large)box(grey,0,(D+base)/2,mz,6,base-D,aft-bf);
  loft(0,[[base-.13,mz,w,aft-bf,.72,grey],[base+.4,mz,w,aft-bf,.72,shade],
    [bt-5.54,mz,w,aft-bf,.72,grey],[bt-5.42,mz,w+.18,aft-bf+.18,.72,rim],
    [bt-5.39,mz,w,aft-bf,.72,steel],[bt-2.31,mz,w,aft-bf,.83,0x8392a2],
    [bt-2.18,mz,w+.43,aft-bf+.43,.87,rim],[bt-2.12,mz,w+.43,aft-bf+.43,.87,shade]]);
  rail([-w/2+.7,bt-2.1,aft],[w/2-.7,bt-2.1,aft]);
  // Exhaust vents, deck-edge conduits and compact raised roof access.
  loft(0,[[bt-2.17,aft-3.36,4.38,4.66,.18,steel],[bt-.98,aft-3.36,4.38,4.66,.18,grey],
    [bt-.89,aft-3.36,4.52,4.84,.22,rim]]);
  for(const sign of both){
    const x=sign*(w/2+.042);
    for(const z of [bf+1.74,aft-2.4]){
      rod([x,base,z],[x,bt-2.18,z],.077,rim);
    }
    rod([x,bt-5.76,bf+.67],[x,bt-5.76,aft-.67],.054,rim);
    box(steel,x,bt-7.8,bf+4,.055,2,1.06);
    box(rim,x+sign*.045,bt-7.8,bf+4,.055,1.77,.88);
    rod([x+sign*.04,bt-7.81,bf+4],[x+sign*.125,bt-7.81,bf+4],.13,dark);
    const pz=bf+9.04;
    box(steel,x,bt-7.34,pz,.07,1.53,3.27);
    for(let j=0;j<7;j++)box(rim,x+sign*.05,bt-6.7-j*.208,pz,.12,.077,3.13);
    for(const side of both)rod([x+.21*sign,base,pz+2.83+side*.37],
      [x+.21*sign,bt-1.33,pz+2.83+side*.37],.055,rim);
    for(let h=base;h<bt-1.38;h+=.36)box(h<bt-2.2?rim:grey,x+sign*.21,h,pz+2.83,.082,.068,.79);
    for(const y of [base+.24,bt-5.5,bt-2.21])for(const side of both)
      rod([x,y,pz+2.83+side*.37],[x+sign*.21,y,pz+2.83+side*.37],.053,steel);
    if(!large){
      const x2=sign*(w/2-2.28);
      box(grey,x2,bt-1.26,aft-4.2,2.12,1.84,3.2);
      for(let i=0;i<6;i++)box(steel,x2+sign*1.06,bt-.64-i*.193,aft-4.2,.08,.092,2.5);
      for(const dz of [-.78,.78]){
        rod([x2,bt-.45,aft-4.2+dz],[x2,bt+.15,aft-4.2+dz],.47,shade);
        rod([x2,bt+.16,aft-4.2+dz],[x2,bt+.24,aft-4.2+dz],.39,dark);
      }
    }
  }
  for(const s of both){
    rail([s*w/2,bt-2.1,bf+.66],[s*w/2,bt-2.1,aft-.66]);
    for(let z=bf+1.5;z<aft;z+=2.72){
      rod([s*(w/2-.1),bt-4.37,z],[s*(w/2+.04),bt-4.37,z],.184,dark);
      box(rim,s*(w/2),bt-6.3,z,.12,.11,1.24);
    }
    const x=s*(w/2-1.33);
    if(large){
      loft(x,[[bt-6.4,aft-6.2,2.85,4.46,.23,shade],[bt+3.9,aft-6.2,2.85,4.46,.23,grey],
        [bt+4.19,aft-6.2,2.71,4.3,.25,steel]]);
      for(const d of [-.74,.74])rod([x,bt+4.2,aft-6.2+d],[x,bt+4.44,aft-6.2+d],.55,dark);
      for(let i=0;i<4;i++)box(dark,x+1.43*s,bt+3.54,aft-7.72+i*.94,.05,1.05,.68);
    }
    // Illustrative stowed rescue craft, without fleet markings.
    const cx=s*(w/2-1.38),cz=aft+2.68;
    box(grey,cx,(F+D)/2,cz,2.55,F-D,5.7);
    loft(cx,[[F,cz,1.14,4.13,.46,dark],[F+.62,cz,1.91,5,.83,shade],[F+.72,cz,1.9,4.92,.6,steel]]);
    for(const dz of [-1.46,1.46])rod([cx-s*1.16,F,cz+dz],[cx,F+1.88,cz+dz],.108);
  }
  const glassWidth=w*.73;
  loft(0,[[bt-2.16,bf+3.53,glassWidth,7.72,.81,grey],[bt-.96,bf+3.53,glassWidth,7.72,.81,grey],
    [bt+.53,bf+3.42,glassWidth+.2,8.02,.89,rim],[bt+.72,bf+3.41,glassWidth+.21,8.12,.89,grey],
    [bt+.82,bf+3.41,glassWidth+.98,8.82,.96,steel],[bt+1.09,bf+3.41,glassWidth+.98,8.82,.96,shade]]);
  for(let i=-5;i<=5;i++){
    const step=(glassWidth-1.7)/11, x=i*step,half=step*.423;
    quad(glass,[x-half,bt-.85,bf-.37],[x+half,bt-.85,bf-.37],[x+half,bt+.39,bf-.59],[x-half,bt+.39,bf-.59]);
  }
  for(const s of both){
    const x=glassWidth/2;
    quad(glass,[s*(x-.76),bt-.85,bf-.32],[s*x,bt-.85,bf+.43],
      [s*(x+.12),bt+.39,bf+.25],[s*(x-.71),bt+.39,bf-.54]);
    for(let i=0;i<4;i++){
      const z=bf+.69+i*1.29;
      quad(glass,[s*(x+.027),bt-.85,z],[s*(x+.027),bt-.85,z+1.05],
        [s*(x+.11),bt+.39,z+1.05],[s*(x+.11),bt+.39,z]);
    }
  }
  for(let i=-3;i<=3;i++)rod([i*1.72,bt-4.25,bf],[i*1.72,bt-4.25,bf-.12],.174,dark);
  // Foremast to port to leave the cargo and centreline sight clear.
  const fm=large?-54:-28,fx=large?-2.78:-5.53;
  for(const [x,y,z,h] of [[fx,H,fm,large?26:21],[0,bt-2,bf+10,large?30:26]]){
    rod([x,y,z],[x,h,z],.19,grey);
    for(const r of [2,4]){
      rod([x-r*.64,h-r,z],[x+r*.64,h-r,z],.085,grey);
      for(const s of both)rod([x,h-r-1.76,z],[x+s*.54*r,h-r,z],.068,grey);
      box(rim,x,h-r+.25,z,r*.67,.29,.39);
    }
    box(shade,x,h-3.93,z,3.8,.19,2.27);
    rail([x-1.91,h-3.81,z-.97],[x+1.91,h-3.81,z-.97]);
  }
  const zc=large?54:36.2;
  rod([-2.5,D,zc],[-2.5,F+2,zc],.55,grey);
  rod([-2.5,F+2,zc],[-1.75,F+5.27,zc+1],.42,shade);
  rod([-1.75,F+5.27,zc+1],[2.43,F+3.3,zc+1.5],.33,grey);
  rod([2.43,F+3.3,zc+1.5],[2.43,F+1.48,zc+1.5],.052,dark);
  box(yellow,2.43,F+1.48,zc+1.5,.38,.47,.33);
}

// Articulated parts live outside the swappable Blender hull, so a deferred
// GLB request cannot reset an opening door or restore offloaded cargo.
export function transportParts(T,group,builder,paint,large){
  const D=large?2.6:1.17;
  const add=(name,x,y,z,draw,parent=group)=>{
    const g=builder();draw(g);
    const part=new T.Mesh(g.build(),paint);part.name=name;part.position.set(x,y,z);parent.add(part);return part;
  };
  const doors=large?[]:both.map(s=>add('bow-door',s*3.8,D,-37,({quad,tube})=>{
    for(let i=0;i<6;i++){
      const point=(j,y)=>[-s*j*3.8/6,y,-3*Math.sin(j*Math.PI/12)];
      quad(grey,point(i,0),point(i+1,0),point(i+1,10.03),point(i,10.03));
      const cap=j=>point(j,10).map((v,k)=>k===2?v+.059:v);
      tube(rim,cap(i),cap(i+1),.055);
    }
    tube(shade,[0,0,0],[0,10,0],.109);
  }));
  const road=(length,width)=>({box,tube})=>{
    box(steel,0,0,-length/2,width,.25,length);
    for(let z=-.22;z>-length;z-=.41)box(rim,0,.125,z,width-.2,.05,.086);
    for(const s of both){
      box(yellow,s*(width/2-.13),.175,-length/2,.24,.2,length);
      for(let i=0;i<3;i++){
        const x=s*(i+.5)*width/6;
        box(shade,x,-.21,-length/2,.12,.21,length);
        box(grey,x,-.315,-length/2,.18,.042,length);
      }
      tube(steel,[s*(width/2-.6),0,-.06],[s*(width/2-.18),0,-.06],.23,9);
      for(let i=0;i<4;i++){
        tube(rim,[s*(width*.385),-.246,-length*(i+.09)/4],
          [s*(width*.465),-.246,-length*(i+.81)/4],.075);
      }
    }
    for(let j=0;j<5;j++)box(grey,0,-.212,-length*(.024+j*.237),width-.12,.172,.134);
  };
  const ramps=large?[-47,50].map((z,i)=>{
    const p=add('starboard-ramp',i?11.05:9.31,D,z,road(i?7.71:9.52,i?7.98:6.24));
    p.rotation.order='YXZ';p.rotation.y=-Math.PI/2+Math.atan(i?-.37/8:1.86/6);return p;
  }):[add('bow-ramp',0,D,-36,road(7.12,6.24))];
  const flap=large?null:add('extension',0,0,-7.12,road(6.1,6.24),ramps[0]);
  const loads=[];
  for(const s of both){
    for(let i=0;i<(large?6:4);i++)loads.push(add('cargo',s*(large?7.57:5.38),D,7-i*6.46,({box})=>{
      const c=[0x7b625a,0x4d777d,0x718695][(i+(s>0?1:0))%3];
      box(c,0,1.29,0,2.44,2.57,6.06);
      for(const a of both){
        for(let j=-2.81;j<3;j+=.39)box(c,a*1.219,1.29,j,.105,2.48,.1);
        box(rim,a*.69,1.29,-3.041,.07,2.44,.04);
      }
    }));
    loads.push(add('truck',s*1.56,D,large?-20:-13,({box,tube})=>{
      box(shade,0,.86,0,2.44,.51,6.12);
      box(ivory,0,1.72,-2.12,2.36,1.83,1.87);
      box(glass,0,2.06,-3.08,2.14,.77,.09);
      box(0x747960,0,2,.98,2.3,1.98,4.02);
      for(const z of [-2.19,1.57,2.33])for(const side of both)tube(dark,[side,.47,z],[side*1.32,.47,z],.48,9);
    }));
  }
  const unit=n=>Math.min(1,Math.max(0,Number.isFinite(n)?n:0));
  group.userData.stroke=b=>{
    const t=unit(b.ramp),cargo=unit(b.unloaded);
    if(large)for(const p of ramps)p.rotation.x=1.64-t*1.59;
    else{
      doors.forEach((p,i)=>p.rotation.y=-both[i]*1.69*unit(t/.35));
      ramps[0].rotation.x=1.7-1.576*unit((t-.35)/.65);
      flap.rotation.x=3.03*(1-unit((t-.6)/.4));
    }
    loads.forEach((p,i)=>p.visible=i<Math.round((1-cargo)*loads.length));
  };
  group.userData.stroke({});
}
