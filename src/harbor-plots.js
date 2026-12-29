// The ring offsets in the roof packs are stored in half-metre units.
// Require a near rectangle and a good fit before substituting a Blender model.
export function sizedPlot({row,area,seed,base,height}){
  let longest=0,u,v;
  for(let i=3,j=row.length-2;i<row.length;j=i,i+=2){
    const x=row[i]-row[j],z=row[i+1]-row[j+1],n=Math.hypot(x,z);
    if(n>longest){u=x/n;v=z/n;longest=n;}
  }
  if(!longest)return null;
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
  for(let i=3;i<row.length;i+=2){
    const x=(u*row[i]+v*row[i+1])*.5,z=(u*row[i+1]-v*row[i])*.5;
    a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z);
  }
  const x=row[1]+(u*(a+b)-v*(c+d))/2,z=row[2]+(v*(a+b)+u*(c+d))/2;
  const width=Math.max(b-a,d-c),depth=Math.min(b-a,d-c);
  if(width*depth*.976>area||depth<12||width/depth>4||height<5||height>39)return null;
  const angle=-Math.atan2(v,u)+(b-a<d-c?Math.PI/2:0);
  // Use the same unraised roof height and parcel area as city.js. A plinth
  // added for uneven terrain must not turn a small office into a warehouse.
  const hall=area>1050&&row[0]<20;
  const name=hall?fit(width,depth,height,seed):street(width,depth,height);
  if(!name)return null;
  return {width:width*.994,depth:depth*.994,height,base,x,z,angle,name,seed};
}
function street(width,depth,height){
  if(width>72||depth>42||width/depth>=3)return null;
  if(height>=30&&width<=56&&depth>=16)return 'PortTower';
  if(height>=11)return 'PortOffice';
  return width<=36&&depth<=23?'PortLoft':null;
}
export function fit(width,depth,height,seed){
  if(!(width>=depth&&depth>=12&&width/depth<=4&&height>=5&&height<=39))return null;
  if(width>=83&&depth>=37&&depth<85&&width<=165&&height>=11&&height<=22&&seed>.71)return 'SpanHall';
  if(width>36&&depth>=17&&height<23&&width<180&&depth<85)
    return width>65&&depth>30&&seed<.28?'WarehouseSaw':seed>.58?'WarehouseFlat':'WarehouseGable';
  return street(width,depth,height);
}
