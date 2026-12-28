// Generic loaded Capesize. Nine side-rolling covers, no shipboard cargo
// cranes. Fittings, paint and above-water arrangement are estimates.
export function capeBulker({hull,box,loft,tube,quad}){
  const navy=0x2d465d,oxide=0x873a2c,boot=0x1d2832,deck=0x885344,iron=0x483937;
  const lid=0xb96342,trim=0xdc9562,seam=0x793e32,steel=0x869597,rail=0xc0c2b9;
  const ivory=0xf2ecdb,glass=0x183843,green=0x38756e,black=0x222932;
  const d=24.7-18.2,sides=[-1,1];
  hull([[-146,.33,10.7,4.9],[-143,5.8,10.4,4.2],[-137,11,10.2,2.6],
    [-130,14.6,10,1.3],[-121,17.7,9.8,.4],[-120.7,17.8,d],[-111,20,d],
    [-98,21.85,d],[-84,22.5,d],[107,22.5,d],[121,22.1,d],[134,20.8,d,-1.1],
    [142,18.8,d,-1.9],[146,16.4,d,-2.5]],
    [[-2.8,.74],[-.4,.965,oxide],[.09,.985,oxide],[.18,.99,boot],
      [.95,1,navy],[1,1,iron]],deck,-18.2);

  // Hatch covers split along the centreline. The transverse tracks and
  // coaming brackets terminate on the clear side decks.
  for(let i=0;i<9;i++){
    const z=-105+i*23,w=i===0?22:27.4;
    box(iron,0,d+.77,z,w,1.54,18.7);
    for(const s of sides){
      const x=s*(w*.25+.12);
      box(lid,x,d+1.79,z,w*.5+.07,.6,18.97);
      for(const dz of [-6.3,0,6.3])box(seam,x,d+2.1,z+dz,w*.5,.035,.085);
      box(trim,x,d+2.11,z+9.36,w*.5,.055,.13);
      box(seam,s*(w*.5+.12),d+1.78,z,.19,.45,19);
      for(const dz of [-8,-4,0,4,8]){
        const a=s*w*.5;
        quad(seam,[a,d,z+dz],[a+s*.91,d,z+dz],[a+s*.3,d+1.45,z+dz],[a,d+1.45,z+dz]);
      }
      box(iron,0,d+1.47,z+s*9.59,w+9,.32,.36);
      box(trim,0,d+1.66,z+s*9.59,w+9.1,.08,.4);
      for(const dz of [-9.59,9.59])box(seam,s*(w/2+3.76),d+.68,z+dz,.38,1.36,.36);
      box(steel,s*(w/2+1.5),d+.78,z-10.9,1.5,1.55,1.16);
      box(iron,s*(w/2+1.5),d+1.57,z-10.9,1.62,.15,1.27);
    }
  }
  for(const s of sides){
    const x=s*22.06;
    for(const y of [.57,1.12])box(rail,x,d+y,12,.08,.08,192);
    for(let i=0;i<=48;i++)box(rail,x,d+.55,-84+4*i,.085,1.1,.085);
    box(steel,s*20.7,d+.53,5,.26,.24,182);
    for(let z=-80;z<=88;z+=12)box(iron,s*20.7,d+.23,z,.5,.5,.46);
    // Forecastle breakwater, paired windlasses and stern mooring drums.
    tube(iron,[0,10.2,-126],[s*14,10,-122],.36,4);
    for(const z of [-132,138]){
      const y=z<0?10.3:d+.3;
      box(steel,6*s,y,z,4.5,.6,3.1);
      tube(black,[4.4*s,y+1.1,z],[7.6*s,y+1.1,z],.85,10);
      for(const dx of [4.35,6,7.65])tube(steel,[dx*s,y+1.1,z],[(dx+.13)*s,y+1.1,z],1,10);
    }
    tube(steel,[s*2.6,10,-128.5],[0,19,-128.5],.14);
    tube(black,[s*6,11.3,-132],[s*5.5,10.5,-140],.22);
    for(const z of [131,137,142])box(iron,15.3*s,d+.48,z,1,1,1.6);
  }
  tube(ivory,[0,10,-128.5],[0,24,-128.5],.27);
  box(ivory,0,21,-128.5,7,.21,.3);

  // Accommodation with stepped decks, bridge wings and open walkways.
  box(ivory,0,9.3,111,29,5.6,32);
  for(let storey=0;storey<5;storey++){
    const y=12.1+storey*3.34;
    const w=storey<3?24:20;
    box(ivory,0,y+1.67,106,w,3.34,20);
    box(green,0,y,106,w+1.58,.25,21.7);
    for(const s of sides){
      for(let i=0;i<5;i++){
        const x=s*(.76+i*(w-2)*.106),z=98+3.87*i;
        box(glass,x,y+1.89,95.97,1.17,1.01,.09);
        box(glass,s*(w*.5+.02),y+1.89,z,.1,1.01,1.34);
        box(glass,x,y+1.89,116.03,1.21,1.01,.09);
      }
      box(rail,s*(w*.5+.68),y+.52,106,.12,1,21.5);
    }
  }
  box(ivory,0,29.1,100,44.7,.8,12.1);
  box(green,0,29.55,100,44.78,.13,12.16);
  loft(0,[[29.61,100,24,11,.94,ivory],[30.5,100,24,11,.94,ivory],
    [32.6,100,25,11.96,1,glass],[33,100,25.8,12.44,1.12,ivory]]);
  for(let i=-7;i<=7;i++)tube(ivory,[i*1.48,30.46,94.42],[i*1.53,32.7,93.93],.093,4);
  for(const s of sides){
    box(ivory,21.99*s,30.02,100,.43,1.12,12.1);
    box(ivory,17.15*s,30.02,94.25,10.1,1.12,.53);
    for(const z of [97,104])tube(ivory,[10*s,23,z],[21*s,28.9,z],.32);
    for(const z of [104,111])tube(ivory,[12*s,18.5,z],[15.9*s,16.9,z],.21);
    loft(15.8*s,[[13,107.5,2.38,7.6,.95,iron],[14.4,107.5,4,9.18,1.55,0xe65d24],
      [15.9,107.5,2.79,6.13,1.18,0xf08231]]);
    box(glass,15.8*s,16.05,108.9,2.3,.64,2.08);
    box(0xea702e,15.8*s,16.49,108.9,2.49,.24,2.21);
  }
  // Aft machinery casing, plain funnel, exhausts and radar mast.
  box(ivory,0,11.3,124,15,9.6,16);
  loft(0,[[16,124,9.5,12,1.77,green],[29.4,126,8.9,11.5,1.71,green],
    [32.25,126.4,9.1,11.65,1.78,black]]);
  for(const s of sides){
    tube(black,[s*1.97,32,126.4],[s*1.97,33.38,126.4],1.18,10);
    for(let i=0;i<4;i++)box(black,7.51*s,12.3+i*.62,124,.12,.38,8.26);
    tube(ivory,[s*3,33,102.2],[0,40.7,102.2],.19);
  }
  tube(ivory,[0,33,102.2],[0,46,102.2],.23);
  for(const y of [37,40.6,43.8]){
    box(ivory,0,y,102.2,8,.22,.83);
    box(steel,0,y+.43,102.2,4.42,.43,.59);
  }
}
