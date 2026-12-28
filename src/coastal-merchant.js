// Visual studies of Japanese-built ships. Only the proportions and type of
// deck equipment are references. The paint, fittings and layout are estimates.
// Single-hold coaster: https://www.jmuc.co.jp/rd/technical-review/assets/VOL6_b3_crp-crp-vr.pdf
// Grab unloader: https://yoshiei-s.com/ship/
// Product carriers: https://setochu.net/tanker/ and https://www.jmuc.co.jp/products/tanker/
// All three models use the existing 180 x 29 visual frame and its mast lights.
const sides=[-1,1];
const white=0xecebe0,shadow=0x9caead,steel=0x63797e,rail=0xc3cdc9,ink=0x182528;
const glass=0x213b48,ochre=0xe1aa50,oxide=0xa04735,orange=0xe66d2a;

// Stable for the lifetime of a contact, even as the camera or LOD changes.
// A style is never used for AIS classification, lights or navigation.
export function coastalAppearance(key,length,id,close){
  if(!['generalCargo','tanker','cargo','cargoFar','container'].includes(key)||length<45)return key;
  let mix=0;
  if(id!=null){
    for(const c of String(id))mix=(31*mix+c.charCodeAt(0))>>>0;
    if(mix%5===0)return key; // Keep some of the worldwide fleet in Japanese waters.
  }
  const lod=close?'':'Mid';
  if(key==='tanker')return 'jpTanker'+lod;
  if(key==='generalCargo'){
    if(length>155)return key;
    return (length<=100&&mix%3===0?'jpGrab':'jpCoaster')+lod;
  }
  return key==='cargoFar'?'jpFeederFar':'jpFeeder';
}

// Used only in the globe viewer, where there is no named voyage.
export function nearJapaneseCoast(lon,lat){
  return (lon>=130&&lon<=143&&lat>=32&&lat<=35.8)||
    (lon>=135&&lon<=146&&lat>35.8&&lat<=42)||
    (lon>=139&&lon<=146&&lat>42&&lat<=45.8)||
    (lon>=128.5&&lon<130&&lat>=30&&lat<=34)||
    (lon>=123&&lon<=131&&lat>=24&&lat<30);
}

// Aft house with open bridge wings, a glazed wheelhouse, an inclined
// exhaust casing and a raked tripod. Leave z=50 and forward clear of
// the bridge windows for the existing product carrier camera.
function deckhouse({box,loft,tube},d,stack,near){
  const top=d+14.5;
  box(white,0,d+6.95,63,18.6,13.9,20);
  box(white,0,top-.37,56.6,28.5,.86,11.8);
  if(near){
    loft(0,[[top,56.5,19,10,1.35,white],[top+1.45,56.5,19,10,1.35,white],
      [top+3.45,56.27,19.32,10.6,1.5,glass],[top+3.75,56.27,19.94,11,1.51,ink],
      [top+4.17,56.27,20,11.1,1.53,white]]);
    box(steel,0,top+4.2,56.3,18.3,.09,9.9);
    for(let i=-5;i<=5;i++)
      tube(white,[i*1.48,top+1.4,51.44],[i*1.51,top+3.45,50.91],.095,4);
    for(let i=0;i<4;i++){
      const y=d+1.15+i*3.27;
      box(shadow,0,y,63,19.45,.21,20.82);
      for(const s of sides){
        for(let j=0;j<5;j++){
          box(glass,s*(1+j*1.8),y+1.61,52.94,.9,1.01,.18);
          box(glass,s*9.31,y+1.61,55.4+j*3.46,.15,.94,1.08);
        }
        box(rail,s*9.69,y+.91,63,.09,.10,20.55);
        tube(white,[s*9.65,y,72.9],[s*9.65,y+3.27,69.25],.28,4);
      }
    }
  }else{
    box(white,0,top+1,56,19,2,10);
    box(glass,0,top+2.7,56,19.2,1.62,10.2);
    box(white,0,top+3.93,56,20,.67,10.6);
  }
  for(const s of sides){
    box(white,s*11.85,top+.7,51.2,4.8,1.36,.52);
    box(white,s*14.02,top+.71,56.6,.38,1.38,11.12);
    tube(shadow,[s*9.1,top-6,55.8],[s*13.8,top-.59,55.8],.34,4);
    if(near){
      for(let j=0;j<4;j++)tube(white,[s*9.53,top+1.42,53.1+j*2.27],[s*9.72,top+3.55,52.9+j*2.27],.108,4);
      box(steel,s*12.78,top+1.6,52.79,1.68,.8,1.26);
      for(let j=0;j<5;j++)box(glass,s*(.85+j*1.67),top+2.46,61.55,1.37,1.5,.24);
      // Enclosed lifeboats and paired gravity davits.
      loft(s*11.79,[[d+4.3,67,1.84,6,.82,oxide],[d+5.61,67,3.53,8.8,1.45,orange],
        [d+6.44,67,3.47,8.62,1.45,orange],[d+7.63,67,2.25,6.48,.93,orange]]);
      box(ink,s*13.43,d+6.46,66,.24,.63,2.48);
      for(const z of [64.3,69.7])tube(white,[s*9.21,d+10.6,z],[s*11.95,d+7.36,z],.19);
      tube(white,[s*5.72,top+4.2,55],[s*5.72,top+5.8,55],.19);
      tube(white,[s*5.72,top+5.75,55],[s*5.72,top+7.6,55],.92,8);
    }
  }
  if(near){
    loft(0,[[d,77,10.6,9.4,1.64,white],[d+12.4,77,10.6,9.4,1.64,white],
      [d+15.4,77.28,8.07,8.2,1.45,shadow],[d+21.3,78.57,7.43,7.24,1.38,stack],
      [d+22.65,78.82,7.3,6.99,1.38,ink]]);
    for(const s of sides){
      for(let j=0;j<6;j++)box(steel,s*5.34,d+8.21+j*.6,77,.18,.35,5.2);
      tube(ink,[s*1.56,d+22.51,78.82],[s*1.56,d+24.08,79.13],1.02,10);
      tube(white,[s*2.66,top+4.2,59.8],[0,top+11.02,55.8],.16);
      tube(steel,[s*8.2,top+4.2,59.8],[0,top+12.1,55.8],.046,4);
    }
  }else{
    box(white,0,d+6,77,10.6,12,9.4);
    box(stack,0,d+16.78,78,7.8,9.64,7.33);
    box(ink,0,d+22,78,7.9,1.44,7.43);
  }
  box(white,0,top+8.34,55.8,.51,8.44,.51);
  box(steel,0,top+13.07,55.8,.19,1.07,.19);
  for(const y of [top+7.11,top+10.75]){
    box(white,0,y,55.8,7.8,.22,.85);
    if(near)box(rail,0,y+.53,55.66,4.95,.34,.53);
  }
}

function hatch({box},d,z,len,w,panels,near){
  box(ink,0,d+.94,z,w,1.88,len);
  box(0x984f3d,0,d+2.32,z,w+.36,.95,len+.32);
  if(!near)return;
  for(let i=0;i<=panels;i++){
    const p=z+len*(i/panels-.5);
    box(0x633a32,0,d+2.84,p,w,.13,.25);
    for(const s of sides)box(shadow,s*(w/2+.23),d+1.92,p,.43,.6,.42);
  }
  for(const s of sides)box(rail,s*(w/2+.3),d+1.56,z,.39,.19,len+.66);
}

function grabCrane({box,tube},d,near){
  // A single, forward-stowed lattice boom above the main hold.
  box(steel,0,d+2.42,6,8.3,4.84,8.6);
  box(ochre,0,d+7.74,6,9.23,5.8,10.8);
  box(glass,3.56,d+10.25,1,3.15,3.76,4.44);
  box(ochre,3.56,d+12.25,1,3.53,.56,4.92);
  const boom=(s,h,t)=>[s*(1.71-.98*t),d+8.35+1.33*h-t*(2.2+.46*h),2-62*t];
  for(const s of sides){
    const crown=[s*.88,d+18,8];
    tube(ochre,[s*2.6,d+10,1],crown,.46,4);
    tube(ochre,[s*2.6,d+10,11],crown,.36,4);
    tube(ink,crown,boom(s,1,1),.105,4);
    if(!near){tube(ochre,boom(s,0,0),boom(s,0,1),.92,4);continue;}
    for(const h of sides)tube(ochre,boom(s,h,0),boom(s,h,1),.25,4);
    for(let j=0;j<14;j++){
      const h=j%2?1:-1;
      tube(ochre,boom(s,h,j/14),boom(s,-h,(j+1)/14),.14,4);
      tube(ochre,boom(s,1,j/14),boom(-s,1,(j+1)/14),.13,4);
    }
    tube(steel,boom(s,-1,1),[s*1.6,d+1.54,-60],.16,4);
  }
  box(ochre,0,d+3.05,-60,3.6,4.11,3.13);
}

function cargoPipes({box,tube},d,near){
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(1.36+1.03*j),y=d+1.25+.13*j;
      box(j===0?rail:shadow,x,y,-9,.58,.58,120);
      box(rail,s*(7.38+j*.47),d+1.64,-12+j*2.54,11.7-j*.94,.52,.52);
      if(near){
        for(let k=0;k<6;k++)box(steel,x,y,-59+k*19,.73,.73,.33);
        tube(ink,[s*12.97,d+1.64,-12+j*2.54],[s*13.36,d+1.64,-12+j*2.54],.55,8);
      }
    }
    if(near)for(const z of [-59,-38,-21,4,21,39]){
      box(steel,s*5,d+.67,z,2.82,1.34,3.24);
      tube(rail,[s*5,d+1.3,z],[s*5,d+1.87,z],1.19,8);
      tube(rail,[s*8.65,d,z],[s*8.65,d+3.7,z],.19);
      box(oxide,s*8.65,d+3.77,z,.83,.4,.83);
      box(rail,s*7.55,d+.44,z,8.15,.31,.34);
    }
  }
  box(steel,0,d+2.59,-9,1.9,.23,121);
  if(near)for(const s of sides){
    for(let k=0;k<16;k++)box(shadow,s*.91,d+1.91,-68+7.91*k,.12,3.82,.13);
    box(rail,s*.91,d+3.8,-9,.103,.115,121);
  }
  // Offset hose-handling crane at the midships manifold.
  tube(ochre,[5,d,-3],[5,d+7.97,-3],.96,6);
  box(ochre,5,d+8.31,-3,3.38,2.6,4.3);
  tube(ochre,[5,d+8.7,-4.6],[5,d+4.8,-25],.6,4);
  tube(ochre,[5,d+8.7,-4.6],[5,d+12.4,-2],.33,4);
  tube(ink,[5,d+12.4,-2],[5,d+4.8,-25],.078,4);
  box(ochre,5,d+2.42,-25,.36,4.84,.46);
}

export function coastalMerchant(g,type,near){
  const {hull,box,tube}=g;
  const tanker=type==='jpTanker',grab=type==='jpGrab';
  const d=tanker?8:10;
  const side=tanker?0x243e4b:grab?0x285957:0x303a43;
  const deck=tanker?0x347b6c:grab?0x606a64:0x43776c;
  const stations=[[-90,.19,d+3.85,6.5],[-86,6.46,d+3.46,4],[-80,10.31,d+3.21,2.2],
    [-73.1,12.44,d+3,1.1],[-73,12.45,d,1.1],[-60,14.5,d],[64,14.5,d],
    [80,14.13,d,-.56],[87,13.14,d,-1.3],[90,11.82,d,-2.45]];
  hull(stations,near?[[-.73,.71],[.095,.975,oxide],[.13,.98,ink],[.91,1,side],
    [.944,1,rail],[1,1,side]]:[[-.6,.85],[.11,.989,oxide],[1,1,side]],deck);
  deckhouse(g,d,tanker?0x146d71:grab?0xb76538:0x416689,near);
  if(tanker)cargoPipes(g,d,near);
  else if(grab){
    hatch(g,d,-29,55,21.7,8,near);
    hatch(g,d,30,27,21.7,4,near);
    grabCrane(g,d,near);
  }else hatch(g,d,-10,112,21.9,15,near);
  box(white,0,d+6.26,-80,.59,6.14,.59);
  box(white,0,d+7.6,-80,6.84,.23,.64);
  if(!near)return;
  for(const s of sides){
    tube(white,[s*3.24,d+3.28,-78],[0,d+7.2,-80],.19,4);
    for(const z of [-78.5,86]){
      const y=d+(z<0?3.2:0);
      box(steel,s*5.55,y+.56,z,3.67,1.12,2.45);
      tube(ink,[s*5.55,y+1,z],[s*5.55,y+2.14,z],1.05,8);
    }
    for(let i=1;i<stations.length;i++){
      const [z0,w0,h0]=stations[i-1],[z1,w1,h1]=stations[i];
      const post=(t,h)=>[s*(w0+(w1-w0)*t-.18),h0+(h1-h0)*t+h,Math.max(-89.9,Math.min(89.9,z0+(z1-z0)*t))];
      tube(rail,post(0,1.13),post(1,1.13),.079,4);
      for(let j=0;j<z1-z0;j+=4.4)tube(rail,post(j/(z1-z0),0),post(j/(z1-z0),1.13),.063,4);
    }
    for(const z of [-56,-35,-15,8,27,45,60])box(ink,s*13.53,d+.41,z,1.2,.82,1.5);
  }
}
