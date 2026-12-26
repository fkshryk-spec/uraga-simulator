// Original generic traffic models, metres, bow towards -Z. Reference for the
// range of silhouettes and hull lengths: Japan Coast Guard, Region 3.
// https://www.kaiho.mlit.go.jp/03kanku/equip/
// These dimensions describe the mesh; AIS dimensions take precedence.
const white=0xf5f6f0,pale=0xd7e1e2,grey=0x81909a,deck=0x596b70,
  black=0x1b2630,glass=0x16384d,blue=0x103884,red=0xc34f30,orange=0xe67026;
const sides=[-1,1];

function shell({hull,quad,tube},st,k) {
  hull(st,[[-.48,.67],[.01,.87,red],[.10,.94,black],[.22,.97,pale],
    [.90,1,white],[.953,1,pale],[.982,1,grey],[1,1,white]],deck);
  for(const s of sides){
    const edge=([z,x,h],dy)=>[x*s,h+dy*k,z];
    for(let i=1;i<st.length;i++){
      const a=st[i-1],b=st[i];
      tube(pale,edge(a,.76),edge(b,.76),.046*k,4);
      const count=Math.ceil((b[0]-a[0])/(4*k));
      for(let j=0;j<count;j++){
        const q=a.map((v,n)=>v+(b[n]-v)*j/count);
        tube(grey,edge(q,0),edge(q,.76),.042*k,4);
      }
    }
    // Follow both the flare and the rake at the shoulders. Two bent navy
    // bands form the service's S motif, without identifying a specific ship.
    const mark=(z,y)=>{
      let i=1;
      while(i<st.length-1&&st[i][0]<z)i++;
      const a=st[i-1],b=st[i],f=(z-a[0])/(b[0]-a[0]);
      const x=a[1]+f*(b[1]-a[1]),h=a[2]+f*(b[2]-a[2]);
      const rake=a[3]+f*(b[3]-a[3]);
      return [s*(x*(.97+.03*(y-.22)/.68)+.054*k),y*h,z+rake*(1-y)];
    };
    for(const dz of [-1.36,1.36]){
      const point=(t,d)=>{
        const curve=.52*Math.tanh((t-.5)*9)-.42*(2*t-1);
        return mark(st[0][0]*.47+k*(dz+4.5*(.5-t)+curve+d),.22+.68*t);
      };
      for(let j=0;j<12;j++){
        const a=j/12,b=(j+1)/12;
        quad(blue,point(a,-1),point(a,1),point(b,1),point(b,-1));
      }
    }
  }
}

function wheelhouse({loft,tube,box},z,y,k){
  loft(0,[[y,z,9*k,6*k,k,pale],[y+k,z,9.6*k,6.3*k,1.2*k,white],
    [y+2.26*k,z,10.4*k,7.2*k,1.45*k,glass],[y+2.37*k,z,10.7*k,7.4*k,1.5*k,black],
    [y+2.63*k,z,10.7*k,7.4*k,1.5*k,white],[y+2.67*k,z,10.6*k,7.3*k,1.5*k,deck]]);
  for(let j=-3;j<=3;j++)
    tube(pale,[j*1.19*k,y+k,z-3.17*k],[j*1.25*k,y+2.28*k,z-3.62*k],.083*k,4);
  for(const s of sides){
    for(let j=-2;j<=2;j++)
      tube(pale,[s*4.81*k,y+k,z+.98*j*k],[s*5.22*k,y+2.28*k,z+1.07*j*k],.08*k,4);
    tube(white,[s*3.85*k,y+2.66*k,z-1.6*k],[s*3.85*k,y+3.23*k,z-1.6*k],.29*k);
    box(black,s*3.85*k,y+3.25*k,z-1.6*k,.75*k,.35*k,.51*k);
  }
}

function mast({tube,box},z,y,k){
  const rod=(a,b,r,c=pale)=>tube(c,[a[0]*k,y+a[1]*k,z+a[2]*k],[b[0]*k,y+b[1]*k,z+b[2]*k],r*k,5);
  for(const s of sides){
    for(const f of sides)rod([1.33*s,0,1.23*f],[s*.23,8.6,f*.23+.52],.145);
    for(let j=0;j<3;j++)
      rod([s*(1.25-j*.35),j*2.7,-1+.47*j],[-s*(.92-j*.35),2.7+j*2.7,-.65+.47*j],.069,grey);
    rod([s*2.47,6.5,0],[s*2.47,9.7,0],.044,black);
  }
  rod([0,7,.52],[0,12.4,.52],.095,grey);
  for(const [dy,w,dz] of [[3.15,7.8,-.8],[6.54,5.6,0],[8.65,2.9,.52]]){
    box(white,0,y+dy*k,z+dz*k,k*w,.23*k,1.18*k);
    box(black,0,y+(dy+.37)*k,z+(dz-.7)*k,1.64*k,.45*k,.51*k);
  }
  box(white,0,y+9.4*k,z+.52*k,4.04*k,.32*k,.55*k);
}

export function patrolLarge(g){
  const {box,loft,tube}=g;
  shell(g,[[-52.5,.12,7.3,6.6],[-49,2.68,6.93,5],[-43,4.69,6.5,3],
    [-33,6.19,6,1],[-25,6.93,5.77,.4],[-17,7.3,5.35,0],[11,7.3,5.1,0],
    [28,7.2,4.69,0],[44,6.97,4.6,-.4],[52.5,6.45,4.6,-1.8]],1);
  loft(0,[[4.65,0,12.67,36,1.6,pale],[7.83,0,12.37,36,1.6,white],
    [8.15,0,12.62,36.3,1.6,grey],[8.2,0,12.6,36.3,1.6,deck]]);
  loft(0,[[8.16,-5.1,10.88,22,1.4,pale],[10.65,-5.1,10.6,21.4,1.5,white],
    [10.94,-5.1,10.97,21.85,1.5,deck]]);
  box(white,0,11,-11,14.38,.35,8);
  wheelhouse(g,-11.8,11.12,1.1);
  mast(g,-3.4,10.93,1.19);
  // Raked exhaust casing with blue cap and paired uptakes.
  loft(0,[[8.17,9.3,5.95,6.2,.64,grey],[13.7,10.65,5.38,5.32,.66,white],
    [14.53,10.88,5.33,5.22,.69,blue],[15.42,11.12,5.11,5.11,.7,black]]);
  for(const s of sides){
    tube(black,[s*1.21,15.4,11.1],[s*1.21,15.91,11.2],.83);
    for(let j=0;j<13;j++)box(glass,s*6.3,6.85,-14.8+j*2.26,.18,.64,1.33);
    for(let j=0;j<8;j++)box(glass,s*5.37,9.65,-13.1+j*2.21,.18,.55,1.17);
    for(let j=0;j<3;j++)box(grey,s*2.99,9.63+j*.41,9.8,.16,.21,3.62);
    // Satellite domes, rescue boats with dark collars and davits.
    const x=3.42*s;
    tube(pale,[x,10.93,2.73],[x,12.58,2.73],.58);
    loft(x,[[12.24,2.73,2.2,2.2,.55,pale],[13.96,2.73,2.17,2.17,.55,white],
      [14.67,2.73,1.25,1.25,.36,white]]);
    for(const z of [19.55,24.75]){
      tube(white,[s*3.51,4.85,z],[s*3.51,8.92,z],.19);
      tube(white,[s*3.51,8.91,z],[s*5.56,8.61,z],.16);
      tube(black,[s*5.56,8.61,z],[s*5.56,6.42,z],.053);
    }
    loft(s*5.48,[[5.46,22.1,1.6,6,.61,pale],[6.35,22.1,2.36,7.42,.83,orange],
      [6.72,22.1,2.42,7.55,.92,black]]);
    box(orange,s*5.48,7.04,22.5,1.15,.78,2.24);
    for(let j=0;j<3;j++)tube(pale,[s*4.35,8.78,10.7+j*1.61],[s*6.02,8.78,10.7+j*1.61],.55);
    box(white,s*2.7,4.67,41,.17,.05,8);
    box(white,s*2.34,6.42,-35.7,1.53,.87,2.24);
  }
  box(white,0,4.67,41,5.47,.05,.21);
  for(let i=0;i<24;i++){
    const p=t=>[5.84*Math.sin(t*Math.PI/12),4.67,41+5.84*Math.cos(t*Math.PI/12)];
    tube(white,p(i),p(i+1),.091,4);
  }
  for(let j=-4;j<=4;j++)box(black,j*.91,7.08,-18.02,.59,.5,.09);
  tube(pale,[0,5.68,-27],[0,6.27,-27],1.81,10);
  loft(0,[[6.26,-27,3.5,3.8,.8,pale],[8.2,-27,2.65,3,.7,white]]);
  tube(grey,[0,7.64,-28],[0,8,-31.9],.11);
}

export function patrolSmall(g){
  const {box,loft,tube}=g;
  shell(g,[[-15,.065,2.96,2.97],[-13.5,1.24,2.74,2.2],[-11,2.29,2.5,1.42],
    [-8.9,2.81,2.32,.73],[-6,3.06,2.22,.29],[-3,3.25,2.1,0],[3,3.25,1.85,0],
    [9,3.12,1.67,0],[15,2.88,1.66,-.35]],.435);
  loft(0,[[1.75,0,5.24,13.45,.79,pale],[3.31,.11,5.11,12.71,.74,white],
    [3.44,.11,5.49,12.93,.84,grey]]);
  wheelhouse(g,-3.62,3.44,.515);
  mast(g,.84,3.44,.565);
  for(const s of sides){
    for(let j=0;j<6;j++)box(glass,s*2.6,2.88,-5+j*1.65,.1,.52,1.12);
    for(let j=0;j<4;j++)box(black,s*3.21,1.42,-1+j*1.97,.12,.67,.35);
    tube(white,[s*1.84,3.89,2.64],[s*1.84,3.89,4.73],.41);
    tube(pale,[s*1.87,1.7,7.3],[s*1.87,4.33,7.3],.17);
    tube(red,[s*1.87,4.33,7.3],[s*2.13,4.66,6.63],.13);
  }
  loft(0,[[1.72,10.61,1.8,4.21,.65,pale],[2.17,10.61,2.13,4.84,.8,orange],
    [2.46,10.61,2.21,4.91,.83,black]]);
  box(orange,0,2.71,10.86,.84,.55,.95);
  tube(white,[0,2.46,-10.41],[0,3.14,-10.41],.47);
  tube(grey,[0,3.11,-10.4],[0,3.38,-11.37],.119);
}
