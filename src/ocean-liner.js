// Four-funnel Atlantic liner. Model dimensions in metres, period fittings illustrative.
export function oceanLiner({hull,loft,tube,box,quad}){
  const black=0x1b212a,white=0xf3eee3,teak=0xb68c63,ink=0x22313e,brass=0xc79042,wire=0x453d37;
  const ends=[[-134.55,.1,13.7,2],[-126,3.1,13.2,1],[-112,7.1,12.7],[-100,10.2,12],
    [-80,13.1,11.3],[-61,14.1,11],[60,14.1,11],[79,13.8,11.3],[99,12,11.85],
    [116,9.8,12.25,-3],[126,7.6,12.5,-6],[132,4.8,12.7,-7],[134.55,.45,12.8,-8]];
  hull(ends,[[-.36,.86],[.045,.98,0x9b3927],[.33,1,black],[.932,1,black],[.954,1,brass],[1,1,black]],teak);
  for(const [i,[z,b,h]] of ends.entries()){
    if(!i)continue;
    const [u,a,k]=ends[i-1];
    for(const s of [-1,1]){
      tube(white,[s*a,k+.54,u],[s*b,h+.54,z],.084,4);
      if(i<3||i>9)continue;
      const row=(v,y)=>[s*(a+(b-a)*(v-u)/(z-u)+.035),y,v];
      for(let p=u+.65;p<z-.4;p+=2.15)for(const y of [5.1,7.7,9.3]){
        quad(y===9.3?0xb4aa90:0x7e8684,row(p,y),row(p+.45,y),row(p+.45,y+.39),row(p,y+.39));
      }
    }
  }
  function house(z,b,w,l,t){
    loft(0,[[b,z,w,l,1,white],[t-.25,z,w,l,1,white],[t,z,w+.2,l+.2,1,teak]]);
  }
  house(5,10.8,26.25,172,14.1);
  house(0,14,25.3,158,18.5);
  house(-70,18.3,22,16,21.9);
  house(2,18.3,14,123,20.3);
  house(109,11.85,16,20,14.35);
  box(ink,0,20.63,-78.05,21.7,1.19,.13);
  box(white,0,21.69,-76.5,27.6,.3,4);
  for(let x=-10;x<=10;x+=2)box(white,x,20.63,-78.16,.18,1.32,.17);
  for(const s of [-1,1]){
    for(const [x,y,z,l,stride] of [[13.14,12.4,5,168,2.15],[12.67,15.56,0,154,2.6],[7.02,19.3,2,120,3.1]]){
      box(ink,s*x,y,z,.08,1.13,l);
      for(let j=-l/2;j<=l/2;j+=stride)box(white,s*(x+.06),y,z+j,.12,1.21,.28);
    }
    box(white,13.25*s,18.13,0,.3,.43,156);
    box(ink,s*11.06,20.63,-70,.15,1.16,13.9);
    for(const z of [-64,-53,-42,-31,30,41,52,63]){
      const x=11.7*s;
      loft(x,[[18.85,z,1.8,6.7,.7,teak],[19.9,z,2.94,9.2,1.37,white],[20.1,z,2.8,9,1.34,0xd4c3a1]]);
      for(const d of [-3.4,3.4]){
        tube(white,[s*13.3,18.45,z+d],[s*13.3,20.6,z+d],.13);
        tube(white,[s*13.3,20.6,z+d],[x,21.16,z+d],.12);
      }
    }
    for(const z of [-52,-35,-19,1,19,37,54]){
      tube(white,[s*5,20,z],[s*5,22.7,z],.7,8);
      tube(white,[s*5,22.6,z],[s*5,22.6,z-.98],.87,8);
    }
    for(const z of [-86,88,100]){
      tube(white,[s*9,12,z],[s*9,19,z],.54);
      tube(white,[s*9,18.5,z],[s*10,16.6,z+6],.26);
    }
  }
  for(const z of [-50,-16,18,52]){
    const at=y=>[0,y,z+(y-20)*.103];
    tube(black,at(19.97),at(21.2),4.24,20);
    tube(0xe2ab68,at(21.2),at(36),3.86,24);
    tube(black,at(36),at(42.7),3.91,24);
    tube(0x101318,at(42.7),at(42.92),4.01,24);
    for(const s of [-1,1])for(const d of [-1,1])
      tube(wire,[s*3.1,35.85,z+1.6],[s*10,18.52,z+d*11],.048,4);
  }
  for(const z of [-98,96]){
    box(teak,0,12.95,z,9,1.1,11);
    tube(0x926445,[0,13,z],[0,37,z+2],.54,9);
    tube(0x875d37,[0,37,z+2],[0,52,z+3],.26,8);
    tube(wire,[-8,37,z+2],[8,37,z+2],.17);
    for(const s of [-1,1]){
      tube(wire,[0,45,z+2.5],[s*9,12,z+4],.055,4);
      tube(wire,[0,47,z+2.7],[s*1.2,13,z<0?-131:131],.058,4);
    }
  }
  for(const s of [-1,1])tube(wire,[s*4,37,-96],[s*4,37,98],.045,4);
}
