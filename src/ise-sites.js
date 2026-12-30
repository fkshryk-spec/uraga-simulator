// Visual anchors at ramp tips. Estimated from GSI imagery, see ISE-PORTS.md.
// Not the islands' passenger terminal to the north of the Toba ferry landing.
export const iseSites=[
  {name:'Toba',lon:136.8471193,lat:34.4808601,heading:32},
  {name:'Irago',lon:137.0195425,lat:34.5844467,heading:21}
];

export function ferryYard(site,project){
  const {x,z}=project(site.lon,site.lat);
  const angle=site.heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const toba=site.name==='Toba';
  // Signed margins to the vehicle yards and station footprints only.
  function margin(X,Z){
    const dx=X-x,dz=Z-z;
    const r=dx*c+dz*s,l=-dx*s+dz*c;
    if(toba)return Math.max(Math.abs(r-.36*l+21)-45,Math.abs(l-93)-114);
    return Math.min(Math.max(Math.abs(r-16)-98,Math.abs(l-62)-70),
      Math.max(Math.abs(r-17)-10,Math.abs(l+36)-48));
  }
  // Snap to the same 256 m cells as west-land. At their outer boundary
  // interpolate the neighbouring coarse triangle edge to avoid hillside gaps.
  const snap=(v,origin)=>origin+256*Math.floor((v-origin)/256);
  const west=snap(x-(toba?980:280),91.478297),east=snap(x+280,91.478297)+256;
  const north=snap(z-(toba?880:280),74.370223),south=snap(z+280,74.370223)+256;
  // Hiyoriyama: the coarse DEM misses the two shelves under the Toba range.
  // Join the displayed bases of existing NGA M 6050 / M 6050.10 to the hillside.
  // These shapes are estimates only. Leave light heights and coordinates alone.
  const shelves=toba?[[project(136.8415,34.4862),24.3,85],[project(136.8398,34.4855),53.2,165]]:[];
  const crosses=(X,Z,w,d)=>X<east-.001&&X+w>west+.001&&Z<south-.001&&Z+d>north+.001;
  return {x,z,angle,contains:(X,Z)=>Math.abs(X-x)<300&&Math.abs(Z-z)<300&&margin(X,Z)<=0,
    intersects:(X,Z,w)=>crosses(X,Z,w,w),
    spacing:(X,Z,w,d)=>crosses(X,Z,w,d)?16:256,
    boundary:(X,Z)=>Math.min(Math.abs(X-west),Math.abs(X-east),Math.abs(Z-north),Math.abs(Z-south))<.001,
    sample:base=>(X,Z,edge)=>{
      const delta=margin(X,Z);
      const original=base(X,Z,edge);
      if(delta<48)return 2.5+(original-2.5)*Math.max(0,delta/48);
      if(edge)return original;
      let height=original;
      for(const [p,baseY,r] of shelves){
        const d=Math.hypot(X-p.x,Z-p.z);
        if(d<=23)return baseY;
        if(d>=r)continue;
        const f=(d-23)/(r-23);
        height=baseY+(height-baseY)*f*f*(3-2*f);
      }
      return height;
    }
  };
}
