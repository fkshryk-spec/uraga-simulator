// Generic overnight RoPax. Both the offline silhouette and the Blender mesh
// use this waterline, bridge face, masthead and arrangement of passenger decks.
export function overnightFerry({hull,loft,box,tube,quad}){
  const white=0xf2f4f0,rim=0xc1d0d3,glass=0x183f54,shadow=0x243943;
  const deck=0x658a83,slate=0x3c6874,steel=0x7c939b,orange=0xe87432;
  const sides=[-1,1];
  hull([[-99.5,.09,15.1,7],[-97,2.52,14.85,5.55],[-93,5.42,14.45,4],
    [-87,8.68,14.08,2.55],[-80,10.9,13.8,1.32],[-72,12.29,13.55,.64],
    [-64,13.02,13.4],[-55,13.29,13.4],[-46,13.35,13.4],[71,13.35,13.4],
    [87,13.35,13.4],[96,12.92,13.4],[98.8,11.86,13.4]],
    [[-.54,.63],[-.28,.839,0x873f33],[-.055,.923,0x9d493a],[.058,.952,0xab4d37],
      [.105,.966,shadow],[.29,.984,slate],[.345,.994,steel],[.84,1,white],
      [.868,1,rim],[1,1,white]],deck,-6.8);
  // The side ramp is behind the starboard bridge wing. Two folded leaves
  // and a corresponding shell door at the transom stay closed at sea.
  box(shadow,13.29,8.46,-39,.23,9.74,9.6);
  box(steel,13.41,8.36,-39,.08,9.22,8.72);
  box(shadow,1,8.35,98.91,13.8,10.44,.3);
  box(steel,1,8.31,99.16,13.12,10,.3);
  for(const s of sides){
    box(white,s*10.68,14.56,91,3.4,2.38,11.5);
    box(shadow,s*12.39,14.61,91,.09,1.39,9.21);
    box(white,s*9.83,15.49,81.6,5.13,4.24,7.4);
    box(steel,s*9.83,17.67,81.6,5.28,.2,7.65);
    box(rim,s*11.6,13.93,82,.19,1.16,14.4);
  }
  // Staggered after terraces. The long band of windows on the starboard
  // promenade contrasts with the individual cabin windows on the port side.
  for(const [y,bow,stern,w] of [[13.4,-69,79,25.36],[16.6,-67,66,24.86],[19.8,-65,53,20.5]]){
    const z=(bow+stern)/2,d=stern-bow;
    loft(0,[[y-.05,z,w,d,3.4,white],[y+2.92,z+.56,w,d-1.12,3.4,white],
      [y+3.12,z+.56,w+.34,d-.78,3.4,rim],[y+3.2,z+.56,w+.34,d-.78,3.4,deck]]);
    for(const s of sides){
      const x=s*(w/2+.035);
      for(let a=bow+5;a<stern-4;a+=3.08){
        if(Math.abs(a+25)<2||Math.abs(a-34)<2)continue;
        const lounge=(s>0&&a>-24&&a<32&&y<19)||a>49;
        const balcony=y>19&&a>-17&&a<30;
        const r=balcony?1.31:lounge?1.41:.72;
        const lo=y+(balcony?.15:lounge?.67:1.05),hi=y+(balcony||lounge?2.6:2.15);
        quad(glass,[x,lo,a-r],[x,hi,a-r],[x,hi,a+r],[x,lo,a+r]);
      }
    }
    for(let k=-4;k<=4;k++){
      // Keep the forward lights flush with the sloping front bulkhead.
      const x=k*1.65,lo=bow+1.24*1.12/2.97-.04,hi=lo+.92*1.12/2.97;
      quad(glass,[x-.48,y+1.19,lo],[x-.48,y+2.11,hi],[x+.48,y+2.11,hi],[x+.48,y+1.19,lo]);
      if(k)box(glass,x,y+1.65,stern,.95,1.06,.13);
      else box(shadow,0,y+1.13,stern,1.32,2.27,.13);
    }
  }
  // Balcony parapets and the full-width bridge with outboard wing decks.
  for(const s of sides){
    box(white,s*11.67,20.22,6,.19,.92,48);
    box(slate,s*11.67,20.73,6,.22,.14,48.1);
    box(white,s*11.06,22.92,6,1.76,.22,48.12);
    box(white,s*11.76,23.08,-59.55,3.48,.37,9.06);
    box(white,s*12.23,23.61,-63.94,2.42,.94,.35);
    for(const z of [-62.74,-56.3])tube(rim,[s*10,20.48,z],[s*13.17,22.97,z],.19);
  }
  loft(0,[[22.98,-59.1,21.5,10.25,1.4,white],[23.94,-59.1,22.9,10.54,1.64,white],
    [25.76,-59.25,23.67,11.56,1.77,glass],[26.1,-59.25,24,11.97,1.84,white],
    [26.2,-59.25,24,11.97,1.84,steel]]);
  for(let i=-6;i<=6;i++)tube(white,[i*1.62,23.9,-64.4],[i*1.62,25.79,-65.07],.09,4);
  tube(white,[0,26.16,-57],[0,40.5,-57],.23,8);
  tube(white,[0,14.34,-92],[0,19.86,-92],.13);
  for(const y of [29,32,35])box(white,0,y,-57,13-(y-29),.21,.53);
  // Single swept exhaust casing, boat deck and the recessed embarkation bays.
  loft(0,[[22.95,41,10.84,16,2.4,white],[25.38,41.42,10.72,15.2,2.35,white],
    [32.22,43.62,9.62,13,2.39,slate],[33.85,44.16,9.84,13.22,2.42,shadow]]);
  box(white,0,24.34,-38,14.24,2.76,27.31);
  box(rim,0,25.75,-38,14.65,.21,27.82);
  for(const s of sides){
    for(const z of [-42.6,-31.8]){
      const x=s*8.95;
      loft(x,[[23.41,z,1.6,6.3,.66,shadow],[24.45,z,3.01,9.32,1.14,orange],
        [25.76,z,2.42,7.07,1.07,0xf39238],[25.95,z,2.09,6.88,.88,white]]);
      for(const dz of [-2.97,2.97])box(steel,x,23.34,z+dz,2.7,.69,.38);
    }
    box(white,s*7.1,24.53,41,3.12,3.16,11.25);
    box(shadow,s*8.68,24.58,41,.14,2.22,9.85);
    for(const z of [42.3,45.8])tube(shadow,[s*2,33.79,z],[s*2,35.29,z],1.14,10);
  }
}
