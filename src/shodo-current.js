// Exercise currents only. Source, dates, interpolation, and limits in
// SHODO-ROUTES.md. Never treat these as local observations or predictions.
// KAN6 Bisan Seto slack / extrema, JST. West positive, tenths of knots.
// https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/forecast/bisan2026.txt
const start=Date.parse('2026-12-25T00:00:00+09:00');
const events=[[-95,0]];
[
  [133,-26,507,0,832,32,1145,0,1437,-20,1803,0,2047,19,2313,0],
  [222,-26,556,0,917,32,1229,0,1523,-20,1847,0,2132,20],
  [1,0,311,-25,643,0,1000,30,1311,0,1606,-19,1929,0,2216,20],
  [49,0,358,-23,729,0,1043,27,1351,0,1649,-18,2011,0,2300,19],
  [140,0,447,-20,815,0,1126,24,1430,0,1732,-18,2054,0,2347,18],
  [234,0,540,-18,902,0,1210,20,1511,0,1817,-17,2140,0],
  [38,17,335,0,637,-15,952,0,1257,17,1553,0,1907,-16,2231,0]
].forEach((day,d)=>{
  for(let i=0;i<day.length;i+=2){
    const hm=day[i];
    events.push([d*1440+Math.floor(hm/100)*60+hm%100,day[i+1]/10]);
  }
});
const lo=events[0][0],hi=events.at(-1)[0];
function reference(t){
  // Replay the first or last slack-to-slack pair of cycles outside the
  // archived week. A sine quarter-wave flattens each velocity extremum.
  if(t<lo)t=lo+1488-(lo-t)%1488;
  if(t>hi)t=hi-1491+(t-hi)%1491;
  const i=events.findIndex(e=>e[0]>=t);
  if(!i)return 0;
  const [a,u]=events[i-1],[b,v]=events[i],phase=Math.PI*.5*(t-a)/(b-a);
  return u*Math.cos(phase)+v*Math.sin(phase);
}
// Approximate centres and local orientation from JCG 2017 corrections,
// page 403, entries 1251, 1252, 1253, 1256, 1244. The spatial envelopes
// and Harima phase are synthetic. No speed is extrapolated into harbours.
// lon, lat minutes, radius (km), delay (min), W/E headings and multipliers
const patches=[
  [13.2,23.7,6,30,303,119,.6,.6],
  [8.7,26.1,5,15,292,117,.9,1],
  [4.2,26.6,4,15,262,80,.8,.9],
  [8.1,28.9,3.6,15,207,26,.5,.5],
  [29.8,42.7,7,null,260,80,1,1]
];
export function shodoCurrent(lon,lat,ms){
  if(!Number.isFinite(ms))return null;
  let x=0,y=0,w=0;
  const t=(ms-start)/60000;
  for(const [a,b,r,lag,west,east,wr,er] of patches){
    const d2=(((lon-134-a/60)*92)**2+((lat-34-b/60)*110.92)**2)/(r*r);
    if(d2>=1)continue;
    // The Himeji leg is in Harima Nada. Do not use the Bisan reference
    // there. Its own 0.5 kt exercise wave peaks at 08:00 JST on 25 Dec.
    const v=lag===null ? .5*Math.cos(2*Math.PI*(t-480)/745) : reference(t-lag);
    const hdg=(v>=0?west:east)*Math.PI/180,k=(1-d2)**2;
    const speed=k*Math.abs(v)*(v>=0?wr:er);
    x+=speed*Math.sin(hdg);y+=speed*Math.cos(hdg);w+=k;
  }
  if(!w)return null;
  return {knots:Math.hypot(x,y)/Math.max(1,w),bearing:(Math.atan2(x,y)*180/Math.PI+360)%360};
}
