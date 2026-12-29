// 音戸灯台: 海上交通安全法施行令 別表第一 百三十, 34°11′57″N 132°32′12″E.
// Retain NGA 112, no. 9056 / M 5693 (white tower, Iso W 6s, 38 m, 12 NM)
// from the shared survey. Do not put a second tower at the rounded position.
export const ondoTowerSource='NGA · M 5693';
export function localiseOndoTower(m){
  return m.source===ondoTowerSource?{...m,name:'音戸灯台',en:'Ondo Lighthouse',
    lon:132+32/60+12/3600,lat:34+11/60+57/3600,tower:'White tower',
    ondoTower:true}:m;
}

// JCG Notice 92 (2010), as transcribed in 日本航海学会誌 202 §4, p.17.
// WGS84 direct from the statutory position above, true bearing / distance.
// A and B are reference points, not measured positions of the floating hulls.
// Do not infer a light sequence from the safe-water daymark.
export const ondoBuoys=[
  ['A','北口','North',132.53848505,34.20331761], // 020°, 490 m
  ['B','南口','South',132.53666667,34.19105314]  // 180°, 900 m
].map(([ondoPoint,ja,en,lon,lat])=>({
  name:'音戸瀬戸'+ja+'灯浮標',en:'Ondo Seto '+en+' Entrance Light Buoy',
  ondoPoint,type:'buoy',lon,lat,color:'striped',unverifiedLight:true,
  source:'海上保安庁告示第92号 '+ondoPoint+'地点'
}));

// Scenic transition between the coarse hillside and the foot of the tower.
// The slope and foliage are illustrative, never used as chart heights.
// Keep the base inside the fixed tower instance, with one uninterrupted skin
// to avoid flicker where adjacent rings meet. Local Y is scaled with the tower.
export function ondoHeadland({tier,face},scale,kamishima=false){
  const count=17;
  const band=(height,width)=>{
    const points=[];
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,r=width*(1+.09*Math.sin(3*a)+.07*Math.cos(7*a));
      points.push([r*1.08*Math.cos(a)-width*.19,height/scale,r*Math.sin(a)+width*.07]);
    }
    return points;
  };
  // The coarsened terrain beneath Kamishima is only ~51 m ASL. Blend
  // its lighthouse foundation (~105 m) into the hillside on every side.
  let below=kamishima?band(-101,104):band(-30,28);
  for(const [height,width,palette] of [
    ...(kamishima?[
      [-54,78,[0x536646,0x636556,0x58604d,0x666e51]],
      [-30,49,[0x51603e,0x4b6140,0x5d6d4f,0x64734e]]
    ]:[]),
    [-12,20,[0x596f43,0x596643,0x666e49,0x617441]],
    [-5,13,[0x416039,0x546e3e,0x536b3b,0x4c6639]],
    [-1,5,[0x687f4b,0x536f43,0x5a733f,0x668445]]
  ]){
    const above=band(height,width);
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      face(below[i],above[i],below[j],palette[i%4]);
      face(above[i],above[j],below[j],palette[(i+1)%4]);
      if(height===-1)face(above[i],[0,height/scale,0],above[j],0x70864f);
    }
    below=above;
  }
  for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count,x=10*Math.cos(a)-2,z=10*Math.sin(a);
    const top=(-1.3+1.25*Math.sin(a*7))/scale;
    const paint=[0x3b633e,0x477047,0x5d7748][i%3];
    tier(paint,-7/scale,top-2,2.6,3,7,x,z,false);
    tier(paint,top-2,top,3,.55,7,x,z);
  }
  tier(0x86867a,-1.7/scale,-.3/scale,3.9,3.7,12);
}
