// Local runs measured along the existing WA footprint. Only inland
// extrusions. No extension to the chart, dredged pool or contact surface.
// Wall section, armour shape, colour and heights are estimates.
export function breakwaters(site,batch,dry,ground,units,walls){
  const {side,key}=site;
  const stone=0x8d8e89,cap=0xcac8b9;
  const {tilt}=batch;
  function run(u,v,U,V,rise,armour){
    const L=Math.hypot(U-u,V-v),dx=(U-u)/L,dz=-side*(V-v)/L;
    const yaw=-Math.atan2(dz,dx);
    const n=Math.ceil(L/7),step=L/n;
    for(let k=0;k<n;k++){
      const s=(k+.5)*step,x=u+dx*s,z=-side*v+dz*s;
      const valid=(i,j)=>dry(x+dx*i-dz*j,-side*(z+dz*i+dx*j));
      const inward=[1,-1].find(sign=>[-.47,0,.47].every(i=>valid(i*step,sign*1.8)&&valid(i*step,sign*7.3)));
      if(!inward)continue;
      const base=Math.max(2.2,ground(x-dz*inward*5,-side*(z+dx*inward*5)));
      const first=base-.54,top=base+rise;
      const slab=(i,j,y,w,h,d,color,bank=0,spin=0)=>tilt(
        x+dx*i-dz*inward*j,y,z+dz*i+dx*inward*j,w,h,d,color,yaw+spin,bank*inward);
      const face=Math.atan2(top-first,4.7);
      walls.tilt(x-dz*inward*5.2,(top+first)*.5,z+dx*inward*5.2,step,top-first,3.9,
        k%4===1?0xb7b7ad:0xc6c5bd,yaw,0);
      slab(0,3.2,(top+first)*.5,step-.04,.91,Math.hypot(4.7,top-first),k%3?stone:0x9d9d98,-face);
      slab(0,6.2,top+.23,step-.035,.53,2.34,cap);
      slab(0,5.45,top+.72,step-.02,.7,.58,stone);
      // Keep each joint on land, stagger the units along the slope.
      if(armour)for(let j=0;j<3;j++){
        const i=(j-1)*step*.31,o=1.72+(k+j)%2*1.22;
        if(!valid(i,inward*o))continue;
        const h=first+rise*(o-.56)/4.7+.54;
        const skew=.49*Math.sin(.63*s+j*1.53);
        const r=3.45+.25*Math.sin(k+2*j);
        units.tilt(x+dx*i-dz*inward*o,h+.2,z+dz*i+dx*inward*o,r,r,r,
          (j+k)%3?0x9c9d97:0xb5b4ad,yaw+skew+j*.74,inward*(.6+.54*skew));
      }
    }
  }
  if(key==='mikura'){
    // Foreground ferry pier, then the outer ends and returns of both
    // small basins, and the retaining edge behind the passenger terminal.
    run(9,25,211,25,2.17,false);
    run(174,-155,174,-183,5.8,true);
    run(182,-184,182,-204,5.8,true);
    run(201,-197,296,-197,5.45,true);
    run(196,-88,206,0,5.45,true);
    run(197,195,197,316,5.9,true);
    run(227,220,294,219,4.8,true);
    run(306,49,306,113,2.65,false);
    run(309,-156,316,-84,2.35,false);
  }else{
    run(54,18,375,15.4,2.7,true);
    run(-78,71,-7,1,3.8,true);
    run(206,-68,206,-6,3.3,true);
    run(208,-71,378,-71,2.8,true);
  }
  return batch.flush();
}

// Kurama-ne. Keep the Blender rock pieces over the two existing land
// rings inside the rectangular pool. Their relief is illustrative.
export function kurama(site,batch,dry,ground){
  let seed=1977;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let u=278;u<=349;u+=2)for(let v=-51;v<-5;v+=2){
    const x=u+rnd(),z=v+rnd();
    if(!dry(x,z)||!dry(x,z-1)||!dry(x,z+1)||!dry(x-1,z)||!dry(x+1,z))continue;
    const mid=1-Math.abs(x-314)/40;
    const r=1.95+rnd()*.93,h=.67+mid*(1.25+1.15*rnd());
    batch.tilt(x,ground(x,z)-.29,-site.side*z,r,h,r*.73,
      [0x3a3831,0x47453d,0x333233,0x5c5b55,0x454544][Math.floor(rnd()*5)],
      -.58+.76*rnd(),-.41+rnd()*.82);
  }
  return batch.flush();
}
