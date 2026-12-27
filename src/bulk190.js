// Generic geared bulk carrier. Moulded dimensions and hold count are from
// the vessel ledger. Above-water layout and stowed gear are approximations.
export function bulkCarrier({hull,loft,box,tube},far=false){
  const navy=0x284151,red=0x9d4130,deck=0x73534a,hatch=0xa9664b,iron=0x453934;
  const ivory=0xece7da,steel=0x788589,glass=0x203743,ochre=0xe3b45f,black=0x1f272c;
  const d=18.54-13.048;
  hull([[-94.995,.32,d+2.7,6],[-91,6.1,d+2,4],[-85,11.6,d+1.8,1.7],
    [-79,13.9,d+1.6],[-77,14.34,d],[-61,16.13,d],[69,16.13,d],
    [81,15.88,d],[89,14.85,d,-1.1],[94.995,11.95,d,-2.1]],
    far?[[-.55,.86],[1,1,navy]]:[[-.82,.8],[.12,.972,red],[.94,1,navy],[1,1,iron]],deck);
  // Five closed holds, with the two leaves of each folding cover meeting
  // athwartships. The pedestals are fitted between the coamings.
  for(const z of [-65,-38,-11,16,43]){
    const w=z===-65?17.6:19.6,l=z===-65?18:20;
    if(far){box(hatch,0,d+.95,z,w,1.9,l);continue;}
    box(iron,0,d+.67,z,w,1.34,l);
    for(const side of [-1,1]){
      box(hatch,0,d+1.66,z+side*l*.25,w+.46,.64,l*.5-.12);
      box(iron,0,d+2,z+side*l*.25,w+.24,.055,.105);
      for(let i=-2;i<=2;i++)box(steel,side*(w/2+.16),d+1.53,z+i*l*.23,.32,.43,.38);
    }
  }
  for(const [z,reach] of [[-51.5,-1],[-24.5,-1],[2.5,1],[29.5,1]]){
    const tip=z+reach*21.4;
    if(far)box(ochre,0,d+6.3,z,3.2,12.6,3.2);
    else{
      tube(ochre,[0,d,z],[0,d+7.8,z],1.65,8);
      box(ochre,0,d+9.5,z,4.5,3.6,4.35);
      box(glass,2.14,d+10.12,z+reach*1.4,1.73,2.31,2.24);
      box(ivory,2.14,d+11.35,z+reach*1.4,1.88,.23,2.36);
      for(const s of [-1,1]){
        tube(ochre,[1.56*s,d+11.1,z],[.64*s,d+14.3,z-reach],.23);
        tube(black,[.64*s,d+14.3,z-reach],[.37*s,d+4.63,tip],.058,4);
      }
      box(iron,0,d+3.19,tip,.68,2.4,.77);
    }
    tube(ochre,[0,d+9.2,z+1.8*reach],[0,d+4.63,tip],.73,4);
  }
  // Accommodation, glazed wheelhouse and the aft machinery casing.
  box(ivory,0,d+7.95,67,19,15.9,19.2);
  box(ivory,0,21.79,62.1,31.1,.85,10.9);
  box(glass,0,23.38,62.1,25.1,2.35,10.44);
  box(ivory,0,24.9,62.1,25.7,.7,11);
  box(navy,0,15.6,81.2,7.8,20.21,8.05);
  box(black,0,26.1,81.2,8,.95,8.25);
  if(far)return;
  for(let i=-7;i<=7;i++)box(ivory,i*1.64,23.39,56.87,.13,2.4,.17);
  for(const s of [-1,1]){
    for(const h of [9,12.25,15.5,18.75]){
      box(steel,0,h-1.05,67,19.4,.18,19.55);
      for(let i=0;i<5;i++){
        box(glass,s*9.52,h,59.7+3.49*i,.11,1.03,1.31);
        box(glass,s*(1.02+i*1.73),h,57.38,1.02,1.03,.12);
      }
    }
    box(ivory,s*15.3,22.68,62,.5,.98,10.7);
    loft(s*11.1,[[10,71,1.9,5.6,.67,iron],[11.3,71,3.6,7.5,1.2,0xde632b],
      [12.7,71,2.6,5.5,.86,0xf38639]]);
    for(const z of [68.4,73.7])tube(ivory,[9*s,14.35,z],[11.1*s,12.15,z],.18);
    tube(steel,[15.6*s,d+.88,-61],[15.6*s,d+.88,70],.07,4);
    for(let i=0;i<19;i++)box(steel,15.6*s,d+.45,-60+i*7.2,.105,.9,.105);
    tube(black,[s*1.94,26.5,81.2],[s*1.94,27.3,81.2],.8,8);
    tube(steel,[1.86*s,25.2,63],[0,33,63],.15);
    box(steel,4.2*s,d+2.7,-84,1.32,1.9,2.94);
  }
  tube(steel,[0,d+1.7,-84],[0,18.5,-84],.23);
  tube(steel,[0,25,63],[0,35,63],.22);
  for(const [z,h] of [[-84,17],[63,30],[63,33]]){
    box(ivory,0,h,z,6,.22,.46);
    if(z>0)box(steel,0,h+.29,z,4.42,.3,.64);
  }
}
