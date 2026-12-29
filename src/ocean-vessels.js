// Unmarked civilian hulls. Metres relative to the waterline, bow along -Z.
// These light lofts also provide the native reference for Blender's outfitting.
const white=0xf3f1e9,glass=0x1b394b,metal=0x7b9197,iron=0x3c505c,deck=0x477a75,red=0x9a3e31;
export function carExporter({hull,loft,box,tube}){
  const sea=0x23566a,sand=0xe0a04c;
  hull([[-99.95,.24,13,6],[-97,5.35,12.5,4],[-91,11.2,11.7,2],[-83,15,11.6],
    [-75,17.5,11.6],[-63,19,11.6],[73,19,11.6],[92,18.5,11.6],[98.9,15.2,11.6,-2]],
    [[-1,.59],[-.68,.85,red],[-.18,.982,red],[.088,1,red],[.91,1,sea],[1,1,white]],deck,-9.5);
  // Rounded wind-cheating bow. Internal ramps and enclosed vehicle decks.
  const bow=[[-97,.18],[-96.3,4.1],[-94.1,8.1],[-90.5,12],[-85,15.7],[-78,18],[-69,18.96],
    [70,18.96],[91,18.96],[96.4,16.15],[98,13.8]];
  hull(bow.map(([z,b])=>[z,b,29.35,z<-69?4:0]),
    [[.36,.986],[.44,.998,white],[.958,1,0xe6e9e6],[.984,1,white],[1,1,metal]],deck);
  loft(0,[[29.35,-54,31,22,2,white],[32.55,-54,30.6,21,2,white]]);
  box(white,0,32.94,-59,37.88,.86,9.4);
  loft(0,[[33.37,-59,35,7.9,.5,white],[35.8,-59.33,36,9,.65,glass]]);
  box(white,0,36.12,-59.2,37.95,.65,10);
  for(const s of [-1,1]){
    for(let j=0;j<9;j++){
      const z=-36+j*13.6;
      box(white,s*14.6,30.8,z,3.2,3.0,5);
      box(iron,s*14.6,31.55,z,3.25,1.1,5.07);
      box(white,s*14.6,32.35,z,3.62,.43,5.42);
    }
    tube(0xef7124,[s*13.9,31.3,-42.7],[s*13.9,31.3,-37.2],1.54,9);
  }
  loft(-6,[[29.35,56,10,14,2,iron],[31.5,56,10,14,2,white],[38.7,58,9.7,12,2,sea],[40,58,9.7,12,2,iron]]);
  // Starboard quarter ramp and side ramp, both secured for sea.
  box(iron,7.2,14.65,98.85,12.8,23,1.65);
  box(metal,7.2,14.65,99.72,12.55,22.65,.23);
  box(iron,18.9,9.7,19,.2,10.6,10);
  for(const [y,z,col] of [[29.35,72,white],[36.45,-57,metal]]){
    const top=z>0?48:44;
    tube(col,[0,y,z],[0,top,z],.24,8);
    box(col,0,top-3,z,6,.24,.5);
  }
  for(const s of [-1,1])box(sand,s*16.5,29.42,-1,.19,.09,116);
}
export function sloop({hull,loft,tube,box}){
  hull([[-7.5,.04,1.57,.95],[-6,.87,1.48,.4],[-4,1.56,1.32],[-1,2,1.25],
    [2,1.98,1.25],[5,1.88,1.19],[7.5,1.46,1.1,-.56]],
    [[-1,.18],[0,.85,iron],[.16,.89,white],[.79,1,white],[.9,1,glass],[1,1,white]],0xb3936f,-1.2);
  loft(0,[[1.2,.25,3.2,6.8,.8,white],[1.68,.28,2.95,6.2,.8,white],[2,.29,2.58,5.55,.55,glass],[2.12,.3,2.6,5.55,.54,white]]);
  tube(white,[0,1.4,-1],[0,18.2,-1],.115,9);
  tube(0x35617d,[0,3,-.95],[0,3,5.23],.245,9);
  for(const z of [-7,7])tube(metal,[0,1.35,z],[0,18,-1],.032);
  for(const y of [7,12])box(white,0,y,-1,3.45,.105,.15);
}
export function cruise({hull,loft,box,tube}){
  hull([[-54,.16,8.7,3],[-50,4.2,8.4,2],[-42,7.1,7.7,1],[-31,9,7.5],[44,9,7.5],[54,7,7.5,-3]],
    [[-.92,.62],[.08,.96,red],[.86,1,0x254653],[1,1,white]],metal,-4.7);
  for(let n=0;n<4;n++){
    const y=7.5+n*3.05,w=17.4-n*.48,l=89-n*6,z=3-n*1.4;
    loft(0,[[y,z,w,l,3,white],[y+.62,z,w,l,3,white],[y+2.26,z,w,l,3,glass],[y+3.05,z,w,l,3,white]]);
  }
  box(white,0,20.1,-27,17.95,1,12);
  loft(0,[[20.6,-27,16.5,9,1,white],[22.7,-27.5,17.2,10,1,glass]]);
  box(white,0,23,-27.4,17.86,.6,10.9);
  loft(0,[[19.7,18,6.8,8,1,metal],[24.6,19.5,6,7,1,0x2e7780],[25.65,19.5,6,7,1,iron]]);
  tube(white,[0,23,-26],[0,31,-26],.22,8);
  for(const s of [-1,1])for(const z of [2,12,22])tube(0xed722f,[s*7.8,10.2,z-3.7],[s*7.8,10.2,z+3.7],1.16,10);
}
