// Four spherical tanks, LOA 289.50, moulded beam 49, depth 27, draught 11.9 m.
// https://www.khi.co.jp/pressrelease/detail/c3040413-1.html
// The equal-volume sphere diameter is about 41.3 m. Weather covers, deck
// layout, colour scheme, rig and other above-water dimensions are estimates.
export function lngCarrier({hull,loft,box,tube,quad,sphereSkin}){
  const d=15.1,ends=[-1,1],navy=0x203749,boot=0x162832,oxide=0x973d31;
  const deck=0x437571,teal=0x156367,ivory=0xf3f3ea,pearl=0xcad6d8,grey=0x899da3;
  const frame=0x5b757f,iron=0x42505b,glass=0x143448,orange=0xee692c,brass=0xe1ac53;
  const stations=[
    [-144.75,.23,19.5,8],[-142,5.1,19.35,6],[-137,10.3,19.05,4.2],
    [-128,15.8,18.65,2.5],[-116,20.2,18.3,1.3],[-108,21.9,18.2,.5],
    [-106.8,22.2,d],[-94,23.6,d],[-78,24.5,d],[98,24.5,d],
    [116,24.1,d],[129,23.1,d],[139,20.8,d,-1.5],[144.75,17.6,d,-3.8]];
  hull(stations,[[-11.9/d,.67],[-.3,.92,oxide],[.07,.957,oxide],[.135,.968,boot],
    [.74,.995,navy],[.93,1,navy],[.966,1,0x324d5b],[1,1,teal]],deck,-11.9);
  // Raised forecastle, mooring gear, bulwarks and stern fairleads.
  for(const s of ends){
    for(let i=1;i<stations.length;i++){
      const [z,x,y]=stations[i-1],[z2,x2,y2]=stations[i];
      const a=[s*(x-.15),y,Math.max(z,-144.66)],b=[s*(x2-.15),y2,Math.min(z2,144.66)];
      const c=[a[0],y+1.15,a[2]],e=[b[0],y2+1.15,b[2]];
      if(i<=6||i>=12)quad(navy,a,b,e,c);
      tube(pearl,c,e,.07,4);
      const n=Math.ceil((z2-z)/6);
      for(let j=0;j<n;j++){
        const t=j/n;
        box(grey,a[0]+(b[0]-a[0])*t,y+(y2-y)*t+.54,a[2]+(b[2]-a[2])*t,.105,1.12,.105);
      }
    }
    for(const [z,y,w] of [[-125,18.65,6.7],[-113,18.3,14.3],[134,d,11.5]]){
      const x=w*s;
      box(iron,x,y+.27,z,5.1,.58,3.7);
      tube(frame,[x-2.3,y+1.15,z],[x+2.3,y+1.15,z],.75,10);
      for(const offset of [-2,-.35,2])tube(teal,[x+offset,y+1.15,z],[x+offset+.2,y+1.15,z],1,10);
    }
    tube(boot,[6*s,18.7,-125],[3*s,19.5,-140],.26,6);
    for(const z of [-82,-30,18,70,110,135]){
      const x=s*(z>120?19:z>100?21:22.5);
      box(iron,x,d+.17,z,1.4,.32,3.6);
      for(const b of [-1,1])tube(boot,[x,d+.3,z+b],[x,d+1.28,z+b],.37,7);
    }
    for(const x of [5,12])box(boot,s*x,12.8,144.2,2.65,1.25,.29);
    // Recessed hawse pipes follow the rake and flare of the stem.
    tube(iron,[s*9.1,14.8,-136.9],[s*10.64,14.8,-137.8],1.38,12);
    tube(boot,[s*10.5,14.8,-137.7],[s*10.76,14.8,-137.9],.92,12);
    tube(iron,[s*9.62,14.7,-138.3],[s*9.15,12.2,-138.05],.25);
    tube(iron,[s*8.05,12.32,-139.15],[s*10.8,12.32,-136.7],.33,5);
  }
  box(navy,0,d+.5,144.57,35,1,.28);
  box(pearl,0,d+1.1,144.56,35,.16,.32);

  // Smooth insulated covers with plate seams, base skirts and service trunks.
  const radius=21.1,cy=11.55,N=40,step=Math.PI*2/N;
  for(const z of [-79,-34.5,10,54.5]){
    const point=(h,t,r=radius)=>[r*Math.cos(h)*Math.sin(t),cy+r*Math.sin(h),z+r*Math.cos(h)*Math.cos(t)];
    const start=Math.asin((d+1.42-cy)/radius),top=Math.acos(2.12/radius);
    const skin=(h,H,r,t,T,tint)=>quad(tint,point(h,t,r),point(h,T,r),point(H,T,r),point(H,t,r));
    for(const [y,r,tint] of [[d+.32,21,iron],[d+1.24,20.7,grey],[d+1.41,20.83,pearl]]){
      tube(tint,[0,y-.92,z],[0,y,z],r,N);
    }
    sphereSkin(0,cy,z,()=>{
      for(let j=0;j<12;j++){
        const h=start+(top-start)*j/12,H=start+(top-start)*(j+1)/12;
        for(let i=0;i<N;i++){
          const t=i*step,T=t+step;
          const tint=j===0?0xb8c8cb:j===1?0xd2dadc:(i+j)%3?0xe7ecea:0xe3e8e7;
          skin(h,H,radius,t,T,tint);
          if(j%3===2)skin(H-.004,H,radius+.022,t,T,0xadbcc1);
          if(!(i%2))skin(h,H,radius+.023,t,t+.004,0xb1c1c6);
        }
      }
    });
    tube(grey,[0,32.3,z],[0,32.92,z],2.46,16);
    tube(pearl,[0,32.9,z],[0,34.1,z],1.77,14);
    box(frame,0,34.1,z,6.5,.32,5.6);
    for(const s of ends){
      box(pearl,3.08*s,35.22,z,.11,.11,5.6);
      for(const shift of [-2.7,0,2.7])box(pearl,3.08*s,34.66,z+shift,.09,1.2,.09);
      tube(iron,[s*1.98,34.2,z],[s*1.98,35.99,z],.29);
      tube(orange,[s*1.98,35.97,z],[s*1.98,36.17,z],.39);
    }
  }
  // A raised access gangway links the four dome platforms to the deckhouse.
  box(frame,0,34.29,-8,2.95,.45,188);
  for(let z=-100;z<86;z+=2){
    box(z%10===0?pearl:grey,0,34.53,z,2.56,.045,.085);
  }
  for(const s of ends){
    box(brass,s*1.11,34.543,-8,.09,.055,188);
    box(ivory,s*1.4,35.51,-8,.11,.11,188);
    box(grey,s*1.4,34.95,-8,.07,.07,188);
    for(let z=-102;z<=85;z+=4)box(pearl,s*1.4,35,z,.08,1.09,.08);
    for(const z of [-102,-56.75,-12.25,32.25,77]){
      tube(grey,[s*.98,d,z],[s*.98,34.1,z],.27);
      for(const y of [16,22,28])tube(grey,[s*.94,y,z],[s*3.8,y+5.7,z],.15,4);
      tube(iron,[s*3.8,d,z],[s*3.8,34.15,z],.235);
      box(pearl,s*2.38,34,z,3.4,.25,1.5);
    }
    // Pipe racks along the shoulders. Repeated saddles and three transverse
    // headers connect the insulated cargo lines to the loading manifolds.
    for(let z=-103;z<83;z+=6.8){
      box(iron,22*s,d+.79,z,.32,1.6,.42);
      box(grey,22*s,d+1.5,z,2.35,.23,.36);
    }
    for(const [x,r,c] of [[21.36,.34,pearl],[22.2,.31,ivory],[22.98,.23,grey]]){
      tube(c,[s*x,d+1.65+r,-100],[s*x,d+1.65+r,82],r,8);
      for(const z of [-56.75,-12.25,32.25,77])
        tube(frame,[s*x,d+1.65+r,z-.15],[s*x,d+1.65+r,z+.15],r+.065,8);
    }
    for(const z of [-56.75,-12.25,32.25]){
      tube(pearl,[0,d+2.5,z],[21.4*s,d+2.5,z],.37);
      tube(pearl,[s*.44,d+2.45,z],[s*.44,33.9,z],.37);
    }
    box(teal,s*22.35,d+2.85,-12,4.2,.46,19);
    for(let i=-2;i<=2;i++){
      const z=-12+i*3.3;
      tube(pearl,[s*21,d+3.07,z],[s*21,d+4.66,z],.48,8);
      tube(pearl,[s*21,d+4.66,z],[s*23.79,d+4.66,z],.48,8);
      tube(i===0?orange:iron,[s*23.72,d+4.66,z],[s*24,d+4.66,z],.66,10);
    }
    // Folded hose handling crane by each manifold.
    const x=s*17.4,z=-12.25;
    tube(brass,[x,d,z],[x,23,z],1.16,8);
    box(brass,x,24,z,3.5,2.9,3.35);
    box(glass,x+s*1.78,24.4,z,.18,1,2);
    tube(brass,[x,24.4,z],[s*3,25.6,z],.56,4);
    tube(iron,[x,27.5,z],[s*3,25.67,z],.08,4);
    tube(brass,[x,24,z],[x,27.6,z],.21);
  }
  for(const z of [-102,77]){
    tube(pearl,[0,31,z],[0,38.05,z],.39);
    tube(orange,[0,37.9,z],[0,38.33,z],.45);
  }
  // Inclined ladders and landings on the forward end of the trunk.
  for(let j=0;j<3;j++){
    const a=j%2?-3.25:3.25,b=-a,y=d+j*6.4;
    box(frame,b,y+6.4,-103.3,2.4,.23,2.7);
    for(const z of [-104,-102.55]){
      tube(iron,[a,y,z],[b,y+6.4,z],.155,4);
      tube(pearl,[a,y+1,z],[b,y+7.4,z],.07,4);
    }
    for(let i=0;i<16;i++)box(grey,a+(b-a)*i/16,y+.4*i,-103.27,.42,.1,1.45);
  }

  // Seven deck tiers, recessed windows, bridge wings and a raked wheelhouse.
  loft(0,[[d,101,35,33,2,ivory],[22,101,35,33,2,ivory],[22.6,101,35.5,33.5,2,pearl]]);
  loft(0,[[22.55,97,30,24,1.4,ivory],[39.6,97,30,24,1.4,ivory]]);
  for(let j=0;j<7;j++){
    const low=j<2,y=17.25+j*3.43,x=low?17.5:15,z=low?84.5:85;
    const length=low?33:24;
    box(pearl,0,y+1.3,z+length/2,2*x+.6,.25,length+.6);
    for(const s of ends){
      for(let i=0;i<6;i++){
        if(i!==3)box(glass,s*(2.1+i*2.17),y,z-.04,1.23,1.11,.11);
        box(glass,s*(x+.03),y,z+2.7+i*3.52,.12,1.04,1.4);
      }
      if(!low){
        box(iron,s*13.5,y,109.06,1.64,2.13,.22);
        box(grey,s*14.45,y-1.68,110.12,2.84,.19,2.5);
      }
    }
  }
  loft(0,[[39.5,90,46,13,1.28,pearl],[40.58,90,48.6,14,1.14,ivory],
    [42.95,89.56,48.8,14.7,1.12,glass],[43.52,89.5,49,15,1.16,ivory],[43.72,89.5,48.8,14.8,1.1,deck]]);
  for(let i=-11;i<=11;i++)tube(ivory,[i*2.02,40.55,82.95],[i*2.02,42.98,82.14],.092,4);
  for(const s of ends){
    for(let i=0;i<4;i++)box(ivory,24.35*s,41.75,85.1+2.74*i,.16,2.35,.21);
    tube(pearl,[15*s,30,90],[22.62*s,39.6,90],.4,4);
    // Enclosed lifeboat on a pair of davits.
    const x=s*20;
    loft(x,[[21.5,103.5,1.7,7,.7,oxide],[22.8,103.5,4.22,11.45,1.86,orange],
      [24,103.5,4.05,10,1.63,0xff9542],[24.65,104,2.4,4,.8,glass],
      [24.94,104,2.6,4.32,.8,ivory]]);
    for(const z of [99,108]){
      tube(ivory,[s*17,19,z],[s*18.4,26,z],.26,4);
      tube(ivory,[s*18.4,26,z],[x,25.9,z],.25,4);
      tube(iron,[x,25.9,z],[x,23.4,z],.09);
    }
    for(const z of [114,120])box(pearl,s*10.3,22.78,z,4.45,6.5,4.18);
    for(let j=0;j<5;j++)box(iron,s*10.3,23+j*.54,122.14,3.7,.24,.12);
    for(const x1 of [4.6,13,18.6])tube(pearl,[x1*s,43.7,91.4],[x1*s,47.6,91.4],.076,4);
    tube(pearl,[s*9,43.72,93],[s*9,45.5,93],.47,8);
    tube(ivory,[s*9,45.42,93],[s*9,47.55,93],1.24,10);
    tube(pearl,[s*9,47.5,93],[s*9,47.83,93],.93,10);
  }
  loft(0,[[d,119,13,16,1.6,teal],[33,119,13,16,1.6,teal],[36,120,12.7,15,1.6,0x84beb8],
    [38,121,12.5,14,1.5,teal],[41.5,121.4,12.4,13.9,1.5,boot]]);
  for(const s of ends){
    tube(iron,[s*2.9,41.32,121],[s*2.9,42.4,121],2.07,12);
    tube(boot,[s*2.9,42.3,121],[s*2.9,42.54,121],1.74,12);
    for(let j=0;j<6;j++)box(boot,6.53*s,27+j*.7,119,.14,.37,9.32);
    box(grey,s*9.8,39.9,114,4.5,.33,20);
    for(const x of [7.7,11.9]){
      box(pearl,s*x,41,114,.12,.12,20);
      for(let z=104;z<125;z+=4)box(grey,s*x,40.5,z,.1,1,.1);
    }
    tube(grey,[s*9,38.5,107],[s*10,39.83,107],.23);
    for(const z of [115,120])tube(grey,[s*6,32,z],[s*10,39.83,z],.23);
  }
  // Paired stays, radar yards and masthead light platforms.
  for(const [z,y,top] of [[-126.8,18.5,36.25],[95,43.7,56]]){
    tube(pearl,[0,y,z],[0,top,z],.31,8);
    for(const s of ends){
      tube(ivory,[s*3.23,y,z],[0,top-3.3,z],.19,6);
      tube(iron,[s*5.15,y,z-2.5],[0,top-1,z],.044,4);
    }
    for(const [drop,w] of [[6,10.5],[3.5,6.1],[1.85,2.9]]){
      box(pearl,0,top-drop,z,w,.23,.44);
      box(iron,0,top-drop+.25,z-.33,1.7,.26,1.3);
    }
  }
}
