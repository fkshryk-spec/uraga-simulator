// Economical silhouette while the fitted, shaded Blender hull streams in.
export function cruise230({hull,loft,box,tube,quad}){
  const white=0xf5f4ef,edge=0xd8dfde,blue=0x154461,glass=0x214961,deck=0xc7ac80;
  hull([[-115,.09,15.1,6.9],[-111,4.72,14.9,5],[-104,8.96,14.6,2.4],[-95,12.2,14.2,1.8],
    [-84,14.28,14],[-72,14.9,14],[87,14.9,14],[104,14.29,13],[114.99,11.68,12]],
    [[-.61,.68],[-.21,.89,0x933f35],[.042,.97,0x993f30],[.065,.989,blue],[.17,.99,white],[.188,.998,edge],[.23,1,blue],[.94,1,white],[1,1,edge]],deck,-6.7);
  for(const [i,end] of [108,105,102,98,92,85,76,65].entries()){
    const y=14+i*3.02,front=-83+i*1.24,w=i<2?25.3:i===7?22:24.8,z=(front+end)*.5,d=end-front;
    loft(0,[[y-.06,z,w,d,4,white],[y+.49,z,w,d,4,white],[y+2.69,z,w,d,4,glass],
      [y+2.86,z,w+.65,d+.27,4,white],[y+3.02,z,w+.65,d+.27,4,deck]]);
    for(const side of [-1,1]){
      box(white,side*12.97,y+2.92,z,2.22,.24,d-8);
      box(0x5a879b,side*13.95,y+.64,z,.09,1.1,d-8);
    }
  }
  loft(0,[[28.8,-76,29.1,11.4,1.8,white],[29.53,-76,29.3,11.6,1.8,white],[31.5,-76.35,29.8,12.3,1.8,glass],[31.93,-76.35,29.8,12.3,1.8,white]]);
  loft(0,[[38,38,12,15,3,white],[44,40,10,14,3,blue],[46,41,10,14,3,0x203140]]);
  tube(white,[0,38,-60],[0,50.5,-58],.31,8);
  tube(white,[0,15,-111],[0,21,-111],.11,6);
  for(const side of [-1,1]){
    for(let i=0;i<48;i++){
      const z=-69+i*3.42,x=side*14.916;
      for(const y of [6.7,10])quad(glass,[x,y,z],[x,y+1.16,z],[x,y+1.16,z+1.96],[x,y,z+1.96]);
    }
    for(let i=0;i<5;i++)box(0xea7e2e,side*13.54,15.67,-52+i*15.3,2.57,2.4,10.8);
  }
}
