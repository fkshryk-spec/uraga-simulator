import {isLand,nearestShore} from './north-land.js';
import {move,offset,rad} from './north-voyage.js';

// Local X runs along the quay; +Z points inland. The berth target is the
// midpoint of the visible fender face, not the centre of a berthed hull.
export function gulfTarget(port){
  if(!port?.gulf)return null;
  if(port.kind==='loop'){
    const point=move(port,-177,-177);
    return {point,buoy:true,range:offset(port,point).d};
  }
  const shore=nearestShore(port.lon,port.lat,9000);
  if(!shore)return null;
  let theta=(90-shore.bearing)*rad;
  const at=(x,z)=>move(shore,x*Math.cos(theta)+z*Math.sin(theta),z*Math.cos(theta)-x*Math.sin(theta));
  const land=(x,z)=>{const p=at(x,z);return isLand(p.lon,p.lat);};
  if(!land(0,43))theta+=Math.PI;
  const width=360,apronZ=-22,fenderZ=-.44,fenderDepth=.69;
  const front=apronZ+fenderZ-fenderDepth/2;
  const point=at(0,front);
  return {point,buoy:false,range:offset(port,point).d,shore,theta,width,apronZ,fenderZ,fenderDepth,
    edge:[at(-width/2,front),at(width/2,front)]};
}
