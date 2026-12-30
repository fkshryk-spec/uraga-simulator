import {apronPlan} from './atlantic-plans.js';
import {isLand,nearestShore} from './north-land.js';
import {move,offset,rad} from './north-voyage.js';

// Local X runs along the quay; +Z points inland. The berth target is the
// midpoint of the visible fender face, not the centre of a berthed hull.
export function gulfTarget(port){
  if(!port?.gulf&&(!port?.coastal||port.kind==='barge'))return null;
  if(port.berth){
    const {lon,lat,theta,width}=port.berth,point={lon,lat};
    const at=x=>move(point,x*Math.cos(theta),-x*Math.sin(theta));
    return {point,theta,width,range:offset(port,point).d,buoy:false,shore:point,
      apronZ:.785,fenderZ:-.44,fenderDepth:.69,edge:[at(-width/2),at(width/2)]};
  }
  if(port.kind==='loop'){
    const point=move(port,-177,-177);
    return {point,buoy:true,range:offset(port,point).d};
  }
  const [lon,lat]=apronPlan(port).anchor??[port.lon,port.lat];
  const shore=nearestShore(lon,lat,9000);
  if(!shore)return null;
  let theta=(90-shore.bearing)*rad;
  const at=(x,z)=>move(shore,x*Math.cos(theta)+z*Math.sin(theta),z*Math.cos(theta)-x*Math.sin(theta));
  const land=(x,z)=>{const p=at(x,z);return isLand(p.lon,p.lat);};
  if(!land(0,43))theta+=Math.PI;
  const {width,setback,turn}=apronPlan(port),apronZ=-setback,fenderZ=-.44,fenderDepth=.69;
  theta+=turn*rad;
  const front=apronZ+fenderZ-fenderDepth/2;
  const point=at(0,front);
  return {point,buoy:false,range:offset(port,point).d,shore,theta,width,apronZ,fenderZ,fenderDepth,
    edge:[at(-width/2,front),at(width/2,front)]};
}
