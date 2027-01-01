import frames from '../data/carrier-frames.json' with {type:'json'};
// Temporary silhouette only. The one-piece Blender mesh replaces it through
// fleetModel.apply(), at 1:1 metres, with the same waterline and viewpoint.
export const periodCarriers=Object.entries(frames).map(([id,[L,B,W,d,deck,width,y,forward,eye,x,top]])=>
  [id,[L,Math.max(width,B),({hull,box,tube})=>{
    hull([[-L/2,.04,y*.48],[-L*.36,B*.38,y*.45],[-L*.23,B/2,y*.43],
      [L*.26,B/2,y*.43],[L*.45,B*.35,y*.43],[L/2,B*.18,y*.43]],
      [[-.32,W/B*.83,0x884137],[0,W/B,0x4e595f],[1,1,0x707b81]],0x49525a,-d);
    box(0x596871,0,y*.67,0,B*.84,y*.49,deck*.75);
    box(0x898679,0,y-.56,0,width,1.12,deck);
    const z=x?-forward+8:deck*.16;
    if(x)box(0x727e84,x-1.5,eye-2,z,5,6,14);
    // Preserve the envelope of overhanging galleries and mast yards while loading.
    if(x){
      const reach=width*.5+(width===29.5?3.95:3.05);
      for(const s of [-1,1])box(0x667681,s*(reach-2.5),y-2,deck*.13,5,1.2,9);
    }else{
      for(const s of [-1,1]){
        const c=width*.5*s,t=s<0?z:deck*.34;
        tube(0x667681,[c-4.75,top-6,t],[c+4.75,top-6,t],.11,4);
        tube(0x485258,[c,y,t],[c,top,t],.19,5);
      }
    }
    if(x)tube(0x485258,[x,y,z],[x,top,z],.19,5);
  }]]);

// Modern aviation ship, separate from the historical flight-deck register.
// This low-detail shell only appears while the unmarked Blender mesh loads.
periodCarriers.push(['lha257',[257.2512,35.9664,({hull,box,tube})=>{
  hull([[-128.6256,.1,18.9],[-115,4.6,18.9],[-83,12,18.9],
    [-42,16.1544,18.9],[52,16.1544,18.9],[101,14.2,18.9],[128.6256,11.5,18.9]],
    [[-.46,.32,0x754339],[-.3,.93,0x8c4038],[0,1,0x242d31],
      [.067,1,0x242d31],[1,1,0x828e95]],0x65737d,-8.5344);
  box(0x484f55,0,19.4,0,35.9664,1.2,254);
  box(0x828e95,14.5,23.78,1,12.46,7.56,69);
  for(const s of [-1,1]){
    box(0x484f55,s*19.84,19.1,s<0?53:66,7.09,1.8,18);
    box(0x828e95,14.5,29.5,s<0?-29:28,11.19,4,11.54);
    box(0x65737d,14.93,33.34,s<0?-11.82:15.88,7.72,11.7,9.13);
  }
  for(const [z,h] of [[-19.47,62],[6.26,53.24]]){
    tube(0x65737d,[14.3,27.4,z],[14.3,h,z],.27,6);
  }
}]]);

// The 337 m design has its own position and envelope, independent of the
// 333 m geometry. Keep the same 20 m landing surface as the deck-air batch.
periodCarriers.push(['usCarrierFord',[337.1088,78.0288,({hull,box,tube,quad})=>{
  hull([[-165,.1,15.5],[-146,4.5,15.5],[-115,12,15.5],[-58,19.5,15.5],
    [-37,20.4216,15.5],[72,20.4216,15.5],[128,17,15.5],[164,12.4,15.5]],
    [[-.78,.43,0x764640],[-.5,.935,0x9d4237],[0,1,0x202934],
      [.08,1,0x202934],[1,1.1,0x86939d]],0x65737d,-12);
  const span=[[-168.5544,14,14],[-99,24.72,28.47],[-70,40.688,31.2],[-62,43.0288,35],
    [19,43.0288,35],[71,32.37,31.57],[120,29,30.21],[155,22.41,23.8],[168.5544,19,22]];
  for(let i=1;i<span.length;i++){
    const [z,l,r]=span[i-1],[t,a,b]=span[i];
    quad(0x484e54,[-l,20,z],[-a,20,t],[b,20,t],[r,20,z]);
    for(const [x,u] of [[-l,-a],[r,b]])
      quad(0x86939d,[x,20,z],[u,20,t],[u*.84,15.32,t*.983],[x*.84,15.32,z*.983]);
  }
  box(0x86939d,26.91,27.91,44.351,13.12,15.82,39.584);
  box(0x233844,26.91,37,33.69,13.716,2.41,19.172);
  box(0x86939d,26.91,44.6,39.25,9.1,20.12,12.82);
  tube(0x677583,[26.91,54.224,39.4],[26.91,72,39.4],.32,6);
}]]);
