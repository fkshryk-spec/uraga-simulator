// Original full-deck escort. Metres above the water, bow toward negative Z.
// The deck outline, stations, fittings and heights are visual approximations.
// The shorter hull shares the framing and fittings, with its own inboard
// lifts, flight spots, stern and island. Positions and topside heights
// are estimated, including deck height relative to the game waterline.
export function escort197(g){
  const sx=33/38,sz=197/248;
  const point=([x,y,z])=>[x*sx,y,z*sz];
  fullDeck({
    box:(c,x,y,z,w,h,l)=>g.box(c,x*sx,y,z*sz,w*sx,h,l*sz),
    loft:(x,rings)=>g.loft(x*sx,rings.map(([y,z,w,l,b,c])=>[y,z*sz,w*sx,l*sz,b*sz,c])),
    hull:(sections,bands,c)=>g.hull(sections.map(([z,w,h,r=0])=>[z*sz,w*sx,h,r*sz]),bands,c),
    tri:(c,...p)=>g.tri(c,...p.map(point)),quad:(c,...p)=>g.quad(c,...p.map(point)),
    tube:(c,a,b,r,n)=>g.tube(c,point(a),point(b),r*sx,n)
  },true);
}
export function escort248(g){fullDeck(g,false);}
function fullDeck({box,loft,hull,tri,quad,tube},short){
  const deck=14.5, both=[-1,1], turn=Math.PI*2;
  const skin=0x818b93, grey=0x969fa6, light=0xaab3b9, steel=0x66737d;
  const shade=0x46545e, deep=0x243039, black=0x192229, glass=0x192f3f;
  const asphalt=0x4a535b, edge=0x58626a, paint=0xd7dcd9, pale=0xb1b9bb;
  const cream=0xe2e3de, yellow=0xe2b548, red=0xc45e40;
  const pipe=(a,b,r=.055,c=grey,n=4)=>tube(c,a,b,r,n);
  const post=(x,y,z,h,r,c=grey,n=8)=>pipe([x,y,z],[x,y+h,z],r,c,n);
  const panel=(c,x,y,z,w,d)=>quad(c,[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    [x+w/2,y,z+d/2],[x-w/2,y,z+d/2]);
  function rail(x,z,u,v,y,height=.9){
    const n=Math.ceil(Math.hypot(u-x,v-z)/3);
    for(const k of [.47,1])pipe([x,y+k*height,z],[u,y+k*height,v],.035,light);
    for(let i=0;i<=n;i++)box(grey,x+(u-x)*i/n,y+.5*height,z+(v-z)*i/n,.075,height,.075);
  }
  function dome(x,y,z,r){
    post(x,y-.28*r,z,.46*r,r*.8,steel,12);
    let last;
    for(const [dy,rad] of [[0,.84],[.45,1],[.88,.95],[1.3,.7],[1.53,.38],[1.62,.04]]){
      const ring=Array.from({length:12},(_,k)=>[x+r*rad*Math.cos(k*turn/12),y+r*dy,z+r*rad*Math.sin(k*turn/12)]);
      if(last)for(let j=0;j<12;j++)quad(cream,last[j],last[(j+1)%12],ring[(j+1)%12],ring[j]);
      last=ring;
    }
  }
  // Raked stem, full midbody and a broad, flat transom.
  hull([[-123.7,.08,12,9.1],[-119,2.5,12,7.6],[-110,5.8,12,5.4],
    [-95,9.24,12,3.2],[-80,11.85,12,1.5],[-55,14.2,12],[-34,14.8,12],
    [54,14.8,12],[83,14.55,12],[105,14.2,12,-.5],[116,13.9,12,-1.4],
    [122.4,13.65,12]],[
    [short?-7/12:-7.1/12,.62],[-.05,.87,0x68383a],[.082,.9,black],[.27,.93,0x737f89],
    [.69,1,skin],[.98,.977,skin],[1,.977,steel]],shade);
  // Flight deck sections give the port and starboard edges independently,
  // including the aft side lift and the cutaway at the bow.
  const rim=short?[[-124,-3.8,9.7],[-116,-10.3,15],[-107,-17.7,17.1],[-80,-18.2,18.2],
    [113,-18.2,18.2],[120,-17,17],[124,-13.5,13.5]]:[[-124,-5.6,5.6],[-118,-8.5,8.5],[-102,-14,13.6],[-88,-17.8,17.8],
    [-80,-18.2,18.2],[40,-18.2,18.2],[42,-18.2,17],[48,-18.2,17],
    [48,-18.2,19],[69,-18.2,19],[69,-18.2,17],[76,-18.2,17],[79,-18.2,18.2],
    [113,-18.2,18.2],[120,-17,17],[124,-13.5,13.5]];
  function stripe(c,x,z,u,v,w=.25,y=deck+.055){
    const t=w*.5/Math.hypot(u-x,v-z),a=(v-z)*t,b=(x-u)*t;
    quad(c,[x-a,y,z-b],[x+a,y,z+b],[u+a,y,v+b],[u-a,y,v-b]);
  }
  for(let j=1;j<rim.length;j++){
    const a=rim[j-1],b=rim[j],dz=b[0]-a[0];
    const p=(s,k,y,offset=0)=>[s[k]+(k===1?offset:-offset),y,s[0]];
    if(dz){
      quad(asphalt,p(a,1,deck),p(a,2,deck),p(b,2,deck),p(b,1,deck));
      quad(shade,p(a,1,12),p(a,2,12),p(b,2,12),p(b,1,12));
    }
    for(const k of [1,2]){
      if(!dz && a[k]===b[k])continue;
      quad(steel,p(a,k,12),p(b,k,12),p(b,k,14.15),p(a,k,14.15));
      quad(grey,p(a,k,14.15),p(b,k,14.15),p(b,k,deck),p(a,k,deck));
      if(!dz)continue;
      const d=k===1?1:-1;
      stripe(pale,a[k]+d*.52,Math.max(-123.5,a[0]),b[k]+d*.52,Math.min(123.5,b[0]),.16);
      if(a[k]===19)continue;
      const outer=(s)=>[s[k]-d*.73,deck-.19,Math.max(-123.92,Math.min(123.92,s[0]))];
      pipe(outer(a),outer(b),.07,light);
      const spans=Math.ceil(dz/3.2);
      for(let i=0;i<spans;i++){
        const x=a[k]+(b[k]-a[k])*i/spans, z=Math.max(-123.92,a[0]+dz*i/spans);
        pipe([x,deck-.55,z],[x-d*.73,deck-.19,z],.067,grey);
      }
    }
  }
  for(const [z,l,r] of [rim[0],rim.at(-1)]){
    box(grey,(l+r)*.5,13.25,z-Math.sign(z)*.04,r-l,2.5,.08);
    stripe(pale,l+.5,z-Math.sign(z)*.5,r-.5,z-Math.sign(z)*.5,.16);
  }
  for(const s of both){
    // Sloped sponsons, open galleries, service recesses and liferaft racks.
    for(const [a,b,w,u] of [[-116,-96,4,9.5],[-96,-78,9.5,12.1],[-78,-52,12.1,14.25],[-52,40,14.25,14.25],[40,42,14.25,14.25],[42,76,14.25,14.16],[76,79,14.16,14.13],[79,113,14.13,13.7]]){
      const over=z=>s*Math.min(s>0&&z>=42&&z<=76?16.97:18.13,9.3+(z+116)*.31);
      quad(steel,[s*w,7.95,a],[s*u,7.95,b],[over(b),12,b],[over(a),12,a]);
      const n=Math.ceil((b-a)/6.6);
      for(let k=0;k<n;k++){
        const z=a+(b-a)*k/n, x=over(z);
        if(!short&&s>0&&z>41&&z<79)continue;
        tri(skin,[s*(w+(u-w)*k/n),7.9,z],[x,12.1,z],[x-s*2.96,12.1,z]);
      }
    }
    for(const [z,len] of [[-66,17],[-31,19],[7,21],[33,10],[88,21],[106,8]]){
      box(deep,s*18.22,13.09,z,.05,1.68,len);
      box(light,s*18.48,12.18,z,.75,.21,len+.27);
      for(let k=0;k<=len;k+=3.2)box(grey,s*18.32,13.07,z-len/2+k,.28,1.72,.18);
      rail(s*18.77,z-len*.5,s*18.77,z+len*.5,12.27,.78);
    }
    for(const z of [-54,-47,-17,-9,22,82,101]){
      box(shade,s*18.38,12.2,z,.88,.23,5.64);
      for(let k=-2;k<=2;k++){
        const v=z+1.08*k;
        pipe([s*18.18,12.75,v],[s*18.91,12.75,v],.405,pale,8);
        pipe([s*18.45,12.75,v],[s*18.55,12.75,v],.42,steel,8);
      }
    }
    // Boat bays below the gallery and dark mooring apertures.
    for(const z of [-34,9,41]){
      box(deep,s*14.87,6.15,z,.2,3.92,15);
      box(steel,s*15.27,4.22,z,1.2,.23,15.45);
      for(const k of [-6,5.6])box(grey,s*15.32,6.36,z+k,.32,4.12,.37);
      box(skin,s*15.15,5.32,z,1.28,.62,8.95);
      box(shade,s*15.21,5.65,z,1.43,.31,9.38);
      box(light,s*15.31,6.13,z+.47,1,.79,2.37);
    }
    for(const z of [-65,-45,-4,24,61,72]){
      const x=s*(z===-65?13.48:14.88);
      box(shade,x,7.32,z,.16,1.27,2.52);
      box(black,x+s*.12,7.32,z,.13,.89,2.11);
    }
    for(const z of [-80,-42,23,74,109]){
      box(skin,s*18.44,13.2,z,.72,1.45,1.5);
      post(s*18.63,13.8,z,2.53,.087,light);
      post(s*18.63,16.32,z,.18,.125,cream);
    }
    box(deep,s*8.74,8.36,122.48,6.76,2.13,.17);
    for(const x of [6.25,8.68,11.11])box(skin,s*x,8.36,122.65,.32,2.32,.38);
    box(steel,s*8.74,7.18,122.63,6.98,.22,.69);
    rail(s*5.36,122.92,s*12.16,122.92,7.28,.74);
    box(shade,s*10.4,4.14,122.53,2.62,1.06,.3);
  }
  // Front lift and side lift, landing guides and deck edge precautions.
  const lifts=short?[[1.5,-62,15.3,21.6],[.4,53,22.1,25.4]]:[[3.7,-65,14,20],[11.7,58.5,14.45,20.8]];
  for(const [x,z,w,d] of lifts){
    panel(deep,x,deck+.016,z,w,d);
    panel(edge,x,deck+.03,z,w-.42,d-.42);
    for(const s of both){
      for(let i=-4;i<=4;i++)panel(yellow,x+s*(w*.5-.44),deck+.063,z+i*2.25,.18,1.08);
      for(let i=-3;i<=3;i++)panel(yellow,x+i*2,deck+.063,z+s*(d*.5-.44),.97,.17);
    }
  }
  const guide=short?-9:-5;
  for(let z=-105;z<119;z+=5)stripe(paint,guide,z,guide,z+2.93,short?.69:.28,deck+.071);
  for(let z=-48;z<45;z+=4.6)stripe(yellow,4.71,z,4.71,z+2.68,.19);
  for(const z of short?[-88,-30,13,86]:[-89,-33,4,41,92]){
    const x=short?-6.8:-5;
    if(short){
      stripe(paint,x-10.8,z,x+11.9,z,.49,deck+.09);
      stripe(paint,x-5.7,z+4.65,guide,z,.37,deck+.09);
      stripe(paint,x+1.5,z+4.65,guide,z,.37,deck+.09);
      continue;
    }
    for(let i=0;i<48;i++){
      const circle=(index,r)=>[x+r*Math.sin(index*turn/48),deck+.08,z+r*Math.cos(index*turn/48)];
      quad(paint,circle(i,7.41),circle(i,7.72),circle(i+1,7.72),circle(i+1,7.41));
    }
    stripe(paint,x-10.8,z,x+10.8,z,.33,deck+.09);
    for(const s of both){
      stripe(paint,x+s*2.42,z-2.22,x+s*2.42,z+2.22,.51,deck+.094);
      stripe(paint,x+s*9.68,z-1.45,x+s*9.68,z+1.45,.35,deck+.091);
    }
    stripe(paint,x,z-8.37,x,z+8.37,.32,deck+.086);
    for(const s of both)stripe(pale,x+s*3.23,z-8.32,x+s*5.31,z-9.38,.25);
  }
  for(let z=-91;z<=116;z+=4.5)for(let x=-15;x<16;x+=4.29){
    if(short&&lifts.some(([u,v,w,d])=>Math.abs(x-u)<w*.5&&Math.abs(z-v)<d*.5))continue;
    if((x>4&&z>-40&&z<42)||(x>2&&z>44&&z<70)||(x>-4&&z>-76&&z<-54))continue;
    panel(steel,x,deck+.024,z,.21,.21);
  }
  // Angled island with a forward bridge, a smaller aft flying control
  // gallery, two separated uptake casings, and a braced mast.
  const cx=short?11.78:12.04;
  loft(cx,[[14.45,1,11.54,77,2.16,steel],[17.8,1,10.95,76,2.06,skin],
    [20.35,1,10.18,74,1.92,grey],[20.62,1,10.35,74.3,1.95,steel]]);
  for(const s of both){
    for(let z=-32;z<=34;z+=4.8){
      const x=cx+s*5.58;
      box(shade,x,16.53,z,.12,1.94,1.14);
      box(light,x+s*.05,16.53,z,.14,1.78,.99);
      box(steel,x+s*.14,16.49,z+.22,.16,.1,.25);
    }
    for(const z of [-24,-11,3,17,27]){
      const x=cx+s*5.38;
      box(shade,x,19.07,z,.23,1.6,4.04);
      for(let i=-2;i<=2;i++)box(skin,x+s*.14,19.1+i*.285,z,.16,.115,4.1);
    }
  }
  function bridge(x,z,base,w,d,dir){
    loft(x,[[20.41,z,w-2.27,d-.57,1.26,grey],[base-.81,z,w-3.18,d-1.39,1.21,skin],
      [base-.24,z,w-.56,d-.63,1.27,grey],[base,z,w,d,1.34,light],
      [base+1.64,z,w+.17,d+.46,1.38,grey],[base+1.94,z,w+.5,d+.71,1.57,light],
      [base+2.06,z,w+.44,d+.6,1.45,shade]]);
    const front=z+dir*(d/2+.28),y=base+.86;
    for(let i=-4;i<=4;i++)box(glass,x+(w-2.76)*i/9,y,front,(w-2.76)/9-.115,1.14,.12);
    for(const s of both){
      const a=x+s*(w/2+.134),b=x+s*(w/2-1.32);
      quad(glass,[a,base+.27,front-dir*1.62],[b,base+.27,front],
        [b,base+1.45,front],[a,base+1.45,front-dir*1.62]);
      for(let j=0;j<7;j++)box(glass,a,y,z+(j-3)*(d-3.18)/7,.12,1.16,(d-3.18)/7-.14);
      box(light,a,y-1.19,z,.71,.19,d-2.92);
      rail(a,z-d*.5+1.8,a,z+d*.5-1.8,base+2.07,.73);
      for(let i=-3;i<=3;i++)box(deep,x+s*(w*.5-1.13),base-1.18,z+i*1.35,.17,.4,.65);
    }
    rail(x-w*.5+1.64,front,x+w*.5-1.64,front,base+2.07,.73);
  }
  bridge(11.47,short?-31.5:-30,27,short?13.55:12.77,13.42,-1);
  bridge(cx,32,23.64,11.62,11.52,1);
  if(short){
    // Stepped forward face above the bridge and a pair of pale panels.
    loft(cx,[[29,-32,11.42,11.5,.94,grey],[33.4,-31.5,9.84,10.2,.95,grey]]);
    for(const [x,w] of [[9.2,1.97],[12.95,2.9]]){
      quad(pale,[x-w/2,30,-37.56],[x+w/2,30,-37.56],[x+w/2,32.54,-36.88],[x-w/2,32.54,-36.88]);
    }
    post(cx,33.4,-31.25,.95,1.35,grey);dome(cx,34.25,-31.25,1.27);
    post(cx,14.46,-42,3,1.6,grey);dome(cx,17.4,-42,1.65);
    post(cx,33,-33.4,5.3,.062,steel);
    post(16.4,14.45,-94.8,1.26,1,steel);dome(16.4,15.71,-94.8,1);
  }
  for(const z of short?[-7.6,18.4]:[-6.68,17.2]){
    loft(cx,[[20.36,z,9.94,12.1,1.4,skin],[26.4,z+.7,8.17,10.73,1.08,grey],
      [28.66,z+1.37,7.42,9.94,.89,skin],[29.39,z+1.58,7.31,9.84,.84,shade],
      [29.61,z+1.61,7.36,9.9,.84,deep]]);
    for(const s of both){
      post(cx+s*1.56,29.56,z+1.68,.52,1.34,black,12);
      box(shade,cx+s*4.49,23.73,z+.2,.31,3.94,7.57);
      for(let i=0;i<9;i++)box(steel,cx+s*4.71,22+.43*i,z+.2,.24,.13,7.47);
    }
  }
  loft(cx,[[20.45,-17.63,9.82,10.51,1.55,skin],[29.15,-17.26,7.13,9.07,1.45,grey],
    [32.44,-16.9,6.09,6.85,1.23,skin],[32.7,-16.9,6.92,7.43,1.32,steel]]);
  for(const s of both){
    if(!short)dome(cx+3.95*s,29.22,-29.46,1.4);
    dome(cx+3.68*s,25.84,32.3,1.1);
    box(steel,cx+s*3.68,29.81,-17.2,.44,3.45,4.12);
    box(light,cx+s*3.94,29.86,-17.2,.16,3.1,3.73);
    for(const t of both){
      const leg=(i,q)=>[cx+s*(2.19-.43*i),32.66+i*2.91,-16.9+q*(2.1-.41*i)];
      pipe(leg(0,t),leg(4,t),.18,grey,6);
      for(let i=0;i<4;i++)pipe(leg(i,t),leg(i+1,-t),.082,steel);
    }
    for(const [y,w] of [[34,5.51],[37.45,6.46],[40.52,4.37]]){
      box(steel,cx+s*w*.5,y,-16.9,w,.23,1.33);
      pipe([cx,y-1.77,-16.9],[cx+s*w,y,-16.9],.088,grey);
      post(cx+s*(w-.23),y,-16.9,1.54,.095,grey);
      post(cx+s*(w-.23),y+1.54,-16.9,.28,.148,cream);
    }
    for(const z of [-25.3,12.25,24.91])post(cx+s*4.8,20.42,z,12.33,.065,grey);
  }
  post(cx,33.2,-16.9,15.8,.14,grey);
  post(cx,44.4,-16.9,1.2,.66,cream);
  box(steel,cx,43.5,-16.9,6.64,.19,.43);
  box(light,cx,45.9,-16.9,3.53,.18,.32);
  if(!short)dome(cx,29.15,-33.09,1.29);
  post(cx,20.56,5,5.95,1.48,grey);
  dome(cx,26.34,5,2.08);
  dome(cx,25.89,28.7,1.34);
  for(const [x,z] of [[short?6.9:0,-117.37],[11,114.6]]){
    post(x,deck,z,.67,2.07,steel,12);
    post(x,15.11,z,1.24,1.27,grey);
    post(x,16.28,z,1.41,.75,cream,12);
    dome(x,17.62,z,.75);
    box(skin,x,15.85,z+Math.sign(z)*1.04,1.94,1.55,.8);
    pipe([x,16.29,z],[x,16.64,z+Math.sign(z)*3.8],.14,shade,6);
  }
}
