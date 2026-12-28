// Approximate sky for rendering only. Date is simulation UTC. East-positive
// longitude; right ascension is in degrees, not hours. The local frame uses
// +x east, +y up, -z north. No atmospheric refraction or horizon dip.
// https://aa.usno.navy.mil/faq/alt_az
// https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics1993.html
const rad=Math.PI/180;
const {sin,cos}=Math;
const wrap=degrees=>((degrees%360+360)%360)*rad;

export function horizontal(ra,dec,{sidereal,latitude}){
  const h=sidereal-ra*rad,d=dec*rad;
  const x=cos(d)*cos(h);
  return [-cos(d)*sin(h),x*cos(latitude)+sin(d)*sin(latitude),x*sin(latitude)-sin(d)*cos(latitude)];
}

function fromEcliptic(lon,lat,tilt,sky){
  const a=cos(lat)*cos(lon),b=cos(lat)*sin(lon),c=sin(lat);
  const y=b*cos(tilt)-c*sin(tilt),z=b*sin(tilt)+c*cos(tilt);
  return horizontal(Math.atan2(y,a)/rad,Math.atan2(z,Math.hypot(a,y))/rad,sky);
}

export function celestial(epochMs,{lon,lat}){
  const days=(epochMs-Date.UTC(2000,0,1,12))/86400000,t=days/36525;
  // Local mean sidereal time, UT1 ≈ TT ≈ UTC, neglecting nutation.
  // https://aa.usno.navy.mil/faq/GAST
  const sidereal=wrap(15*(18.697375+24.065709824279*days+.0000258*t*t)+lon);
  const sky={sidereal,latitude:lat*rad};
  // US Naval Observatory, Computing Approximate Solar Coordinates.
  // https://aa.usno.navy.mil/faq/sun_approx
  const tilt=(23.439-.00000036*days)*rad;
  const g=wrap(357.529+.98560028*days);
  const sunLon=wrap(280.459+.98564736*days+1.915*sin(g)+.020*sin(2*g));
  const sun=fromEcliptic(sunLon,0,tilt,sky);

  // Astronomical Almanac 1984 D46, short lunar series, reproduced in
  // NASA Appendix H (ecliptic longitude, latitude, horizontal parallax).
  // https://ntrs.nasa.gov/api/citations/19890004071/downloads/19890004071.pdf#page=90
  const anomaly=wrap(134.9+477198.85*t);
  const evection=wrap(259.2-413335.38*t);
  const twiceElongation=wrap(235.7+890534.23*t);
  const twiceAnomaly=wrap(269.9+954397.70*t);
  const moonLon=wrap(218.32+481267.883*t+6.29*sin(anomaly)-1.27*sin(evection)
    +.66*sin(twiceElongation)+.21*sin(twiceAnomaly)-.19*sin(g)-.11*sin(wrap(186.6+966404.05*t)));
  const moonLat=rad*(5.13*sin(wrap(93.3+483202.03*t))+.28*sin(wrap(228.2+960400.87*t))
    -.28*sin(wrap(318.3+6003.18*t))-.17*sin(wrap(217.6-407332.20*t)));
  const parallax=rad*(.9508+.0518*cos(anomaly)+.0095*cos(evection)
    +.0078*cos(twiceElongation)+.0028*cos(twiceAnomaly));
  // Subtract one Earth radius along the observer's zenith before normalizing.
  const [x,y,z]=fromEcliptic(moonLon,moonLat,tilt,sky);
  const up=y-sin(parallax),r=Math.hypot(x,up,z);
  const moon=[x/r,up/r,z/r];

  // Geocentric illuminated fraction. Account for the finite solar distance
  // in the Sun–Moon–Earth triangle. A full moon has phase 1, a new moon 0.
  const separation=cos(moonLat)*cos(moonLon-sunLon);
  const au=1.00014-.01671*cos(g)-.00014*cos(2*g);
  const ratio=6378.137/(sin(parallax)*149597870.7*au);
  const phase=.5+.5*(ratio-separation)/Math.sqrt(1-2*ratio*separation+ratio*ratio);
  return {...sky,sun,moon,phase,moonRadius:.2725*parallax/r};
}
