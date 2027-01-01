// JMA astronomical predictions in JST. The zero of the tide table differs
// between ports. Only the anomaly relative to each port's MSL is blended.
import {tide as data} from '#area-data';
import {australiaTideAt} from './australia-tides.js';

const start=Date.parse(data.start),end=Date.parse(data.end);
const kmPerDegree=Math.PI*6371.0088/180;
const radius=60; // model support in km, not an accuracy guarantee

// Combine the hourly table with minute-resolution highs and lows. Interpolate
// with a shape-preserving cubic so a local extremum never overshoots the table.
function prepare(s){
  const {cm,extrema}=s;
  const time=new Float64Array(cm.length+extrema.length);
  const value=new Float64Array(time.length),slope=new Float64Array(time.length);
  let i=0;
  for(let h=0;h<cm.length;h++){
    time[h+i]=h*60;
    value[h+i]=cm[h];
    while(i<extrema.length&&extrema[i][0]<(h+1)*60){
      const [minute,height]=extrema[i++];
      time[h+i]=minute;
      value[h+i]=height;
    }
  }
  const n=time.length-1;
  slope[0]=(value[1]-value[0])/(time[1]-time[0]);
  slope[n]=(value[n]-value[n-1])/(time[n]-time[n-1]);
  for(let j=1;j<n;j++){
    const a=time[j]-time[j-1],b=time[j+1]-time[j];
    const before=(value[j]-value[j-1])/a,after=(value[j+1]-value[j])/b;
    if(before*after>0)slope[j]=3*(a+b)/((a+2*b)/before+(2*a+b)/after);
  }
  return {name:s.name,lon:s.lon,lat:s.lat,mslCm:s.mslCm,time,value,slope};
}
const stations=[];
export function stationReader(station){
  const curve=prepare(station);
  return ms=>ms>=start&&ms<=end?interpolate(curve,(ms-start)/60000).cm:null;
}

function interpolate({time,value,slope},minute){
  let i=0,j=time.length-1;
  while(j-i>1){
    const k=(i+j)>>1;
    if(minute<time[k])j=k;
    else i=k;
  }
  const h=time[j]-time[i],t=(minute-time[i])/h;
  const delta=value[j]-value[i],a=h*slope[i],b=h*slope[j];
  const q=3*delta-2*a-b,r=a+b-2*delta;
  const cm=value[i]+t*(a+t*(q+t*r));
  const rate=(a+t*(2*q+t*3*r))/h;
  return {cm,trend:Math.abs(rate)<1e-10?0:Math.sign(rate)};
}

// level and trend describe the named station. offset is the local simulation
// surface relative to MSL. Do not add level to bathymetry already tied to MSL.
export function tideAt(ms,{lon,lat}={}){
  if(lat<0){
    const tide=australiaTideAt(ms,{lon,lat});
    if(tide)return tide;
  }
  if(!Number.isFinite(ms)||ms<start||ms>end||!Number.isFinite(lon)||!Number.isFinite(lat))return null;
  const minute=(ms-start)/60000;
  while(stations.length<data.stations.length)stations.push(prepare(data.stations[stations.length]));
  let nearest=null,distance=radius,total=0,weighted=0;
  for(const s of stations){
    const dy=(lat-s.lat)*kmPerDegree;
    if(Math.abs(dy)>=radius||Math.abs(lon-s.lon)>1)continue;
    const dx=(lon-s.lon)*kmPerDegree*Math.cos((lat+s.lat)*Math.PI/360);
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d>=radius)continue;
    const {cm,trend}=interpolate(s,minute);
    if(d<distance){
      distance=d;
      nearest={name:s.name,level:cm/100,trend,distance};
    }
    if(d<1e-6)return {...nearest,offset:(cm-s.mslCm)/100};
    // Compact inverse-distance weighting fades to zero at the support edge.
    const weight=(1/d-1/radius)**2;
    weighted+=weight*(cm-s.mslCm);
    total+=weight;
  }
  return nearest&&{...nearest,offset:weighted/total/100};
}
