// Generic gearless container ships. The 24-row variant shares the twin
// island detailing but keeps the ISO container dimensions in metres.
export function ultraContainer(g,far=false){
  const sx=61.3/51,sz=400/364;
  const height=y=>y<0?y*1.205:y<13.7?y*16.5/13.7:16.5+(y-13.7)*1.1;
  const point=([x,y,z])=>[x*sx,height(y),z*sz];
  containerShip({
    hull:(st,bands,deck)=>g.hull(st.map(([z,w,h,r=0])=>[z*sz,w*sx,height(h),r*sz]),bands,deck,-16.5),
    loft:(x,rows)=>g.loft(x*sx,rows.map(([y,z,w,l,r,c])=>[height(y),z*sz,w*sx,l*sz,r*sz,c])),
    box:(c,x,y,z,w,h,d)=>g.box(c,...point([x,y,z]),w*sx,h*1.1,d*sz),
    tube:(c,a,b,r,n)=>g.tube(c,point(a),point(b),r*1.1,n),
    quad:g.quad,stow:g
  },far,true);
}
export function containerShip({quad,box,hull,loft,tube,stow},far=false,large=false,coastal=false){
  const ultra=!!stow;
  const slate=0x466278,charcoal=0x263845,silver=0xb9c7cb;
  const steel=0x71818a,navy=ultra?0x315c6a:large?slate:coastal?0x256869:0x245e86,boot=0x172832,red=0x9a402f,deck=coastal?0x388172:0x65776f;
  const enamel=0xf1f0e5,shaded=0xb6c2c2,deep=0x142a36,glass=0x234455,orange=0xea6b22;
  const sides=[-1,1];
  const line=(a,b,r=.058,c=enamel,n=5)=>tube(c,a,b,r,n);
  const mast=(x,y,z,h,r,c=enamel)=>line([x,y,z],[x,y+h,z],r,c,8);
  // Fine flared entry, bulb, raised forecastle, long parallel body, raked transom.
  const st=[[-100,.14,11.7,6.5],[-97,4.2,11.6,6],[-93,7.65,11.5,5],
    [-87,10.72,11.3,3.5],[-81,12.49,11.2,2.2],[-80.9,12.5,9.3,2.2],
    [-71,14.55,9.3,1],[-58,15.68,9.3],[-42,16,9.3],[58,16,9.3],
    [78,15.95,9.3,-1],[92,15.48,9.3,-3],[98,14.71,9.3,-4],[100,13.5,9.3,-4.75]];
  if(ultra)st.splice(4,2,[-86,11.08,11.2,3.23],[-85.9,11.1,9.3,3.23]);
  if(large)for(const p of st){p[0]*=1.82;p[1]*=51/32;p[2]+=4.4;if(p[3])p[3]*=1.82;}
  hull(st,[[ultra?-1:-.8,.64],[-.04,.96,red],[.08,.98,red],[.103,.984,boot],[.9,1,navy],
    [.965,1,large?charcoal:0x23465a],[.99,1,large?silver:0xd5d6c3],[1,1,steel]],deck);
  if(large)loft(0,[[-7,-168,7,14,2,red],[-3,-171,7,15,3,red],[-.1,-166,5,12,2,red]]);
  else loft(0,[[-5,-92,4,9,1,red],[-2.3,-93.5,5,10,2,red],[-.05,-91,3,6,1,red]]);
  // Hatches carry up to 12, 20 or 24 standard-width rows. Each exposed roof and
  // corrugated side is drawn once. Internal faces are omitted for traffic.
  const palette=[0xd65b42,0x339ca4,0xcb8959,0x508eb3,0x34a187,0xc95340,0xe1e1d7,
    0xe27542,0xd24e3b,0x3f96bd,0xd7cc9d,0x618893,0x56a6af,0xebede5,0xcd4b40,0xe5ae43];
  const tone=(c,k)=>Math.min(255,(c>>16)*k)<<16|Math.min(255,((c>>8)&255)*k)<<8|Math.min(255,(c&255)*k)|0;
  const skin=(col,point,a,b,u,v)=>quad(col,point(a,u),point(b,u),point(b,v),point(a,v));
  const tiers=ultra?[4,6,6,7,7,8,8,8,9,10,10,11,11,10,10,11,10,11,10,9,9,8,9,8,7]:
    large?[5,6,7,7,8,8,8,8,9,9,9,8,8,9,9,8,9,8,8,7,7,6,5]:[3,4,4,4,5,5,5,5,4,4,4,3];
  const dy=ultra?7.2:large?4.4:0,base=stow?.box??box;
  for(let j=0;j<tiers.length;j++){
    const z=ultra?(j<8?-164+j*12.85:j<21?-45+(j-8)*13.15:147+(j-21)*12.85):
      large?(j<7?-146+j*12.85:j<19?-37+j*12.85-7*12.85:133+12.85*(j-19)):j<10?-73+j*12.85:77.45+12.88*(j-10);
    const n=ultra?([14,18,20,22,22,22][j]??(j>=23?22:24)):
      large?([16,16,18,18][j]??(j>=21?18:20)):j===0?10:12,span=n*2.49;
    base(boot,0,9.86+dy,z,span,1.12,12.5);
    base(steel,0,10.52+dy,z,span+.12,.2,12.54);
    const count=i=>i<0||i>=n?0:tiers[j]-Number((i===0||i===n-1)&&j%3!==0)-Number((j*11+i*7)%17===9);
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*2.49;
      const num=count(i);
      for(let k=0;k<num;k++){
        const c=palette[((j+53)*773+(k+47)*139+i*31+j*i*11+k*j*3+i*k*39+(i>>1)*17)%palette.length];
        const y=10.62+dy+2.641*k;
        const roof=(u,v)=>[x+u,y+2.591,z+v];
        if(k===num-1){
          skin(tone(c,1.13),roof,-1.219,1.219,-6.096,6.096);
          if(!far){
            const rib=(u,v)=>[x+u,y+2.606,z+v];
            for(let m=-5.65;m<=5.7;m+=ultra?1.5:large&&j>6?.84:.39)skin(tone(c,.92),rib,-1.04,1.04,m,m+.09);
            for(const t of sides)skin(tone(c,1.26),rib,t*1.15,t*1.205,-6.05,6.05);
          }
        }
        for(const s of sides){
          if(count(i+s)<=k){
            const side=(u,v)=>[x+s*1.219,y+v,z+u];
            skin(c,side,-6.096,6.096,0,2.591);
            if(!far){
              const rib=(u,v)=>[x+s*1.236,y+v,z+u];
              for(let m=-5.78;m<5.8;m+=ultra?.91:large?.54:.34)skin(tone(c,.77),rib,m,m+.1,.12,2.473);
              skin(tone(c,1.15),rib,-6.096,6.096,2.48,2.582);
              skin(0xd4d1b6,rib,4.52,5.7,1.59,2.12);
            }
          }
          const nearEnd=s>0?(ultra?(j===7||j===20||j===24):large?(j===6||j===18||j===22):(j===9||j===11))||tiers[j+1]<=k:
            j===0||(ultra?(j===8||j===21):large?(j===7||j===19):j===10)||tiers[j-1]<=k;
          if(!nearEnd&&k<num-1&&i!==0&&i!==n-1)continue;
          const end=(u,v)=>[x+u,y+v,z+s*6.096];
          skin(c,end,-1.219,1.219,0,2.591);
          if(!far&&(nearEnd||k===num-1)){
            const trim=(u,v)=>[x+u,y+v,z+s*6.114];
            skin(tone(c,.59),trim,-.025,.025,0,2.59);
            for(const u of (ultra&&j>0&&j<24?[-.26,.26]:[-.97,-.26,.26,.97]))skin(0x888e86,trim,u-.027,u+.027,.06,2.52);
            skin(0xd6d6bb,trim,.46,.89,1.75,2.35);
            skin(0xc3924a,trim,-.8,-.56,1.14,1.42);
          }
        }
      }
    }
  }
  if(large){
    // Forward accommodation island and separate aft machinery casing.
    box(enamel,0,27.63,-53.38,32.8,27.86,13.6);
    box(enamel,0,28.21,-54.53,40.71,25.26,9.84);
    for(let j=0;j<9;j++){
      const y=14.5+3.05*j;
      box(shaded,0,y,-54.53,41.25,.28,10.32);
      if(!far)for(const s of sides){
        for(let k=0;k<10;k++)box(glass,s*(.9+k*1.51),y+1.72,-60.27,1.02,.94,.22);
        for(let k=0;k<4;k++)box(glass,s*20.4,y+1.72,-57.61+k*2,.18,1.02,1.04);
        box(shaded,s*16.51,y+1.36,-48,.32,2.75,3.1);
        box(deep,s*16.75,y+1.57,-47.75,.23,1.99,1.23);
      }
    }
    loft(0,[[41,-55,49.9,11.7,1.95,enamel],[42.65,-55,50.12,11.81,1.97,enamel],
      [44.76,-55.17,50.41,12.44,2.04,glass],[45.04,-55.17,50.97,12.62,2.13,boot],
      [45.64,-55.17,50.98,12.7,2.15,enamel]]);
    box(deck,0,45.65,-55,46.45,.08,12.04);
    loft(0,[[13.7,119.4,27,15,1.6,enamel],[35.44,119.4,26.7,15,1.5,enamel],
      [41.75,119.4,18.5,14.7,1.36,enamel],[49.4,120.12,17.1,13.77,1.28,charcoal],
      [51.5,120.72,16.74,13.91,1.22,boot]]);
    mast(0,45.67,-54.6,12,.43);
    mast(0,57.62,-54.6,3.1,.11);
    mast(0,15.9,-164.15,21.85,.31);
    box(enamel,0,33.48,-164.15,6,.21,.62);
    for(const y of [48.1,51.6,55.48]){
      box(enamel,0,y,-54.6,62-y,.26,.85);
      box(steel,0,y+.76,-54.76,3.6,.24,.39);
    }
    for(const s of sides){
      mast(2.64*s,51.47,120,1.82,2.03,boot);
      mast(s*14.2,45.61,-54.7,1.7,.26);
      mast(s*14.2,47.1,-54.7,2.14,1.21);
      line([7*s,16,-161.51],[0,30.21,-164.15],.22);
      line([s*19,34,-55],[s*24.45,41.21,-55],.44);
      loft(s*21.88,[[25,-54.8,2.89,7,.9,orange],[26.8,-54.8,4.47,9.95,1.25,orange],
         [28.38,-54.8,3.51,8.54,.85,orange],[29.35,-54.8,2.2,6.94,.69,orange]]);
      box(deep,s*24.04,27.1,-54.86,.14,.61,4.73);
      for(const z of [-58,-51.5])line([s*20.11,23.61,z],[s*22.87,30.52,z],.29);
      if(!far){
        line([s*17,45.6,-54.5],[0,56.22,-54.6],.047,steel);
        for(let i=0;i<14;i++)line([s*(.08+i*1.71),42.65,-60.97],[s*(.08+i*1.71),44.83,-61.48],.11);
        for(let i=0;i<6;i++)line([s*25.1,42.65,-58.91+i*1.53],[s*25.28,44.83,-58.91+i*1.53],.13);
        for(let i=0;i<7;i++)box(glass,s*(.82+i*3.31),43.9,-48.88,2.81,1.69,.21);
        for(let i=0;i<6;i++)box(steel,s*13.43,32.28+.4*i,119.4,.23,.23,9.29);
        for(const z of [114,117,123,126])line([s*13.4,16,z],[s*13.4,36,z],.17,shaded);
        for(let j=1;j<st.length;j++){
          const [z,w,h]=st[j-1],[z2,w2,h2]=st[j];
          const p=(t,v)=>[s*(w+t*(w2-w)-.12),h+(h2-h)*t+v,z+t*(z2-z)];
          line(p(0,1.09),p(1,1.09),.059);
          for(let k=0;k<z2-z;k+=4.7)line(p(k/(z2-z),0),p(k/(z2-z),1.09),.047);
        }
      }
    }
    return;
  }
  // Navigation deck. The bridge eye is forward of the glass at z=54.5.
  box(enamel,0,18.74,62.2,19.8,18.88,13.15);
  for(let j=0;j<6;j++){
    const y=10.3+3.04*j;
    box(shaded,0,y-.72,62.2,20.5,.22,13.94);
    for(const s of sides){
      box(steel,s*10.12,y-1.01,62.2,.3,.42,13.7);
      if(!far){
        for(let k=0;k<5;k++)box(glass,s*9.94,y+1,57.05+k*2.5,.09,1.01,1.13);
        for(let k=0;k<6;k++)box(glass,s*(.9+k*1.49),y+1,55.58,.82,.99,.13);
        box(boot,s*7,y+.98,68.82,2.54,.84,.13);
        if(j>2)line([s*10.23,y-.14,55.36],[s*10.23,y-.14,69.11],.053);
      }
    }
  }
  loft(0,[[27.43,60.18,31.24,9.7,1.43,enamel],[28.61,60.18,31.35,9.74,1.42,enamel],
    [28.85,60.18,31.38,9.74,1.41,steel],[30.86,60.12,31.67,10.35,1.55,glass],
    [31.04,60.12,31.77,10.6,1.5,deep],[31.69,60.12,31.92,10.73,1.5,enamel]]);
  box(deck,0,31.7,60.12,28.71,.08,10.15);
  for(const s of sides){
    line([s*9.6,22,60.4],[s*15.15,27.76,60.4],.26);
    if(!far){
      for(let i=0;i<10;i++)line([s*(.14+i*1.48),28.78,55.22],[s*(.14+i*1.48),30.97,54.86],.079);
      for(let i=0;i<5;i++)line([s*15.67,28.85,56.98+i*1.54],[s*15.9,30.9,56.98+i*1.54],.07);
      for(let i=0;i<4;i++)box(glass,s*(2.4+3*i),29.84,65.41,2.6,1.64,.14);
      mast(s*12,31.7,61,5.4,.045);
      mast(s*8,31.7,60,2,.11);
      mast(s*8,33.56,60,1.3,.95);
      for(const x of [5,11])line([0,40,60],[s*x,31.7,60],.033,steel);
      for(const z of [8,16,24]){
        box(enamel,s*16.04,1.62,z,.09,.08,1.73);
        line([s*16.05,1.08,z],[s*16.05,2.23,z],.06);
      }
    }
    // Enclosed lifeboat and davits
    loft(12.55*s,[[15.9,64,2.3,6.2,.85,orange],[17.4,64,3.5,8.7,1,orange],
      [18.42,64,3.26,8.25,1,orange],[19.3,64,2.1,6,.87,orange]]);
    for(const z of [61.2,66.8])line([s*10.12,14,z],[s*12.82,20.4,z],.23);
    box(glass,14.21*s,17.95,63.2,.17,.44,2.89);
  }
  // Paired exhaust uptakes and radar mast.
  if(coastal){
    // Raked casing, dark uptake cap and a braced signal mast. No operator marks.
    loft(0,[[26.2,67,8.9,5.64,1.11,enamel],[31.42,67,8.81,5.65,1.11,enamel],
      [35.74,67.83,8.32,4.45,1.02,0xbd8340],[37,68.04,8.13,4.24,1,boot]]);
    for(const s of sides){
      mast(1.9*s,36.98,68,1.3,1.07,boot);
      line([3.69*s,31.66,62.95],[0,39.96,60],.18);
      if(!far){
        for(let j=0;j<4;j++)box(steel,4.46*s,29.1+j*.5,67,.15,.24,2.96);
        for(const y of [27.76,28.31])line([10.21*s,y,65.7],[14.25*s,y,64.93],.075);
        box(shaded,13.66*s,31.95,61.52,1.73,.49,2.66);
        for(let j=0;j<8;j++)box(enamel,1.69*s,31.94,56.3+j*1.24,.18,.44,.18);
      }
    }
  }else{
    loft(0,[[26.2,67.22,8.1,5.73,.86,enamel],[31.31,67.31,7.22,5.42,.8,enamel],
      [34.67,67.68,6.82,5.15,.68,red],[35.26,67.8,6.7,5.12,.66,enamel],[36.54,68,6.54,4.7,.64,boot]]);
    for(const s of sides)mast(1.51*s,36.5,68,1.05,1,boot);
  }
  mast(0,31.7,60,11,.29);
  for(const y of [34.5,37.52,40.7]){
    box(enamel,0,y,60,43.5-y,.19,.69);
    box(shaded,0,y+.57,59.85,3.04,.32,.44);
  }
  mast(0,42.67,60,2.24,.083,steel);
  mast(0,11.29,-91,14.5,.21);
  for(const s of sides)line([4.55*s,11.4,-89],[0,21.27,-91],.147);
  box(enamel,0,22.61,-91,5,.17,.65);
  if(far)return;
  for(const s of sides){
    for(let j=1;j<st.length;j++){
      const [z,w,h]=st[j-1],[z2,w2,h2]=st[j];
      const at=(t,v)=>[s*(w+t*(w2-w)-.09),h+(h2-h)*t+v,z+t*(z2-z)];
      line(at(0,1.05),at(1,1.05),.049);
      for(let k=0;k<z2-z;k+=2.78)line(at(k/(z2-z),0),at(k/(z2-z),1.05),.045);
    }
    for(const z of [-89,-85,98]){
      box(steel,s*5.1,11.54-(z>0?2:0),z,2.2,.69,1.65);
      mast(s*5.1,11.66-(z>0?2:0),z,1.32,.61,deep);
    }
    for(let j=0;j<9;j++){
      const z=-66.58+j*12.85;
      box(steel,0,11.34,z,29,.19,.45);
      for(let i=0;i<6;i++)line([s*(i*2.49+.3),10.45,z],[s*(i*2.49+2.11),15.8,z],.044,shaded);
    }
  }
}
