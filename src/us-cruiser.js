import * as T from 'three';
import {matteEnamel} from './paint.js';

// Civilian ship-handling simulator. Original exterior silhouette in metres.
// Published length/beam: https://www.surfpac.navy.mil/Warships/By-Class/Cruiser/
// Deck stations and eye heights are approximate. No moving equipment.
let geometry;
const paint=matteEnamel(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}));
export function makeCruiser(builder){
  if(!geometry){
    model(builder);
    geometry=builder.build();
  }
  const group=new T.Group();
  group.add(new T.Mesh(geometry,paint));
  return group;
}

function model({hull,box,loft,quad,tri,tube}){
  const hullGray=0x818c96,gray=0x929da6,light=0xaab4bc,white=0xd9deda;
  const dark=0x222e38,glass=0x102633,steel=0x697783,deck=0x505c66;
  const rail=0xb2bcc2,shadow=0x414e5a,trim=0x737f89,black=0x1c2328;
  const sides=[-1,1],tau=Math.PI*2;
  const post=(c,x,z,y,h,r,n=8)=>tube(c,[x,y,z],[x,y+h,z],r,n);
  const bar=(a,b,r=.045,c=rail)=>tube(c,a,b,r,4);
  function fence(a,b,count){
    const p=(t,h)=>a.map((v,k)=>v+(b[k]-v)*t+(k===1?h:0));
    for(const h of [.51,1])bar(p(0,h),p(1,h),.028);
    for(let i=0;i<=count;i++)bar(p(i/count,0),p(i/count,1));
  }
  function dome(x,z,y,r){
    post(steel,x,z,y,.23,r*.94);
    post(white,x,z,y+.23,r*.62,r,12);
    const pt=(i,k)=>[x+r*Math.cos(tau*i/12)*Math.cos(k),y+.23+r*(.62+Math.sin(k)),z+r*Math.sin(tau*i/12)*Math.cos(k)];
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const a=j*tau/16,b=a+tau/16;
      quad(white,pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b));
    }
  }
  function vent(x,y,z,h,l,n){
    box(shadow,x,y,z,.065,h,l);
    for(let i=0;i<n;i++)box(trim,x+Math.sign(x)*.045,y+h*((i+.5)/n-.5),z,.06,.42*h/n,l);
  }
  // Raised bow, near-vertical midbody and low transom. The last column
  // rakes the stem back at the waterline.
  const stations=[
    [-86.41,.09,9.35,9],[-83.5,1.23,9.07,7.6],[-80,2.6,8.81,6.25],
    [-75,4.16,8.49,4.92],[-69,5.56,8.17,3.45],[-62,6.78,7.95,2.53],
    [-54,7.58,7.75,1.56],[-45,8.06,7.6,.64],[-37,8.28,7.56,.26],
    [-22,8.38,7.55],[3,8.38,7.55],[23,8.38,7.55],[34,8.32,7.55],
    [35,8.3,7.55],[36,8.28,5.56],[53,8.2,5.56],[68,7.99,5.56,-.65],
    [78,7.83,5.56,-1],[84.6,7.45,5.56,-1.8],[86.41,6.64,5.56,-2.45]
  ];
  hull(stations,[[-.51,.72],[-.065,.911,0x723932],[.069,.936,black],
    [.22,.954,trim],[.66,.99,hullGray],[.945,1,hullGray],[.986,1,gray],[1,1,steel]],deck);
  for(let i=1;i<stations.length;i++){
    const [a,x,h]=stations[i-1],[b,w,k]=stations[i];
    for(const s of sides){
      const p=[s*(x-.08),h,a],q=[s*(w-.08),k,b];
      if(a>=36&&a<53){
        bar(p,q,.115,trim);
        for(let j=0;j<14;j++)box(light,8.16*s,5.68,a+1.2*j,.19,.22,.12);
      }else fence(p,q,Math.ceil((b-a)/2.75));
      if(i>1)quad(steel,p,[p[0]-s*.32,h+.02,a],[q[0]-s*.32,k+.02,b],q);
    }
  }
  fence([-6.5,5.56,86.3],[6.5,5.56,86.3],7);
  for(const s of sides){
    for(const z of [-77,-73]){
      post(black,s*1.8,z,8.55,.48,.35);
      post(steel,s*1.8,z,9.03,.08,.43);
    }
    bar([s*.6,9.25,-82],[s*1.8,8.84,-77],.11,black);
    for(const z of [-50,-46,58,66,81,83])post(steel,6*s,z,z<0?7.64:5.56,.47,.26);
    for(const z of [-26,-10,4,19,27]){
      const x=s*8.32;
      box(shadow,x,5.42,z,.11,1.1,2.25);
      box(gray,x+s*.02,5.23,z,.11,.55,2.26);
    }
  }
  post(gray,0,-85.35,9.15,4.6,.085);
  post(gray,0,85.6,5.56,4.1,.088);

  // Low static deck silhouettes, unmarked fore and aft.
  for(const s of sides){
    const y=s<0?8:5.56,z=s<0?-67:75;
    post(steel,0,z,y-.2,.65,2.9,18);
    loft(0,[[y+.38,z,4.85,5.24,.72,gray],[y+2.98,z-1*s,3.72,4.03,.76,gray],
      [y+3.11,z-s,3.62,4,.7,light]]);
    bar([0,y+2,z+s*.95],[0,y+2.74,z+s*8.7],.15,gray);
    const central=s<0?-52:62.5;
    box(steel,0,y+.13,central,8.35,.9,8.3);
    box(trim,0,y+.61,central,8.05,.09,8.0);
    for(let j=0;j<8;j++)box(gray,0,y+.68,central+j-.5*7,7.76,.07,.79);
    for(let j=0;j<=8;j++)box(steel,j*.96-3.84,y+.72,central,.075,.03,8);
  }

  // Two tall deckhouses separated by recessed boat bays.
  loft(0,[[7.4,-26.65,14,23,.65,gray],[12.5,-26.65,14,23,.65,gray],
    [12.74,-26.65,14.13,23.2,.7,steel],[17.7,-26.65,13.66,22.9,.65,gray]]);
  loft(0,[[7.43,19.3,14.42,31.7,.43,gray],[12.66,19.3,14.42,31.7,.43,gray],
    [12.91,19.3,14.5,31.77,.43,steel],[14.42,19.3,14.12,31.66,.45,gray]]);
  box(gray,0,16.75,22.8,13.1,5.8,16.1);
  box(steel,0,19.84,22.8,13.32,.38,16.42);
  box(gray,0,9.12,-6.2,8.74,3.29,22);
  // Four contrasting octagonal panels. Their positions are visual estimates.
  function panel(x,y,z,nx,nz){
    const pt=(i,r,d)=>[x+nz*r*Math.sin((i+.5)*tau/8)+nx*d,y+r*Math.cos((i+.5)*tau/8),z-nx*r*Math.sin((i+.5)*tau/8)+nz*d];
    for(let i=0;i<8;i++){
      quad(steel,pt(i,2.65,0),pt(i+1,2.65,0),pt(i+1,2.52,.16),pt(i,2.52,.16));
      quad(light,pt(i,2.52,.16),pt(i+1,2.52,.16),pt(i+1,2.34,.17),pt(i,2.34,.17));
      tri(0xbfc2bc,pt(i,2.34,.17),pt(i+1,2.34,.17),[x+.17*nx,y,z+.17*nz]);
    }
  }
  panel(-.1,14.62,-38.24,0,-1);panel(7.04,14.63,-30,1,0);
  panel(.1,17.04,30.94,0,1);panel(-6.66,17.04,24,-1,0);

  // Bridge brow, angled glass, bridge wings and window mullions.
  const profile=(y,w,l,c)=>[y,-32.58,w,l,1.79,c];
  loft(0,[profile(17.53,13.86,11.3,gray),profile(18.09,14.18,11.5,steel),
    profile(18.71,13.44,11.1,gray),profile(20.31,14,11.84,glass),
    profile(20.52,14.5,12.14,light),profile(20.76,14.4,12.12,steel)]);
  for(let i=-5;i<=5;i++)bar([i*.988,18.63,-38.14],[i*1.045,20.35,-38.54],.068,light);
  for(const s of sides){
    for(let z=-36.8;z<=-28.5;z+=1.12)bar([s*6.75,18.63,z],[s*7.05,20.35,z],.063,light);
    box(gray,s*7.28,17.99,-34.73,2.04,.41,6.72);
    fence([s*8.27,18.18,-37.93],[s*8.27,18.18,-31.4],4);
    box(steel,s*7.52,18.55,-37.91,1.57,.78,.21);
    post(black,s*7.6,-36,18.18,1.36,.14);
    dome(s*4,-31,20.78,.94);
    post(light,s*5.4,-29,20.78,4.68,.056);
    // Hatches, ventilation banks and walkway details.
    for(const [x,z] of [[7,-34],[7,-23],[7.21,7],[7.21,19],[7.21,32]]){
      box(shadow,s*x,8.82,z,.09,2.15,1.08);
      box(light,s*(x+.04),8.82,z,.065,2,.95);
      for(let j=0;j<2;j++)box(trim,s*(x+.08),8.55+j*.65,z-.34,.08,.11,.25);
    }
    for(const z of [-20,-25,12,16,24,28])vent(s*(z<0?7:7.23),10.93,z,1.86,2.89,7);
    for(const z of [-29,-9,21,33])post(0xda683c,s*7.5,z,8.24,.62,.265);
    for(const z of [-17,1.4,15])for(let j=0;j<3;j++){
      const p=z+j*1.26,x=s*5.9;
      const y=z<0?8.44:9.8;
      tube(white,[x-.67,y,p],[x+.67,y,p],.47,9);
      tube(trim,[x-.07,y,p],[x+.07,y,p],.48,9);
    }
    // Rescue boat in a davit recess.
    loft(s*5.99,[[8.32,-5.6,1.32,5.5,.4,steel],[9.19,-5.85,2.51,8,.85,dark],
      [9.49,-5.85,2.51,8,.85,black],[9.57,-5.85,2.08,7.49,.74,steel]]);
    box(gray,s*5.99,10,-5,1.28,.88,1.43);
    for(const z of [-9,-2.4])bar([s*4.4,7.58,z],[s*6.51,11.89,z],.14,gray);
  }

  // Split uptakes, dark raked caps, intake grilles.
  for(const [z,y] of [[-12.55,10.53],[8.34,14.25]]){
    loft(0,[[y,z,10.22,8.9,.7,gray],[16.93,z,10.22,8.9,.7,gray],
      [18.3,z+.42,7.45,7.15,1.04,gray],[20.4,z+.9,7.4,6.84,1.1,gray],
      [21.55,z+1.14,7.35,6.67,1.2,black]]);
    for(const s of sides){
      vent(5.11*s,15.69,z,2.24,6.96,9);
      post(black,s*1.69,z+1.36,21.5,.38,1.29,14);
      post(dark,s*1.69,z+1.36,21.89,.02,1.04,14);
    }
  }
  for(const [z,base,top] of [[-22.42,17.7,38],[19.1,20.03,34.2]]){
    const t=(i,s,q)=>[s*(2.59-i*.35),base+(top-base)*i/6,z+q*(2.24-i*.31)+i*.21];
    for(const s of sides)for(const q of sides){
      bar(t(0,s,q),t(6,s,q),.174,gray);
      for(let i=0;i<6;i++){
        bar(t(i,s,q),t(i+1,-s,q),.068,gray);
        bar(t(i,s,q),t(i+1,s,-q),.068,gray);
      }
    }
    for(const i of [2,4,6]){
      const y=base+(top-base)*i/6,l=7.35-i*.81;
      box(steel,0,y,z+i*.21,2*l,.21,3.55);
      for(const s of sides){
        bar(t(i-1,s,-1),[s*l,y,z+i*.21],.097,gray);
        post(gray,s*(l-.2),z+i*.21,y,2.59,.054);
        post(white,s*(l-.32),z+i*.21,y+.07,.43,.175);
      }
    }
    box(steel,0,top+.53,z+1.25,.52,1.22,.62);
    box(gray,0,top+1.28,z+1.25,5.41,.31,.81);
    post(gray,0,z+1.25,top,4.95,.117);
    post(white,0,z+1.25,top+4.95,.26,.18);
    for(const s of sides)dome(s*4.43,z+3.65,base,1.08);
  }

  // Recessed hangar portals, apron, segmented landing circle and deck guide.
  box(gray,0,10,35.15,14.28,8.66,.72);
  for(const s of sides){
    const x=3.4*s;
    box(shadow,x,8.89,35.58,6.17,6.49,.17);
    for(let j=0;j<18;j++)box(trim,x,5.99+j*.34,35.71,5.95,.284,.11);
    box(light,x,12.29,35.72,6.52,.22,.58);
  }
  box(steel,0,5.576,46.96,14.41,.035,21.5);
  for(const s of sides){
    box(white,s*6.95,5.61,46.96,.13,.026,21);
    box(white,s*.95,5.63,46.25,.22,.035,3.08);
    for(let i=0;i<9;i++)box(white,s*5.66,5.62,38+i*2.12,.68,.022,.12);
  }
  box(white,0,5.63,46.25,1.96,.035,.22);
  for(let i=0;i<48;i++){
    const p=(j,r)=>[r*Math.cos(tau*j/48),5.63,46.25+r*Math.sin(tau*j/48)];
    quad(white,p(i,4.79),p(i+1,4.79),p(i+1,4.95),p(i,4.95));
  }
  for(let i=0;i<4;i++)box(white,0,5.63,51.75+1.72*i,.16,.022,.98);
}
