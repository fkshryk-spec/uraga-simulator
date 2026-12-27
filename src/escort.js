// Generic 150 m class twin-screw escort. Original mesh built from public exterior views.
// 出典　海上自衛隊ホームページ https://www.mod.go.jp/msdf/equipment/ships/
// Length and beam are published dimensions. Heights and deck stations are
// visual estimates. Deck fittings are static silhouettes without functions.
export function escort({box,loft,hull,tri,quad,tube}){
  const hullGrey=0x808990, grey=0x92999e, satin=0xa3acb2, rail=0xa6afb4;
  const shadow=0x4c5862, dark=0x2b353e, black=0x182026, deck=0x56616a;
  const steel=0x6a757d, pale=0xc4cdd0, paint=0xe0e2d9, white=0xf7f7ee;
  const orange=0xdb5835, glass=0x132535, both=[-1,1];
  const TAU=2*Math.PI;
  const pipe=(a,b,r=.046,c=rail,n=4)=>tube(c,a,b,r,n);
  const post=(c,x,z,y,h,r,n=8)=>tube(c,[x,y,z],[x,y+h,z],r,n);
  const arc=(c,pt,n=24)=>{
    for(let k=0;k<n;k++){
      const a=k*TAU/n,b=(k+1)*TAU/n;
      quad(c,pt(a,0),pt(b,0),pt(b,1),pt(a,1));
    }
  };
  // Rounded white fairings, including the forward radome on its mast shelf.
  function dome(x,z,y,r,h=1.5*r,c=white){
    post(c,x,z,y,h-r*.85,r,14);
    for(let k=0;k<5;k++)arc(c,(a,j)=>{
      const t=Math.PI*(k+j)/10;
      return [x+r*Math.cos(a)*Math.cos(t),y+h-.85*r*(1-Math.sin(t)),z+r*Math.sin(a)*Math.cos(t)];
    },14);
  }
  function railing(a,b,count,h=.96,c=rail){
    const p=(u,k)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+k*h,a[2]+(b[2]-a[2])*u];
    for(const v of [.5,1])pipe(p(0,v),p(1,v),.032,c);
    for(let k=0;k<=count;k++)pipe(p(k/count,0),p(k/count,1),.039,c);
  }
  function buoy(x,y,z){
    arc(orange,(t,k)=>[x,y+(.28+.11*k)*Math.sin(t),z+(.28+.11*k)*Math.cos(t)],16);
    for(const dy of [-.33,.33])box(paint,x,y+dy,z,.045,.12,.12);
  }
  function grille(x,y,z,w,h,n=6){
    box(shadow,x,y,z,.048,h,w);
    for(let i=0;i<n;i++)box(steel,x+.035*Math.sign(x),y+(.5-(i+.5)/n)*h,z,.05,.48*h/n,w);
  }
  function door(x,y,z){
    box(shadow,x,y,z,.03,1.89,1.03);
    box(grey,x+.025*Math.sign(x),y,z,.045,1.78,.89);
    box(shadow,x+.06*Math.sign(x),y,z+.28,.08,.09,.18);
  }

  // Fine entry, pronounced stem rake, chine above the waterline, knuckle
  // and a broad stern that narrows towards the transom at the waterline.
  const st=[
    [-75.5,.08,9.38,8.3],[-73,1.19,9.1,7.25],[-69,2.95,8.7,5.96],
    [-64,4.74,8.23,4.45],[-58,6.16,7.72,2.5],[-50,7.4,7.13,1.5],
    [-43,8.1,6.71,.7],[-32,8.55,6.21,.35],[-23,8.7,5.9],
    [-10,8.7,5.64],[6,8.7,5.61],[24,8.69,5.58],[43,8.57,5.58],
    [55,8.4,5.58,-.25],[69,7.95,5.58,-1.4],[74,7.65,5.58,-2],[75.5,7,5.58,-2.8]
  ];
  hull(st,[[-.54,.64],[-.072,.91,0x693734],[.064,.943,black],[.22,.96,0x747f87],
    [.57,.983,hullGrey],[.87,1,hullGrey],[.982,1,0x848e96],[1,1,steel]],deck);
  const station=(z)=>{
    const i=Math.max(1,st.findIndex(s=>s[0]>=z));
    const a=st[i-1],b=st[i];
    return [1,2].map(k=>a[k]+(b[k]-a[k])*(z-a[0])/(b[0]-a[0]));
  };
  for(const s of both){
    for(let i=1;i<st.length;i++){
      const [za,xa,ya]=st[i-1],[zb,xb,yb]=st[i];
      const a=[s*(xa-.065),ya,za],b=[s*(xb-.065),yb,zb];
      if(za<43)railing(a,b,Math.ceil((zb-za)/2.7),1.03);
      else {
        // Canted safety net at the edges of the flight deck.
        const p=[s*Math.min(8.7,xa+.37),ya+.63,za],q=[s*Math.min(8.7,xb+.37),yb+.63,zb];
        pipe(p,q,.075,steel);pipe(a,b,.1,steel);
        for(let j=0;j<(zb-za);j+=1.1){
          const k=j/(zb-za);
          pipe(a.map((v,i)=>v+k*(b[i]-v)),p.map((v,i)=>v+k*(q[i]-v)),.042,steel);
        }
      }
      const inner=(p,w)=>[p[0]-s*w,p[1]+.03,p[2]];
      if(i>1)quad(steel,inner(a,0),inner(a,.43),inner(b,.43),inner(b,0));
    }
    // Low-contrast 110 numerals conform to both bow flares, no shadow.
    // The interpolation follows the very same waterline bands as the hull.
    const sidePoint=(z,y,bias)=>{
      const f=(y-.22)/.35;
      let i=1;
      const pos=(k,t)=>{
        const [d,x,h,r=0]=st[k];
        return [s*(x*(t===.22?.96:.983)+bias),t*h,d+r*(1-t)];
      };
      const evalAt=(k,j)=>pos(k,.22).map((v,t)=>v+(pos(k,.57)[t]-v)*j);
      while(i<st.length-1&&evalAt(i,f)[2]<z)i++;
      const a=evalAt(i-1,f),b=evalAt(i,f),u=(z-a[2])/(b[2]-a[2]);
      return a.map((v,t)=>v+(b[t]-v)*u);
    };
    { const c=0xadb6ba,o=0,b=.055;
      const point=(u,v)=>sidePoint(-61-s*(u+o)+.22*v,.56-.32*v-o*.1,b);
      for(const x of [-2.5,-.66]){
        for(let j=0;j<8;j++)quad(c,point(x,j/8),point(x+.5,j/8),point(x+.5,(j+1)/8),point(x,(j+1)/8));
      }
      arc(c,(t,k)=>point(1.78+(.61+.48*k)*Math.sin(t),.5+(.326+.174*k)*Math.cos(t)));
    }
    for(const [x,z] of [[2.3,-66.5],[3.8,-59],[6.1,-45],[7,-31],[7.5,1],[7.4,22]]){
      const y=station(z)[1];
      box(shadow,s*x,y+.045,z,.89,.13,1.9);
      for(const k of [-.43,.43]){
        post(grey,s*x,z+k,y,.69,.215);
        post(satin,s*x,z+k,y+.64,.12,.285);
      }
    }
    for(let i=0;i<6;i++)box(paint,s*7.65,.27+.23*i,71.4,.05,.055,i%2===0?.24:.15);
    // Forward deck winches and chain leads.
    const x=s*1.54;
    box(steel,x,8.13,-62.7,1.8,.47,2.15);
    post(grey,x,-62.7,8.28,.82,.6,12);
    post(satin,x,-62.7,9.08,.15,.76,12);
    post(shadow,x,-62.7,9.22,.08,.27);
    pipe([x,8.55,-63],[s*.9,9.04,-69],.124,dark,6);
    post(steel,s*.9,-69,8.74,.25,.56,12);
    post(black,s*.9,-69,8.97,.05,.37,12);
    box(grey,s*1.25,8.9,-66,.64,.58,.36);
    for(const z of [-60,-48,-39]){
      const [w,h]=station(z);
      box(grey,s*(w-.31),h+.31,z,.41,.57,1.13);
    }
  }
  post(grey,0,-74.7,9.15,3.22,.067);
  box(steel,0,6.62,-73.02,1.7,.5,.65);
  // Distinct rounded forward mount and a single raised block of closed
  // rectangular hatches aft of it. Static exterior details only.
  post(shadow,0,-51.6,6.95,.5,3.21,24);
  post(grey,0,-51.6,7.37,.59,2.83,24);
  loft(0,[[7.92,-51.6,5.73,6.04,1.24,grey],[10.13,-51.5,5.61,6.07,1.15,grey],
    [12.37,-50.85,4.99,4.79,.84,grey],[12.71,-50.77,4.49,4.41,.77,satin],
    [12.83,-50.7,3.94,4.03,.66,grey]]);
  box(steel,0,12.97,-49.67,.95,.35,.82);
  box(shadow,0,13.17,-49.67,.78,.13,.7);
  for(const s of both){
    box(steel,s*1.24,10.23,-48.504,.95,1.3,.29);
    box(satin,s*1.24,10.24,-48.33,.81,1.17,.1);
    box(dark,s*1.02,10.26,-48.254,.13,.14,.062);
    pipe([s*.48,9.21,-54.65],[s*.48,12.36,-53.28],.105,satin);
    for(let k=0;k<6;k++)box(steel,s*(1.55+.115*k),7.91,-49.03+k*.12,.075,.36,.07);
  }
  box(steel,0,11.96,-48.43,1.58,.36,.16);
  for(let k=-2;k<=2;k++)box(shadow,k*.27,11.96,-48.331,.12,.16,.071);
  for(const s of both){
    for(const dz of [-.16,.16])box(satin,s*1.74,10.23+dz*2,-48.347,.115,.22,.18);
    pipe([s*.44,12.7,-49.61],[s*.44,13.21,-49.77],.042,steel);
  }
  quad(dark,[-.43,9.25,-54.68],[.43,9.25,-54.68],[.43,12.27,-53.31],[-.43,12.27,-53.31]);
  pipe([0,10.43,-54.1],[0,10.79,-55.4],.35,shadow,12);
  pipe([0,10.79,-55.4],[0,11.83,-60.63],.144,satin,12);
  loft(0,[[6.19,-41.83,7.2,7.38,.26,grey],[8.89,-41.83,6.86,7.18,.22,grey],[9,-41.83,6.93,7.23,.21,shadow]]);
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
    const x=(i-1.5)*1.6,z=-41.83+(j-3.5)*.85;
    box(pale,x,9.045,z,1.51,.11,.783);
    box(steel,x+.61,9.12,z,.13,.07,.64);
    for(const s of both)box(grey,x-.46,9.132,z+s*.289,.26,.071,.116);
  }
  // A raised close-in mount in front of the bridge and one on the hangar.
  function capstan(z,y,dir){
    post(shadow,0,z,y,.23,1.16,12);post(grey,0,z,y+.21,1.11,.71);
    box(dark,0,y+1.44,z,1.05,.98,1.47);
    for(const s of both)box(grey,s*.57,y+1.24,z,.2,1.38,1.31);
    dome(0,z,y+1.82,.59,1.97);
    pipe([0,y+1.41,z],[0,y+1.47,z+dir*2.2],.128,dark);
  }
  loft(0,[[6.28,-33.8,9.84,9.64,.97,grey],[11.04,-33.73,8.01,7.4,.82,grey],[11.16,-33.73,8.31,7.69,.81,deck]]);
  capstan(-34.66,11.17,-1);
  for(const s of both)railing([s*3.9,11.15,-36.8],[s*3.9,11.15,-30.45],3);

  // Outward-canted wheelhouse and overhanging bridge wings.
  loft(0,[[5.44,-19,13.5,25.9,1.65,grey],[11.53,-19,12.85,24.61,1.6,grey],
    [11.7,-18.96,13.1,24.76,1.6,steel],[15.66,-19.56,11.63,21.9,1.5,grey]]);
  loft(0,[[15.57,-25.01,13.12,9.64,1.8,steel],[16.05,-25.01,13.74,9.8,1.8,grey],
    [17.64,-25.1,13.26,9.67,1.9,grey],[17.78,-25.1,13.51,9.74,1.86,steel],
    [18.75,-25.3,13.84,10.06,1.9,glass],[19.13,-25.36,14.26,10.37,1.94,grey],
    [19.31,-25.36,14.3,10.38,1.92,deck]]);
  for(let i=-4;i<=4;i++){
    pipe([i*1.096,17.7,-29.98],[i*1.12,18.82,-30.36],.076,grey);
    if(i%2===0)pipe([i*1.096+.12,17.73,-29.99],[i*1.12+.55,18.61,-30.35],.021,shadow);
  }
  post(grey,0,-25.9,19.25,1.55,.62);
  pipe([0,20.94,-25.3],[0,21.18,-26.13],.98,steel,12);
  pipe([0,21.18,-26.13],[0,21.23,-26.29],.91,white,14);
  for(const s of both){
    for(const x of [4.91,5.92,6.87])pipe([s*(x-.11),17.75,-29.96+Math.max(x-4.92,0)],[s*x,18.82,-30.37+Math.max(x-5,0)],.083,grey);
    for(const z of [-27.15,-25.77,-24.39,-23.01,-21.8])pipe([s*6.75,17.72,z],[s*6.96,18.86,z-.19],.083,satin);
    for(const [z,y,len] of [[-16.88,11.46,19.8],[-19.9,15.93,14.4]]){
      box(steel,s*6.5,y-.095,z,3.48,.21,len);
      railing([s*8.17,y,z-len/2],[s*8.17,y,z+len/2],8);
      for(let k=-2;k<=2;k++)pipe([s*5.53,y-1.44,z+len*k/5],[s*8.18,y-.12,z+len*k/5],.12,steel);
    }
    box(grey,s*7.3,16.86,-26.34,2.63,1.81,4.3);
    box(steel,s*7.4,17.83,-26.36,2.57,.16,4.4);
    box(s>0?0x27b568:0xc83b34,s*8.59,17.28,-27.42,.23,.32,1.06);
    railing([s*7.01,19.29,-28.67],[s*7.01,19.29,-22.14],4,.92);
    railing([s*4.95,19.29,-30.37],[s*7.01,19.29,-28.67],2,.92);
    door(s*6.68,8,-26);door(s*6.64,8,-17);
    for(const z of [-25,-16,-4,12,25,42])buoy(s*8.44,6.64,z);
    for(const z of [-21,-17,-13,-9])grille(s*6.48,9.35,z,1.71,1.05);
    post(steel,s*6.8,-10.2,11.45,1.58,.39);
    dome(s*6.8,-10.2,13,.74);
    for(let k=0;k<3;k++)box(shadow,s*6.09,14.38,-15+1.87*k,.61,.86,1.11);
  }
  railing([-4.95,19.29,-30.37],[4.95,19.29,-30.37],8,.9);

  // Open lattice tower with angled legs, front arrays, signal yards and rigging.
  const leg=(s,d,j)=>[s*(2.95-j*.20),15.41+2.61*j,-16.21+.23*j+d*(3.36-.222*j)];
  for(const s of both)for(const d of both){
    pipe(leg(s,d,0),leg(s,d,10),.207,steel,6);
    for(let j=0;j<=9;j++){
      const a=leg(s,d,j);
      if(s>0)pipe(a,leg(-s,d,j),.083,steel);
      if(d>0)pipe(a,leg(s,-d,j),.083,steel);
      if(s===(j%2?-1:1))pipe(a,leg(-s,d,j+1),.097,steel);
      if(d===(j%2?-1:1))pipe(a,leg(s,-d,j+1),.097,steel);
    }
  }
  post(shadow,0,-14.55,16,25.62,.33);
  for(const [y,z,w,depth] of [[22.3,-15.77,14.26,2.94],[24.57,-20.1,6.62,5.41],
    [31.84,-18.43,4.2,5.71],[38.49,-14.07,8.79,2.51],[40.4,-14.01,4.6,2.63]]){
    box(steel,0,y,z,w,.22,depth);
    for(const s of both){
      railing([s*w/2,y,z-depth/2],[s*w/2,y,z+depth/2],2);
      pipe([s*.95,y-2.28,-15.7],[s*w*.46,y,z-depth*.4],.11,steel);
    }
    railing([-w/2,y,z+depth/2],[w/2,y,z+depth/2],Math.ceil(w/2));
  }
  for(const [y,w,z] of [[29.45,14.63,-15.09],[35.16,13.37,-14.56]]){
    box(steel,0,y,z,w,.18,.55);
    for(const s of both){
      pipe([s*1.67,y-1.93,z],[s*w*.41,y,z],.084,grey);
      for(let i=0;i<4;i++){
        const x=s*(w*.48-i*.84);
        post(steel,x,z,y,i%2?.69:1,.05,4);
        post(pale,x,z,y+.92,.135,.098,4);
      }
      pipe([s*w*.48,y,z],[s*7.61,15.97,-20.44],.018,shadow);
    }
  }
  dome(0,-19.66,31.93,1.1,2.76);
  post(steel,0,-21.14,24.61,2.01,.81);
  loft(0,[[25.24,-21.16,3.55,1.44,.24,shadow],[25.76,-21.1,4.56,1.6,.31,steel],
    [27.66,-20.95,4.61,1.58,.28,steel],[28.54,-20.84,3.43,1.45,.25,steel]]);
  box(black,0,26.9,-21.88,3.81,1.92,.09);
  for(const s of both){
    box(grey,s*5.89,23.23,-15.77,1.32,1.77,1.59);
    box(shadow,s*5.89,23.23,-16.57,1.31,1.76,.12);
    box(steel,s*2.94,39.43,-14.07,1.04,1.42,1.29);
    post(pale,s*1.33,-14,40.51,1.23,.54);
  }
  post(steel,0,-18.33,35.22,1.5,.27);
  box(pale,0,36.67,-18.33,4.3,.29,.54);
  post(steel,0,-13.96,40.45,7.82,.164);
  for(let i=0;i<4;i++){
    post(steel,0,-13.96,42.3+i*1.31,.21,.36);
    box(white,.31,42.75+i*1.31,-13.94,.25,.32,.33);
  }
  post(black,0,-13.96,48.18,.18,.82,12);

  // Two broad independent uptakes with black crowns and paired whip aerials.
  for(const [z,k] of [[-4.15,1],[20.12,-1]]){
    loft(0,[[5.45,z,11.23,10.9,.81,grey],[12,z+.43,9.86,9.98,.73,grey],
      [17.87,z+.61,8.91,9.05,.63,grey],[19.72,z+.69,8.49,8.86,.59,0x242831]]);
    for(const s of both){
      for(const dz of [-1.87,1.79]){
        post(dark,s*1.81,z+.6+dz,19.56,1.35,1.46,12);
        post(black,s*1.81,z+.6+dz,20.88,.09,1.17,12);
      }
      for(const [y,l,x] of [[8,2.73,5.4],[11.1,2.72,5.16],[15.61,2.82,4.74]])grille(s*x,y,z+1.14,l,1.55);
      pipe([s*3.53,18.57,z+k*4.76],[s*3.53,28.54,z+k*7.91],.083,dark);
      box(shadow,s*3.53,18.1,z+k*4.47,1.36,.21,1.85);
    }
  }
  for(const s of both){
    const x=7.19*s;
    // Small motor launches carried in the recesses on davits.
    for(const z of [-5.35,.05]){
      pipe([s*5.29,6.17,z],[x,11.33,z],.14,steel);
      pipe([x,6.17,z+.3],[x,9.07,z],.095,steel);
      pipe([s*5.49,6.17,z+.3],[x,9.07,z],.09,steel);
      pipe([x,11.33,z],[s*8.1,11.38,z],.14,grey);
      pipe([s*8.1,11.38,z],[x,9.62,z],.042,dark);
    }
    loft(x,[[8.47,-2.7,1.41,5.8,.61,shadow],[9.29,-2.7,2.35,7.35,.86,pale],
      [9.58,-2.7,2.39,7.45,.96,grey],[9.77,-2.7,2.41,7.51,1,deck]]);
    box(pale,x,10.17,-3.9,1.11,.98,1.66);
    box(glass,x,10.25,-3.91,1.15,.39,1.69);
    pipe([x+s*1.17,9.38,-5.31],[x+s*1.17,9.38,.02],.078,shadow);
    for(const l of [-4.71,-2.83,-1.02])post(shadow,x+s*1.1,l,9.39,.32,.086);
    // Slanted sealed canisters, safety bands and underframe on both beams.
    for(const z of [7.76,8.86,10.33,11.43]){
      pipe([s*6.98,8.25,z],[s*1.63,11.79,z],.47,satin,10);
      pipe([s*7.09,8.17,z],[s*6.91,8.31,z],.48,steel,10);
      pipe([s*2.51,11.22,z],[s*2.31,11.35,z],.49,shadow,8);
      box(steel,s*5.93,7.13,z,.23,2.92,.19);
    }
    for(const z of [22.7,34.25,36.1,37.95]){
      box(steel,s*7,6.63,z,1.46,1.86,1.41);
      pipe([s*6.56,7.86,z],[s*8.14,7.88,z],.61,pale,10);
      pipe([s*7.23,7.86,z],[s*7.37,7.88,z],.64,steel,8);
    }
    for(const z of [0,1,2])pipe([s*5.42,6.76,z],[s*8.21,6.86,z],.29,steel,8);
  }

  // High aft hangar, shutter guides, deck-edge doors, ventilation grilles.
  loft(0,[[5.46,34.55,14.37,23.1,1.1,grey],[13.27,34.55,13.21,22.37,.69,grey],
    [13.47,34.55,13.55,22.48,.8,deck]]);
  loft(0,[[13.46,31.33,8.61,10.16,.8,grey],[14.74,31.46,8.4,9.93,.71,steel]]);
  capstan(41.52,13.47,1);
  post(grey,0,27.94,14.7,1.44,1.5,12);
  dome(0,27.94,16.13,1.14,1.41,grey);
  box(dark,0,9.23,46.05,9.88,7.31,.33);
  box(steel,0,9.01,46.23,9.38,6.66,.16);
  for(let i=0;i<19;i++)box(0x859098,0,5.87+i*.342,46.334,9.32,.277,.028);
  box(grey,0,12.78,46.28,10.09,.39,.72);
  box(paint,0,13.13,46.44,1.77,.25,.15);
  for(const s of both){
    railing([s*6.59,13.47,25.4],[s*6.59,13.47,44.94],10);
    railing([s*6.17,13.47,45.71],[s*1.41,13.47,45.71],3);
    dome(s*4.58,34.59,13.45,.77);
    box(shadow,s*5.62,7.07,46.09,1.12,2.47,.31);
    box(grey,s*5.62,7.1,46.24,.94,2.26,.13);
    box(orange,s*5.52,9.68,46.23,.68,.69,.24);
    box(pale,s*4.96,12.08,46.31,.17,.32,.19);
    for(let i=0;i<3;i++)grille(s*6.82,11.41,27.85+i*4.92,2.12,1.8,8);
    door(s*7.07,6.83,41.23);
    for(let i=0;i<9;i++)box(pale,s*7.73,5.67,48.1+i*2.87,.18,.12,.34);
    box(paint,s*6.83,5.621,60.72,.16,.044,27.66);
    box(steel,s*.38,5.64,53.9,.24,.039,15.14);
    box(dark,s*.38,5.67,53.9,.09,.036,15.14);
    box(orange,s*6.68,3.73,75.04,.47,.48,.15);
    for(const z of [50.63,70.74])box(paint,s*5.27,5.633,z,3.23,.05,.15);
    for(const k of [-1,1]){
      box(paint,s*3.61,5.642,60.72+k*3.61,1.65,.05,.18);
      box(paint,s*3.61,5.642,60.72+k*3.61,.18,.05,1.63);
    }
  }
  // Landing reference geometry, estimated markings rather than a decal.
  arc(paint,(t,k)=>[(5.71+k*.24)*Math.sin(t),5.693,60.72+(5.71+k*.24)*Math.cos(t)],64);
  box(paint,0,5.684,66.7,.23,.045,16.85);
  box(paint,0,5.684,60.72,13.7,.044,.16);
  box(paint,0,5.683,53.4,.19,.04,9.48);
  post(shadow,0,60.72,5.69,.055,1.34,20);
  post(steel,0,60.72,5.744,.043,1.21,20);
  for(let i=-3;i<=3;i++)box(shadow,0,5.791,60.72+i*.27,Math.sqrt(1.2-i*i*.075)*2,.015,.064);
  // Follow the sloping stern plate and leave the central painted area clear.
  const face=(x,y,offset)=>[x,y,72.7+2.8*y/5.58+offset];
  for(const [r,c,d] of [[.62,shadow,.035],[.56,hullGrey,.062]]){
    const corner=(a,b)=>face(-4.76+a*r,3.44+b*r*.92,d);
    quad(c,corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1));
  }
  for(const x of [4.07,5.32]){
    for(const [a,b,c,d,e] of [[.58,.43,grey,.05,.16],[.43,.31,steel,.16,.08],[.31,0,dark,.08,.035]]){
      arc(c,(t,k)=>{
        const r=k?b:a;
        return face(x+r*Math.cos(t),3.38+.9*r*Math.sin(t),k?e:d);
      });
    }
  }
  // Routine navigation, MOD Directive 19 (2025), arts. 11, 13 and 14.
  // No bow national flag. Ensign at the stern, also when stopped at sea.
  // Two-sided cloth on the stern staff, clear of the transom name.
  const f=(u,v)=>[-u*2.07,10.22-v*2.22-.37*u,75.36+u*2.63+.29*Math.sin(8*u+.74*v)*u];
  pipe([0,5.40,75.36],f(0,-.10),.058);
  const red=0xb73338;
  for(let i=0;i<72;i++)for(let j=0;j<48;j++){
    const u=i/72,v=j/48,x=u+.5/72-7/18,y=(v+.5/48-.5)/1.5;
    const ray=Math.cos(16*Math.atan2(y,x))>0 || x*x+y*y<1/36;
    quad(ray?red:paint,f(u,v),f(u+1/72,v),f(u+1/72,v+1/48),f(u,v+1/48));
  }
}
