// The Tokyo timber basin's isolated breakwater runs ENE. Outline measured
// on GSI seamlessphoto, see docs/aid-sources.md. No image is bundled.
export function timberTower({face,tier,gallery,finish}){
  const theta=Math.atan2(196,394),c=Math.cos(theta),s=Math.sin(theta);
  const local=(u,y,v)=>[u*c+v*s,y,v*c-u*s];
  const concrete=0xa7a39a,edge=0xd6cfc0,wet=0x596365,red=0xdd3226,rim=0x9e241b;
  function box(u,y,v,length,h,w,col){
    const ring=e=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>local(u+i*length/2,e,v+j*w/2));
    const a=ring(y-h/2),b=ring(y+h/2);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(a[i],b[i],a[j],col);face(a[j],b[i],b[j],col);
    }
    face(b[0],b[2],b[1],col);face(b[0],b[3],b[2],col);
  }
  // Local zero is the tower base, 3.5 m above the water datum.
  box(0,-4.25,0,7.8,4.3,9.2,wet);
  box(0,-1.28,0,7.7,2.12,9,concrete);
  box(0,-.12,0,8,.24,9.3,edge);
  for(const v of [-3.2,3.2]){
    box(215,-4,v,423,4.4,2.46,wet);
    box(215,-1.42,v,423,.94,2.24,concrete);
    for(let i=0;i<36;i++){
      box(3.5+(i+.5)*11.75,-.9,v,11.68,.36,2.42,i%3?edge:0xb8b6ae);
    }
  }
  box(427,-3.3,0,2,4.8,8.8,concrete);
  tier(rim,0,.36,1.65,1.57,24);
  tier(red,.36,6.24,1.36,1.27,24);
  tier(rim,6.23,6.69,1.27,1.96,24);
  gallery(red,6.92,2.03);
  tier(red,6.92,7.78,.87,.7,16);
  tier(0x3e4445,7.78,7.95,.62,.62);
  tier(0x702a24,7.95,8.4,.42,.42);
  tier(0xff9380,8.4,8.6,.41,.41);
  tier(red,8.6,8.73,.47,.32);
  box(-1.31,1.44,0,.16,2.06,.91,rim);
  box(-1.42,1.44,0,.08,1.92,.79,red);
  box(-1.49,1.35,.25,.09,.09,.18,edge);
  for(const y of [3.45,5.2])box(-1.31,y,0,.07,.48,.32,0x344c59);
  for(const v of [-.54,.54])box(-3.91,-1.72,v,.12,4.9,.09,0x7c8180);
  for(let i=0;i<14;i++)box(-3.98,.58-i*.35,0,.11,.09,1.09,edge);
  const geometry=finish();
  geometry.userData.lamp={height:8.5,radius:.51};
  return geometry;
}
