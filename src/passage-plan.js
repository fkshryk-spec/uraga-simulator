// Game tracks only. Coordinates are the existing simulation vertices, never chart exports.
const rad=Math.PI/180;
export function planLegs(points,kt=12,timing=null){
  if(!(Number.isFinite(kt)&&kt>0))return [];
  const legs=[];
  let prev,total=0;
  for(const [i,xy] of points.entries()){
    const [lon,lat]=xy;
    if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lat)>90)return [];
    const dx=((lon-(prev?.lon??lon)+540)%360-180)*rad;
    const y=lat*rad,p=(prev?.lat??lat)*rad;
    const h=Math.sin((y-p)/2)**2+Math.cos(p)*Math.cos(y)*Math.sin(dx/2)**2;
    const length=6880.13*Math.asin(Math.sqrt(Math.min(1,h)));
    const bearing=length<1e-7?null:(Math.atan2(Math.sin(dx)*Math.cos(y),
      Math.cos(p)*Math.sin(y)-Math.sin(p)*Math.cos(y)*Math.cos(dx))/rad+360)%360;
    total+=length;
    const hours=timing?.[i]??total/kt;
    prev={lat,lon,bearing,length,total,hours};
    legs.push(prev);
  }
  return legs;
}
export function nearbySheets(place,points){
  const near=(w,s,e,n)=>points.some(([x,y])=>x>=w&&x<=e&&y>=s&&y<=n);
  const names=[];
  if(place.main||near(139.7,35.16,139.83,35.46))names.push('uraga','nakanose');
  if(near(-171,64,-166,68))names.push('bering');
  if(place.region==='nw'||near(-138,66,-60,81))names.push('nwp');
  if(near(1.0,50.65,2.05,51.35)||/ドーバー|dover/i.test(place.name))names.push('dover');
  if(near(-118.34,33.64,-118.15,33.82))names.push('losangeles');
  return names;
}
export function trialCSV(legs,epoch){
  const lines=['simulation_only,point,latitude,longitude,leg_initial_deg,leg_nm,cumulative_nm,estimated_arrival_UTC'];
  for(const [i,p] of legs.entries()){
    lines.push(['not_for_navigation',i+1,p.lat.toFixed(5),p.lon.toFixed(5),p.bearing?.toFixed(2)??'',
      p.length.toFixed(3),p.total.toFixed(3),new Date(epoch+p.hours*3600000).toISOString()].join(','));
  }
  return lines.join('\r\n')+'\r\n';
}
