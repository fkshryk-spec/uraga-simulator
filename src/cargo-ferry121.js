// Generic single-screw island freighter. Model metres, Y up, bow at -Z.
// The eye is in front of the wheelhouse windows, not inside opaque geometry.
const white=0xf3f4ec,rim=0xc3cfd2,glass=0x193846,navy=0x164481,
  red=0x9f3d35,steel=0x879ba1,dark=0x27363c,deck=0x668585,gold=0xefbc55;

export function cargoFerry121({hull,box,loft,tube}){
  const stations=[[-60.5,.09,9.85,4.6],[-58.3,2.24,9.66,3.4],[-54,4.8,9.18,1.8],
    [-48,6.58,8.64,.5],[-43,7.42,8.2],[-33,8.12,8.2],[-23,8.25,8.2],
    [32,8.25,8.2],[37,7.95,8.2],[49,7.95,8.2],[57.5,7.77,8.2],[60.5,7.17,8.2]];
  hull(stations,[[-.68,.63],[-.22,.87,red],[.087,.966,red],[.14,.982,navy],
    [.176,.986,0x5284ac],[.743,1,white],[.8,.988,white],[.982,.988,white],[1,1,rim]],deck,-5.3);

  // Parallel rails and stanchions, including the raised forecastle.
  function rail(x,y,z,u,v,w){
    const posts=Math.ceil(Math.hypot(x-u,z-w)/2.85);
    for(const h of [.46,.96])tube(h>.5?white:rim,[x,y+h,z],[u,v+h,w],.046,4);
    for(let i=0;i<=posts;i++){
      const t=i/posts;
      box(white,x+(u-x)*t,y+(v-y)*t+.48,z+(w-z)*t,.078,.96,.078);
    }
  }
  for(const s of [-1,1]){
    for(let i=1;i<stations.length;i++){
      if(s===1&&i===8)continue; // opening over the starboard quarter
      const [a,b,h]=stations[i-1],[c,d,k]=stations[i];
      rail(s*(b-.08),h,Math.max(-60.42,a),s*(d-.08),k,Math.min(60.42,c));
    }
    // Fore and aft paired mooring bitts, capstans and fairleads.
    for(const [x,z] of [[6.35,-43],[7.2,52]]){
      box(steel,s*x,8.27,z,.77,.14,1.56);
      for(const dz of [-.39,.39]){
        tube(dark,[s*x,8.32,z+dz],[s*x,8.92,z+dz],.21,8);
        tube(gold,[s*x,8.92,z+dz],[s*x,8.99,z+dz],.27,8);
      }
      tube(steel,[s*(x-2),8.2,z],[s*(x-2),8.93,z],.63,10);
      tube(dark,[s*(x-2),8.93,z],[s*(x-2),9.08,z],.72,10);
    }
    tube(dark,[s*4.21,6.1,-54],[s*5.45,6.14,-54],.62,8);
    tube(steel,[s*5.48,6.1,-54],[s*5.48,5.35,-53.56],.125);
    box(dark,s*5.47,5.4,-53.51,.23,.22,1.25);
    for(let j=0;j<9;j++)box(glass,s*8.2,7.03,-22+3.6*j,.086,.44,1.2);
    // Enclosed vehicle deck vent banks and higher coamings along open deck.
    for(const z of [15,23,30]){
      box(white,s*7.67,8.89,z,.74,1.43,3.2);
      for(let j=0;j<3;j++)box(dark,s*8.05,8.64+j*.28,z,.04,.13,2.72);
    }
    box(white,s*7.7,8.57,4.2,.38,.78,59);
    box(navy,s*7.91,8.39,4.2,.045,.25,59);
  }
  rail(-7,8.2,60.32,7,8.2,60.32);

  // One enclosed ramp folded upright, facing out to starboard only.
  box(dark,7.99,5.65,43,.14,6.54,10.7);
  box(steel,8.08,5.64,43,.105,6.15,10.06);
  for(let i=0;i<10;i++)box(rim,8.17,5.64,38.51+i,.095,6.13,.115);
  for(const y of [2.61,5.66,8.65])box(white,8.2,y,43,.1,.14,10.1);
  for(const z of [37.83,48.17]){
    box(gold,8.16,5.63,z,.13,6.57,.2);
    box(white,7.02,9.24,z,1.34,2.13,1.17);
    tube(dark,[7.4,10.26,z],[8.06,8.61,z],.104);
  }
  for(const x of [-5.62,-2.85,0,2.85,5.62])box(rim,x,8.218,19,.1,.028,61);
  // Unbranded trailers in a few lanes leave the ramp and handling area clear.
  for(const [x,z,tint] of [[-4.21,2,0xe5e4d8],[-4.21,16,0xc4d1d3],[-1.4,4,0xd1c5a3],[4.21,7,0xe2e9e7]]){
    box(dark,x,8.96,z,2.32,.32,11.95);
    box(tint,x,10.55,z,2.44,2.88,11.94);
    box(steel,x,10.53,z+6,.06,2.79,.08);
    for(const d of [-1,1]){
      for(const dz of [3.8,4.96])tube(dark,[x+d*.83,8.69,z+dz],[x+d*1.18,8.69,z+dz],.48,8);
      box(dark,x+d*.99,8.56,z-3.77,.15,.72,.18);
      box(tint,x,12.04,z+d*5.93,2.41,.12,.14);
    }
  }

  // Stepped forward living quarters and wraparound bridge glazing.
  loft(0,[[8.14,-24.4,14,28,1.8,rim],[11.29,-24.4,14,28,1.8,white],
    [11.49,-24.4,14.4,28.2,1.8,rim]]);
  loft(0,[[11.49,-25.9,12.83,21,1.5,white],[14.83,-25.9,12.83,21,1.5,white]]);
  loft(0,[[14.83,-30.34,16.2,11.9,1.25,rim],[15.03,-30.34,16.42,11.94,1.25,white]]);
  loft(0,[[15.03,-29.7,11.4,8.75,1.38,white],[15.93,-29.7,11.4,8.75,1.38,white],
    [17.29,-29.88,11.86,9.33,1.39,glass],[17.73,-29.88,12.34,9.64,1.39,white]]);
  for(let i=-4;i<=4;i++)tube(white,[i,15.92,-34.1],[i,17.31,-34.59],.082,4);
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)box(glass,s*6.42,13.33,-34+i*2.34,.056,.74,1.1);
    for(let i=0;i<9;i++)box(glass,s*7,10.04,-35.5+i*2.57,.053,.68,1.12);
    for(let i=0;i<5;i++)box(white,s*5.82,16.57,-32.65+i*1.37,.37,1.44,.12);
    rail(s*7.96,15.03,-34.92,s*7.96,15.03,-25.74);
    box(white,s*7.13,15.54,-35.18,1.6,1.02,.39);
    box(steel,s*7.13,16.11,-35.18,1.67,.13,.47);
    for(const z of [-34.6,-29,-26.3])tube(white,[s*6.26,12.1,z],[s*7.88,14.85,z],.129);
    // Covered rescue boats in davits below the bridge wings.
    const x=s*6.04;
    loft(x,[[11.53,-14.62,1.12,4.1,.5,dark],[12.27,-14.62,2.19,5.82,.84,0xe36930],
      [13.02,-14.62,1.54,4.14,.55,0xf79941],[13.11,-14.62,1.49,4.09,.55,white]]);
    for(const z of [-16.62,-12.62])tube(rim,[x,11.44,z],[x+s*1.14,13.61,z],.11);
  }
  // Split mast supports, radar bars and a low raked exhaust trunk.
  loft(-4.85,[[8.2,30.7,4.17,7.18,.61,rim],[12.03,30.7,4.17,7.18,.61,white],
    [15.96,31.9,3.69,6.54,.67,white],[16.55,32.05,3.62,6.36,.63,navy],
    [17.21,32.19,3.51,6.13,.63,dark]]);
  for(const x of [-5.69,-4.02])tube(dark,[x,17.2,32.42],[x,17.9,32.42],.61,10);
  for(const [z,y,top] of [[-51,8.9,15.4],[-29,17.73,24.37],[29,8.2,27.6]]){
    for(const s of [-1,1])tube(rim,[s*1.21,y,z],[0,top-3.1,z],.123);
    tube(white,[0,y,z],[0,top,z],.124);
    for(const h of [top-3.32,top-1.75])box(rim,0,h,z,3.56,.117,.173);
  }
  for(const s of [-1,1]){
    tube(white,[s*3.3,17.71,-30],[s*3.3,18.78,-30],.17);
    tube(white,[s*3.3,18.78,-30],[s*3.3,19.97,-30],.72,12);
  }
  box(white,0,20.76,-29.79,4.2,.33,.59);
  box(dark,0,20.39,-29.79,.7,.44,.82);
}
