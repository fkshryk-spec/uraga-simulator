// Original external study based on the MoD's 2024-09-18 concept rendering.
// Nominal envelope 190 m by 25 m. Heights, deck fittings and the obscured aft
// aspect are artistic estimates. No sensors or armament are simulated.
export function asev({box,loft,tube,hull,quad}) {
  const alloy=0x929fa8, face=0x9da9b2, trim=0xc5ced3, shade=0x677683,
    deck=0x596572, rubber=0x232e38, glass=0x142e42, shadow=0x35414a,
    white=0xebe9db, gold=0xc8ad64, sides=[-1,1];
  const sections=[[-95,.12,10.3,12],[-91,2.1,9.9,10],[-83,5.4,9.5,8],
    [-70,8.8,9.1,5],[-59,10.65,8.8,2],[-48,11.75,8.6],[-31,12.5,8.6],
    [10,12.5,8.6],[38,12.46,8.6],[54,12.25,8.6],[62,11.9,8.6],[83,11,8.6],
    [94.6,10.1,8.6,-1.3]];
  hull(sections,[[-.55,.91,0x482929],[-.09,.945,0x5a3534],[.057,.953,rubber],
    [.16,.967,shade],[.53,1,0x7c8a96],[.975,.966,alloy],[1,.966,trim]],deck);
  function drum(x,y,z,r,h,tint=alloy){
    tube(tint,[x,y,z],[x,y+h,z],r,12);
  }
  function dome(x,y,z,r) {
    drum(x,y,z,r*.86,.22,shade);
    const a=[[0,.83],[.34,.96],[.8,.95],[1.2,.77],[1.47,.45],[1.59,.13]];
    loft(x,a.map(([dy,k])=>[y+.21+dy*r,z,r*k*2,r*k*2,r*k*.57,trim]));
  }
  function rail(a,b,n,h=.95) {
    for(let i=0;i<=n;i++){
      const t=i/n, [x,y,z]=a.map((v,j)=>v+(b[j]-v)*t);
      tube(shade,[x,y,z],[x,y+h,z],.031,4);
    }
    for(const dh of [.49*h,h])tube(alloy,[a[0],a[1]+dh,a[2]],[b[0],b[1]+dh,b[2]],.024,4);
  }
  // Foredeck furniture and a raked bow.
  for(const s of sides){
    for(let i=1;i<=6;i++){
      const p=sections[i-1],q=sections[i];
      rail([p[1]*s*.952,p[2],p[0]],[q[1]*s*.952,q[2],q[0]],Math.ceil((q[0]-p[0])/2.8));
    }
    for(const z of [-84,-81.9,-79.8]){
      drum(s*2.28,9.5,z,.48,.3,shade);drum(s*2.28,9.8,z,.43,.43,rubber);
    }
    for(let i=0;i<14;i++)tube(i%2?shade:rubber,[s*(1.65+i*.105),9.99-i*.039,-89+i*.8],[s*(1.77+i*.105),9.96-i*.039,-88.16+i*.8],.105);
    for(const p of [[-50,11.32],[-44,11.58],[66,11.35],[84,10.48],[90,10.12]]){
      const [z,x]=p;
      box(shadow,s*x,7.46,z,.15,.55,1.7);
      for(const k of [-1,1])drum(s*(x-.7),8.6,z+k*.47,.18,.5,shade);
    }
  }
  drum(0,9.18,-65.7,3.13,.54,shade);
  loft(0,[[9.69,-65.7,5.9,6.1,1.38,alloy],[12.12,-65.65,5.32,5.6,1.25,face],[13.31,-65.1,3.06,3.5,.47,alloy]]);
  box(rubber,0,11.76,-68.36,.96,1.85,.26);
  tube(shade,[0,11.78,-67.8],[0,12.34,-74.64],.19,10);
  tube(rubber,[0,12.31,-74.3],[0,12.37,-75.3],.2,10);
  function hatches(z,base){
    box(shadow,0,base,z,9.8,.25,7.2);
    for(let j=0;j<6;j++)for(let k=0;k<8;k++){
      const x=(k-3.5)*1.19,cz=z+(j-2.5)*1.16;
      box(shade,x,base+.156,cz,1.14,.12,1.11);
      box(alloy,x,base+.23,cz,.93,.046,.91);
    }
  }
  hatches(-52,8.83);
  // Forecastle step and the raised deck forward of the bridge, visible
  // in the concept view. Keep the bridge windows clear from the bow.
  loft(0,[[8.56,-40.2,17.7,10,2,alloy],[11.92,-40.1,16.4,9.2,1.8,trim],
    [12.25,-40.1,16.1,9,1.7,deck]]);
  loft(0,[[12.2,-37.3,11.8,6.5,1,alloy],[16.3,-37.3,10.8,6,1,face]]);
  dome(0,16.35,-38,1.02);
  // Wide, faceted forward house, recessed bridge windows, and overhang.
  loft(0,[[8.5,-21,23.5,44,3.3,alloy],[12.6,-21,22.5,43,3.15,alloy],[12.75,-21,22.3,42.8,3.12,shade]]);
  loft(0,[[12.65,-21.3,21.7,32.1,3.8,shade],[20.8,-21.3,18.6,30,3.6,face],[21.15,-21.3,18.45,29.95,3.6,shade],
    [22.95,-21.3,19.22,30.65,3.9,glass],[23.25,-21.3,19.6,31,4,trim],[23.42,-21.3,19.35,30.8,3.9,shade]]);
  for(let i=-5;i<=5;i++)tube(face,[i*1.12,21.1,-36.32],[i*1.12,23,-36.68],.083,4);
  for(const s of sides){
    for(let i=0;i<=4;i++)tube(alloy,[s*(5.6+.9*i),21.1,-36.3+.9*i],[s*(5.66+.99*i),23,-36.69+.97*i],.09,4);
    for(let i=0;i<10;i++)tube(alloy,[s*9.26,21.08,-32.7+i*1.57],[s*9.67,23,-32.7+i*1.57],.083,4);
    dome(7.1*s,23.31,-29,.86);
    box(s>0?0x49be9a:0xc64638,s*9.64,22.74,-29,.18,.28,.48);
    for(let i=0;i<6;i++)box(shade,s*(9.68+i*.038),19.15-i*.23,-17,.18,.13,4.25);
  }
  // Sloping integrated mast with four recessed pale panels.
  loft(0,[[23.3,-19.6,16,19,5.55,alloy],[33.1,-19.6,12.5,15.6,4.6,alloy],[33.4,-19.6,12.8,15.8,4.64,trim]]);
  for(const sx of sides)for(const sz of sides){
    const pt=(x,y,d=.0)=>[sx*(4.73-x*.707-y*.112+d),28.67+y,-19.6+sz*(6.20+x*.707-y*.112+d)];
    for(const [r,c,offset] of [[3.22,shade,.13],[3.07,0xd7dfe0,.17],[2.9,0xc0cbd0,.19]])
      quad(c,pt(-r,-r,offset),pt(r,-r,offset),pt(r,r,offset),pt(-r,r,offset));
    dome(5.48*sx,33.42,-19.6+sz*3.4,.96);
  }
  loft(0,[[33.38,-19.6,5.7,7.5,1.36,alloy],[44,-19.2,2.85,3.8,.56,face],[49.25,-19,1.4,2,.2,alloy]]);
  for(const [i,y] of [34.33,38.3,41.25,44.1,46.15].entries()){
    const w=14-i*1.75;
    box(shade,0,y,-19.7,w,.22,3.6);
    for(const s of sides){
      tube(face,[s*1.1,y-1.78,-19.7],[s*w*.46,y,-19.7],.12);
      drum(s*(w*.5-.26),y,-19.6,.18,.9,trim);
    }
  }
  drum(0,49,-19,.19,6.4,shade);
  // Masthead and communications aerials are visual approximations.
  for(const s of sides){
    tube(trim,[s*5.9,34.42,-19.4],[s*6.25,38,-19.3],.055);
    tube(trim,[s*4.3,41.35,-19.6],[s*4.5,45,-19.4],.055);
    tube(shade,[s*3,44,-19.5],[s*3,34.2,-18.2],.034);
  }
  const cloth=(i,j)=>[3+.14*Math.sin(i*.62),43.3-j/10-.12*Math.sin(i*.34),-19.4+i/10];
  for(let i=0;i<21;i++)for(let j=0;j<14;j++){
    const x=i-7.5,y=j-6.5;
    const red=x*x+y*y<9||Math.cos(16*Math.atan2(y,x))>0;
    quad(red?0xba2333:0xf4f0e7,cloth(i,j),cloth(i+1,j),cloth(i+1,j+1),cloth(i,j+1));
  }
  for(let i=0;i<4;i++)box(rubber,0,50.6+i*1.3,-19,3.7-i*.64,.16,.43);
  // Stepped exhaust casings, recessed service bays and hangar.
  loft(0,[[8.51,9.65,24,29,2.8,shade],[13.86,9.65,22.25,28,2.1,alloy],[14,9.65,22.4,28.2,2.1,deck]]);
  for(const z of [1.6,19.65]){
    loft(0,[[13.9,z,13.9,9.45,2,alloy],[22.3,z+1.35,10.76,7.55,1.3,alloy],[23,z+1.4,10.7,7.6,1.35,shadow]]);
    for(const s of sides){
      drum(s*2.55,22.95,z+1.35,1.88,.18,rubber);
      for(let i=0;i<12;i++)box(shade,s*(5.79+.069*i),20.1-i*.34,z+1.08,.21,.16,4.5);
    }
  }
  for(const s of sides){
    box(shadow,s*11.67,11.3,10,.53,4.5,9.8);
    loft(s*10.92,[[9.3,10,1.1,7,.36,shadow],[10.23,10,2.4,8.9,.6,rubber],[10.6,10,2.38,8.58,.8,shade]]);
    box(trim,s*11,11.3,10,.65,1.37,2.2);
    box(alloy,s*11.3,13.49,10,.8,.59,10);
    for(const z of [-4,5.21,14.81,24,32,48,58])drum(s*9.6,12.6,z,.075,6,shade);
  }
  loft(0,[[8.51,41.3,23.9,40,.9,shade],[14.08,41.3,22.3,39.8,1.6,alloy],[16.8,41.2,21.3,39.5,1.62,face],[17,41.2,21.5,39.5,1.6,deck]]);
  hatches(33.4,17.04);
  loft(0,[[16.94,48,12,11,2,alloy],[20.66,48,10,9,1.72,face]]);
  dome(0,20.7,48,2.2);
  for(const s of sides){
    dome(s*8,17,42,.99);
    rail([s*10.3,17,26],[s*10.3,17,58],14);
    box(shadow,s*4.68,12.05,61.22,8.64,6.89,.26);
    for(let j=0;j<18;j++)box(j%2?shade:0x798690,s*4.68,8.89+.35*j,61.4,8.23,.34,.21);
    box(white,s*4.68,15.84,61.15,5,.18,.17);
    box(shadow,s*6.91,15.84,61.28,.62,.25,.13);
    for(let j=0;j<4;j++)box(0x344a57,s*10.86,15.53,51.32+j*.83,.22,.79,.6);
    for(let j=0;j<4;j++)box(shade,s*11.47,12.32,28+j*6,.33,1.9,1.2);
  }
  // Flight deck perimeter nets, inset lights and painted landing guides.
  const stripe=(c,x,z,w,l)=>box(c,x,8.63,z,w,.045,l);
  for(const s of sides){
    for(let i=8;i<sections.length-1;i++){
      const [z0,w0]=sections[i],[z1,w1]=sections[i+1];
      const x0=w0*.95*s,x1=w1*.95*s;
      quad(shade,[x0,8.53,z0],[x0+s*.96,8.12,z0],[x1+s*.96,8.12,z1],[x1,8.53,z1]);
      for(let i=0;i<=12;i++){
        const x=x0+(x1-x0)*i/12,z=z0+(z1-z0)*i/12;
        tube(trim,[x,8.57,z],[x+s*.99,8.17,z],.028,4);
        drum(x,8.61,z,.076,.1,trim);
      }
    }
    stripe(white,s*8.85,78.4,.15,28);
    stripe(white,0,78.4+s*14,17.85,.13);
    stripe(gold,s*4.7,65,.11,7);
    stripe(white,s*1.4,78.4,.46,4.68);
    for(let z=66;z<=90;z+=3)for(let j=0;j<4;j++)drum(s*(j*2.5+.7),8.6,z,.088,.024,shadow);
  }
  stripe(white,0,78.4,2.77,.45);
  for(let i=0;i<64;i++){
    const at=n=>[6.1*Math.cos(n*Math.PI/32),8.65,78.4+6.1*Math.sin(n*Math.PI/32)];
    tube(white,at(i),at(i+1),.076,4);
  }
  for(const z of [67,70,87.5,90,92.5])stripe(white,0,z,.16,1.82);
  drum(0,8.61,94,.075,5.9,shade);
}
