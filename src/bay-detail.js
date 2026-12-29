// Local axes in metres: quay runs along X, inland is +Z.
// All fittings are visual estimates on the original, land-tested sites.
import front from '../data/uraga-front.json' with {type:'json'};

const ivory=0xe1ded2,metal=0x879497,iron=0x414d52,window=0x334c5a,
  rubber=0x242e34,amber=0xe7a83a;

// Only accept a real water-to-land transition close to the recorded alignment.
// Don't bridge slipways or coat rocks. The separate Uraga scenery already owns
// stretches of Kurihama and the western face of the Kimitsu steelworks.
export function shoreSections(site,sample){
  const len=site.row[4],n=Math.ceil(len/18),step=len/n;
  const local=(x,z)=>[(x-site.x)*site.cs+(z-site.z)*site.sn,
    (z-site.z)*site.cs-(x-site.x)*site.sn];
  const reserved=[];
  for(const [x,z,u,v] of front.segments){
    const [a,h]=local(x,z),[b,k]=local(u,v);
    if(Math.abs(h)<10&&Math.abs(k)<10)reserved.push([Math.min(a,b),Math.max(a,b)]);
  }
  function edge(x){
    let lo=-6,hi=6;
    if(sample(x,lo)!==null||sample(x,hi)===null)return null;
    for(let i=0;i<8;i++){
      const z=(lo+hi)*.5;
      if(sample(x,z)===null)lo=z;else hi=z;
    }
    return hi;
  }
  const runs=[];
  let prev=edge(-len*.5);
  for(let i=0;i<n;i++){
    const x=(i+.5)*step-len*.5,a=prev,b=edge(x+step*.5);
    prev=b;
    if(a===null||b===null||Math.abs(a-b)>step*.09)continue;
    if(reserved.some(([p,q])=>x+step*.5>=p&&x-step*.5<=q))continue;
    const z=(a+b)*.5,h=sample(x,z+.5);
    if(h===null||h>5||sample(x,z-.5)!==null)continue;
    runs.push({x,z,h,len:Math.hypot(step,b-a),angle:Math.atan2(b-a,step),i});
  }
  return runs;
}

export function quayDetail({yawBox},site,sample){
  const runs=shoreSections(site,sample);
  for(const {x,z,h,len,angle,i} of runs){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const fit=(u,y,v,w,b,d,tint)=>yawBox(x+cs*u-sn*v,y,z+sn*u+cs*v,w,b,d,tint,angle);
    // Cap, damp tide line, black panel fender, recessed rubber and bollard.
    fit(0,h,.64,len,.32,1.82,0xb9b7aa);
    fit(0,h-.27,-.13,len,.24,.32,iron);
    fit(0,.1,-.08,len,1.6,.25,0x484b43);
    fit(0,h-1.16,-.58,2.35,2.4,.86,rubber);
    fit(0,h-1.16,-1.05,1.65,1.96,.18,iron);
    fit(0,h+.46,.85,.63,.64,.65,iron);
    fit(0,h+.8,.85,1.2,.21,.79,amber);
    // Mounting plate and paired fender chains on the existing quay face.
    fit(0,h+.21,.85,1.39,.16,1.19,metal);
    for(const side of [-1,1]){
      fit(side*.96,h-1.13,-1.05,.12,1.74,.2,rubber);
      fit(side*1.15,h-.19,-.52,.22,.23,.79,metal);
    }
    if(i%4===2){
      for(const u of [4,4.8])fit(u,h-1,-.45,.14,3.55,.16,amber);
      for(let j=0;j<7;j++)fit(4.4,h+.35-j*.43,-.45,.8,.11,.12,amber);
    }
  }
}

export function craneDetail({box,beam},x,y,raised,coat){
  // Two crossheads, a maintenance gallery, cab and four falls to the spreader.
  const tip=raised?100:46,out=raised?-17:-57;
  for(const z of [8,35]){
    box(x,y+.12,z,44,.24,.62,iron);
    box(x,y+3.1,z,24,1.8,2.45,coat);
    for(const a of [-11,11])box(x+a,y+1,z,8,1.6,3.55,rubber);
  }
  box(x,y+41.8,-1.24,11.3,2.17,.59,window);
  box(x,y+43.2,-1.6,12.7,.39,1.38,coat);
  box(x,y+51,34.38,11,2,.68,window);
  box(x,y+tip,out,14,2.58,2.14,coat);
  for(const side of [-1,1]){
    const u=x+side*6;
    beam([u,y+76,16],[u,y+46+(tip-46)*.58,out*.58],.59,iron);
    const point=i=>[u,y+46+(tip-46)*i/10+(i%2?3.4:0),i*out/10];
    beam([u,y+49.4,0],[u,y+tip+3.4,out],.64,ivory);
    for(let j=0;j<10;j++)beam(point(j),point(j+1),.53,coat);
    for(let j=0;j<4;j++)box(x+11*side,y+8+9*j,11,4.83,.71,5.9,ivory);
  }
  for(let i=1;i<7;i++)box(x,y+46+(tip-46)*i/7,out*i/7,12,.91,1.03,metal);
  const trolley=raised?23:-17,drop=raised?7:15;
  box(x+4,y+42.4,trolley,2.6,2.7,3.6,ivory);
  box(x+4,y+42.7,trolley,2.7,1.56,3.7,window);
  box(x,y+45,trolley,13.2,2.5,5,iron);
  for(const u of [-4.6,4.6])for(const v of [-1.1,1.1])
    box(x+u,y+44-drop*.5,trolley+v,.23,drop,.23,iron);
  box(x,y+44-drop,trolley,12.3,1.45,3.21,amber);
}

export function shedDetail({box},x,y,z,h,index,ferry){
  // Vary the roofline by bay, leaving the actual building footprint intact.
  const coat=[0x506779,0x7a6351,0x436d70][index%3];
  for(const side of [-1,1]){
    box(x,y+h-.48,z+side*24.5,104,1.1,1.87,coat);
    box(x,y+h-2.7,z+side*24.12,97,1.6,.52,window);
    for(let j=-4;j<=4;j++)box(x+j*10,y+h*.48,z+side*24.22,1,h*.96,.56,ivory);
    box(x+side*51.56,y+h-2.5,z,.54,1.91,39,window);
  }
  box(x,y+6.8,z-25.8,100,.57,4.53,ferry?ivory:metal);
  box(x,y+6.15,z-24.6,99,.5,1,iron);
  if(ferry){
    for(let i=-3;i<=3;i++){
      box(x+i*14,y+4.81,z-26.5,.48,9.6,.49,ivory);
      box(x+i*14,y+8.1,z-25.35,13.1,2.45,1.2,window);
    }
  }else{
    for(let i=-3;i<=3;i++){
      box(x+i*13,y+2.72,z-24.46,7.5,5.34,.4,i%3===0?iron:metal);
      box(x+i*13,y+.62,z-25.1,8,.84,1.6,rubber);
    }
  }
  box(x,y+h+3.1,z,103,.7,1.62,coat);
  for(let j=-1;j<=1;j++){
    const u=x+j*32+5*(index%2);
    box(u,y+h+2.04,z-7,16,2.41,7,metal);
    box(u,y+h+2.35,z-10.57,14,.77,.46,iron);
    box(u,y+h+3.5,z-7,17,.58,7.5,ivory);
  }
}

export function plantDetail({box,drum,beam},x,y,z,h,tank){
  for(const dx of [-34,0,34]){
    const u=x+dx;
    drum(u,y+h*.29,z,28.37,.67,metal);
    drum(u,y+h*.71,z,28.37,.67,metal);
    box(u-5,y+h*.5,z-13.1,1.33,h,1.17,iron);
    if(tank){
      drum(u,y+h+1.45,z,5,1.76,ivory);
      beam([u-6,y+1,z-14.64],[u+6,y+h,z-14.64],.91,metal,1.17);
    }else box(u,y+h+3.3,z-3.1,22,1.52,.44,iron);
  }
  if(tank)box(x,y+2.2,z-15,100,.77,.72,amber);
}

export function bridgeDetail({box,beam},row){
  const [,type,,,,length,span,,soffit]=row;
  const gate=type==='truss',central=type==='centre',a=gate?380:length*.5;
  const w=gate?12:central?19:16,deck=soffit+(gate||central?4:10);
  for(const sign of [-1,1]){
    const x=sign*span*.5;
    box(x,4.75,0,21.6,1.32,47.6,0x818886);
    box(x,1.25,0,20.77,1.87,46.72,iron);
    for(const f of [-1,1]){
      for(let i=-2;i<=2;i++)box(x+f*10.79,2.36,i*8,1.55,4.04,2.7,rubber);
      if(!gate&&!central){
        beam([x+f*3,soffit-5,-17],[x+f*3,19,19],1.2,metal);
        beam([x+f*3,soffit-5,17],[x+f*3,19,-19],1.2,metal);
      }
    }
    box(0,deck+.7,w*sign,2*a,1.4,.93,ivory);
    box(0,deck-1.67,w*sign,2*a,.78,.67,iron);
    const count=Math.ceil(a/18);
    for(let j=0;j<count;j++){
      const u=-a+(j+.5)*2*a/count;
      box(u,deck+4.2,(w-1)*sign,.34,8.4,.34,metal);
      box(u,deck+8.42,(w-2)*sign,.48,.53,2.47,ivory);
      if(!central&&!gate)box(u,soffit+5,(w-1.9)*sign,1,6,1.2,metal);
    }
  }
}

export function stackDetail({box,drum,beam},row){
  const [,,,h,type]=row;
  for(let j=1;j<=6;j++){
    const f=j/7,y=h*.92*f,r=16-11*f;
    if(!type){drum(0,y,0,13-3*f,1.2,iron);continue;}
    for(const s of [-1,1]){
      box(0,y,s*r,2*r+2,1.5,2.13,iron);
      box(s*r,y,0,2.13,1.5,2*r+2,iron);
      beam([s*r,y,r],[s*(r+11/7),y-h*.92/7,-r-11/7],.93,metal);
    }
  }
  const diam=type==='frame'?11:7;
  drum(0,h-.93,0,diam+1.2,1.95,iron);
  drum(0,h+.13,0,diam-1.6,.25,rubber);
}

export function brickDetail({box},h){
  for(const s of [-1,1]){
    const z=s*11.61;
    for(let i=-10;i<=10;i++){
      for(const y of [3.2,8.75,14.15])box(i*6,y,z,2.25,3.23,.45,window);
      box(i*6+3,8.39,z,.87,16.77,.57,0x854231);
    }
    for(const y of [5.85,11.22,16.46])box(0,y,z,145,.54,1.13,iron);
    box(s*72.28,8.5,0,.84,17,3.27,0x743d35);
    box(s*47,h-.22,0,6,4.15,5.52,0x974736);
  }
}
