// 118 m Izu passenger freighter. Metres, bow -Z, Y=0 waterline.
// Silhouette estimated from the operator's three photographs. Paint and
// funnel are original, without names, badges or the reference wave artwork.
// https://www.tokaikisen.co.jp/ourship/sandaime-saruvia-map/
const white=0xf6f6ed,grey=0xd2dce0,steel=0x849aa5,glass=0x142e42,
  blue=0x133d78,rim=0x2b6d99,deck=0x385d81,black=0x17252e,
  red=0x9e3931,orange=0xe55420,gold=0xd69a4a;
export function izu118({hull,box,loft,tube}){
  const stations=[[-59,.08,8.12,4.2],[-57,2.1,7.91,3.6],[-52,4.49,7.43,2.65],
    [-47,6.05,7.01,1.47],[-42,7.08,6.73,.83],[-35,7.97,6.55,.22],[-28,8.36,6.45],
    [-22,8.5,6.45],[29,8.5,6.45],[43,8.35,6.45],[52,7.96,6.45],[57,7.22,6.45],[59,6.19,6.45]];
  hull(stations,[[-.84,.61],[-.54,.85,red],[.035,.971,red],[.39,.998,blue],[.52,1,blue],
    [.565,1,rim],[.59,1,white],[.61,1,blue],[.956,1,white],[1,.998,grey]],deck,-5.4);
  const mast=(x,z,y,end,r,tint=white)=>tube(tint,[x,y,z],[x,end,z],r,8);
  function rail(x,z,u,w,y,to=y){
    const n=Math.ceil(Math.hypot(x-u,z-w)/2.4);
    for(const h of [.47,.96])tube(h>.5?white:grey,[x,y+h,z],[u,to+h,w],.039,4);
    for(let i=0;i<=n;i++){
      const t=i/n;box(white,x+(u-x)*t,y+(to-y)*t+.48,z+(w-z)*t,.069,.96,.069);
    }
  }
  // The upper aft terraces retreat towards the single broad funnel.
  const tiers=[[6.43,9.18,-23.05,54.5,16.65],[9.18,11.92,-22.6,48,15.55],[11.92,14.95,-23.75,4.8,13.95]];
  for(const [y,h,start,end,width] of tiers){
    const z=(start+end)/2,l=end-start;
    loft(0,[[y,z,width,l,1.25,white],[h-.24,z,width,l,1.25,white],
      [h-.2,z,width+.29,l+.36,1.29,grey],[h,z,width+.29,l+.36,1.29,white]]);
    box(deck,0,h+.01,z,width-.3,.02,l-2.2);
    for(const s of [-1,1]){
      for(let w=start+2.6;w<end-1.2;w+=y>11?2.04:2.83){
        if(w>10&&w<38&&y<9)continue;
        box(glass,s*width/2,(y+h)/2+.14,w,.054,y>11?.68:.91,y>11?1.37:1.26);
      }
      rail(s*width/2,start+1.39,s*width/2,end-1.4,h);
    }
    rail(-width/2+1.36,end,width/2-1.36,end,h);
    for(let x=-5;x<=5;x+=2)box(glass,x,h-1,end,.89,.68,.07);
  }
  // Wheelhouse wings, dark wraparound glazing and roof.
  loft(0,[[12,-19.6,16.74,8.48,1.42,white],[13.25,-19.6,16.74,8.48,1.42,white],
    [14.45,-19.8,16.83,8.95,1.48,glass],[14.93,-19.8,16.88,8.95,1.48,white]]);
  for(let i=-5;i<=5;i++)tube(white,[i*1.32,13.2,-23.88],[i*1.32,14.54,-24.36],.064,5);
  rail(-6.73,-24.04,6.73,-24.04,14.93);
  for(const s of [-1,1]){
    for(const z of [-22,-20,-18,-16.9])box(white,s*8.412,13.84,z,.092,1.2,.108);
    box(s>0?0x117e54:0xa82e26,s*8.26,14.99,-21,.33,.23,.81);
    // Gangways and sheltered promenades. Exact positions are inferred.
    for(const z of [12.1,31.7]){
      box(grey,s*8.455,5.58,z,.07,3.63,2.72);
      box(steel,s*8.464,5.57,z,.058,3.28,2.36);
      box(white,s*8.477,5.6,z,.041,3.06,2.16);
      box(glass,s*8.487,6.14,z,.025,.57,.53);
      box(gold,s*8.484,4.07,z,.024,.12,2.22);
    }
    for(const z of [17.25,21.85,26.45,36.1]){
      box(glass,s*8.33,7.62,z,.07,1.98,4.01);
      rail(s*8.39,z-2,s*8.39,z+2,6.63);
    }
    for(let z=-20;z<10;z+=3.14)box(glass,s*8.472,5.34,z,.056,.72,1.08);
    // One orange rescue craft on each side abaft the accommodation block.
    const x=6.38*s;
    for(let j=0;j<3;j++)box(steel,s*3.87,12.28,6.36+j*2.48,.34,.71,1.58);
    loft(x,[[12.17,8.7,1.22,4.72,.48,black],[12.79,8.7,1.91,6.26,.76,orange],
      [13.08,8.7,1.92,6.3,.76,orange],[13.15,8.7,1.77,6.14,.76,white]]);
    box(orange,x,13.42,9.15,1.09,.56,1.38);
    for(const z of [6.93,10.47]){
      tube(white,[s*5.1,12,z],[x,14.75,z],.093);
      tube(steel,[x,14.75,z],[x,13.07,z],.026,4);
    }
    for(let j=0;j<8;j++){
      const z=17.65+j*2.37;
      tube(white,[s*5.1,12.48,z],[s*6.89,12.48,z],.457,9);
      tube(grey,[s*6.18,12.48,z],[s*6.32,12.48,z],.484,9);
    }
    for(let j=1;j<stations.length;j++){
      if(j>6&&j<12)continue;
      const [a,b,y]=stations[j-1],[c,d,h]=stations[j];
      rail(s*(b-.07),Math.max(-58.9,a),s*(d-.07),Math.min(58.9,c),y,h);
    }
    for(const [x,z,y] of [[5.55,-44.8,6.9],[6.96,54,6.45]]){
      for(const offset of [-.35,.35]){
        mast(s*x,z+offset,y,y+.62,.21,black);mast(s*x,z+offset,y+.59,y+.68,.27,steel);
      }
      mast(s*(x-1.75),z,y,y+.78,.64,grey);
    }
    tube(black,[s*4.13,5.71,-52.4],[s*4.97,5.71,-52.4],.448,9);
    // Supported canopy over the open aft deck.
    for(const z of [31,35,39,43,46])mast(s*6.07,z,12,14.15,.086);
    rail(s*6.03,32,s*6.03,46.48,14.35);
  }
  loft(0,[[11.95,9.84,8.4,10.3,.86,white],[13.47,9.84,8.4,10.3,.86,white]]);
  for(const x of [-2.8,0,2.8])mast(x,9.8,13.42,14.72,.84);
  loft(0,[[14.06,38.8,12.82,16.72,1.42,grey],[14.38,38.8,12.88,16.78,1.46,white]]);
  loft(0,[[11.93,25.1,8.7,13.15,.98,white],[13,25.1,8.7,13.15,.98,white],
    [20.63,26.11,6.29,8.27,.93,white],[21.19,26.45,6.63,8.92,.95,blue],
    [21.91,26.82,6.89,9.16,.94,black]]);
  for(const x of [-1.23,0,1.23])mast(x,26.52,21.9,22.4,.41,black);
  tube(white,[0,21.55,24.37],[0,30.47,27.61],.24,9);
  mast(0,27.61,30.43,31,.098);
  // Radar mast and platforms forward of rescue gear.
  loft(0,[[14.97,-13.24,2.63,2.68,.33,white],[26.15,-12.17,.57,.86,.19,white]]);
  mast(0,-12.15,25.27,28.27,.16);
  for(const [h,w] of [[18.5,4.55],[23.87,5.46],[26.2,3.7]]){
    box(white,0,h,-12.52,w,.19,1.19);
    box(steel,0,h+.37,-12.52,.56,.62,.56);
    box(white,0,h+.75,-12.52,w*.83,.2,.2);
  }
  for(const s of [-1,1]){
    tube(steel,[s*5.77,14.94,-8.4],[0,24.2,-12.45],.035,4);
    for(let j=0;j<4;j++)mast(s*(3+j*.79),-4.15,14.95,16.4+.16*j,.083);
    mast(s*4.06,.22,14.97,16.32,.74);
  }
  // Small containers on the forward hatch. The published 38 is total
  // capacity including the hold, not the number visible on deck.
  box(grey,0,6.92,-33.1,12.6,.9,14.06);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const x=(i-2)*2.28,z=-37.49+j*4.3;
    box([deck,blue,rim,steel][(i+j)%4],x,8.48,z,2.18,2.24,4.13);
    for(let k=-2;k<=2;k++)box(rim,x+.39*k,9.62,z,.061,.052,3.95);
    for(const dx of [-.76,.76])box(grey,x+dx,8.47,z-2.07,.034,1.92,.034);
  }
  // Twin-post H derrick with crossbeam, guards, stays and stowed booms.
  box(white,0,8.09,-43.14,12.32,.45,3.24);
  box(white,0,21.92,-43.41,11.14,.67,1.08);
  rail(-5.41,-43.91,5.41,-43.91,22.27);
  rail(-5.41,-42.93,5.41,-42.93,22.27);
  for(const s of [-1,1]){
    const x=s*3.82;
    mast(x,-43.41,6.73,21.97,.54);
    mast(x,-43.41,19.83,20,.97,grey);
    tube(white,[x,9.15,-42.86],[x,10.85,-25.85],.229,8);
    tube(steel,[x,21.71,-43.2],[x,10.85,-25.85],.037,4);
    tube(steel,[x,21.45,-43.71],[s*5.12,7.17,-48.84],.037,4);
    box(white,x,9.26,-26.14,.29,3.04,.33);
    tube(white,[s*1.95,8.74,-47],[s*3.1,8.74,-47],.73,10);
    for(let k=0;k<16;k++)box(grey,x,10+k*.6,-43.96,.55,.063,.11);
  }
  mast(0,-43.41,22.25,23.67,.09);
  mast(0,58.71,6.4,8.42,.065);
}
