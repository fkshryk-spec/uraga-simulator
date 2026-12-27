// Generic civilian car carrier. The 180 x 30 m envelope is scaled to the
// contact dimensions. All deckhouse, ramp and mast positions are estimates.
export function vehicleCarrier({hull,loft,box,tube},far=false){
  const hullBlue=0x215368,ivory=0xe9e6d9,deck=0x879697,glass=0x193447,iron=0x5a6a72;
  hull([[-90,.4,12,5],[-83,8,12,2],[-72,13,12,1],[-56,15,12],[72,15,12],[90,14,12,-5]],
    [[-.65,.73],[.035,.99,0x943b2e],[.58,1,hullBlue],[.63,1,0xd8a550],[1,1,ivory]],deck);
  loft(0,[[10,2,29.9,173,6.2,ivory],[23.8,3,29.9,171,5.5,ivory],[24.1,3,29.9,171,5.5,deck]]);
  box(ivory,0,25.5,-60,24,3,16);
  box(glass,0,27.9,-63,29.6,1.8,8);
  box(ivory,0,29.1,-63,29.8,.8,8.5);
  box(hullBlue,-5,27,54,6,6,8);
  box(iron,-5,30.4,54,6,.8,8);
  // Quarter ramp and aft access door in stowed position.
  box(iron,5,13,89.6,13,14,.95);
  box(iron,14.99,12.5,37,.36,9,11);
  if(far)return;
  for(const z of [-61,54]){
    const y=z<0?34:39;
    tube(iron,[0,24,z],[0,y,z],.24);
    tube(iron,[-2,y-1.3,z],[2,y-1.3,z],.12);
  }
  for(let i=0;i<6;i++)box(deck,-.6+i*2.2,13,90.14,.35,13,.26);
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const z=-43+11.6*i;
      box(iron,side*12,24.7,z,2.4,1.5,3.5);
      box(ivory,side*12,25.53,z,2.8,.25,3.9);
      box(iron,side*15,21,z,.11,.72,2.3);
    }
    box(0xde6f2d,side*12,25.2,-51,3,2.4,6);
  }
  for(let i=-6;i<=6;i++)box(ivory,2*i,27.9,-67.02,.15,1.8,.18);
}
