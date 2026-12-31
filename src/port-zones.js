// Visual fallback only, never a navigation or collision boundary. Candidate
// [longitude, latitude, estimated radius in metres] circles around selected
// civilian ports from data/*.json, traffic-tokyo and traffic-west. Western
// approach points are snapped to the nearest long charted shoreline edge.
// Leave Uraga, Harumi, Kure, Etajima and Kanmon to their dedicated models.
// Site-level coast, land, occupancy and slope checks are still required.
const docks={
  bay:[140.085,35.58,1500,139.773,35.5,1800,139.7035,35.439,1590,139.785,35.478,1400,139.982,35.55,1400,139.934,35.493,1400,139.938,35.615,1400,139.866,35.402,1400,139.679,35.393,1400],
  tsugaru:[140.7161,40.8462,950,140.7105,41.8076,950],
  suez:[32.3011,31.2442,1500,32.5371,29.9745,2650],
  gibraltar:[-5.4383,36.141,1500,-5.4891,35.8945,1500],
  malacca:[101.2953,2.9314,1550,103.5542,1.355,1850,103.6366,1.24,1700,103.7684,1.2804,1450,103.8473,1.2671,800],
  dover:[1.3352,51.1263,720,1.8653,50.9728,720],
  panama:[-79.8851,9.3755,1100,-79.5637,8.9595,1100],
  magellan:[-70.8678,-53.1216,780],
  chaophraya:[100.5778,13.7047,900],
  blacksea:[28.673,44.1371,1400,28.6674,44.0962,1400,27.9052,43.1946,1400],
  hormuz:[56.2497,26.2059,1050,56.3689,25.3535,1050,56.3672,25.1861,1050,56.0616,25.9795,1050],
  newyork:[-74.126,40.686,2100,-74.0938,40.6468,940],
  rotterdam:[4.446,51.9,960,4.029,51.957,2600,4.136,51.96,1500],
  djibouti:[43.1062,11.5984,780,43.0686,11.6009,760,43.1349,11.6113,570,43.0798,11.603,550],
  losangeles:[-118.267,33.733,1850],
  longbeach:[-118.211,33.737,1850],
  houston:[-94.995,29.614,1700],
  neworleans:[-90.071,29.934,1250],
  seattle:[-122.358,47.586,1250],
  sanfrancisco:[-122.384,37.768,940],
  miami:[-80.164,25.768,1250],
  hamburg:[9.963,53.542,1250],
  antwerp:[4.319,51.283,1250],
  lehavre:[0.151,49.456,1250],
  felixstowe:[1.297,51.958,1250],
  genoa:[8.9175,44.405,970],
  barcelona:[2.162,41.35,1250],
  piraeus:[23.629,37.941,1250],
  kaohsiung:[120.334,22.543,1250],
  keelung:[121.744,25.142,770],
  taichung:[120.519,24.274,1250],
  busan:[129.051,35.105,1250],
  incheon:[126.594,37.432,1250],
  ulsan:[129.39,35.513,1250],
  miyako:[125.268,24.809,850],
  shanghai:[122.054,30.616,2050],
  ningbo:[121.858,29.946,1750],
  shenzhen:[114.278,22.57,1250],
  guangzhou:[113.69,22.663,2150],
  qingdao:[120.228,36.046,1250],
  tianjin:[117.752,38.987,1450],
  manila:[120.951,14.597,1250],
  cebu:[123.924,10.302,1250],
  haiphong:[106.904,20.814,1680],
  hcmc:[106.79,10.757,880],
  klang:[101.293,2.934,1550],
  singapore:[103.782,1.268,1250,103.5542,1.355,1850,103.6366,1.24,1700,103.7684,1.2804,1450,103.8473,1.2671,800],
  jakarta:[106.877,-6.098,1250],
  surabaya:[112.727,-7.197,1250],
  makassar:[119.406,-5.122,1250],
  mumbai:[72.855,18.943,1700],
  chennai:[80.297,13.096,1250],
  kolkata:[88.31,22.546,1250],
  mundra:[69.699,22.733,1250],
  sydney:[151.211,-33.979,1250],
  melbourne:[144.913,-37.836,1250],
  brisbane:[153.164,-27.389,1250],
  fremantle:[115.746,-32.045,1250],
  porthedland:[118.567,-20.311,1250],
  aomori:[140.7142,40.8449,540,140.737,40.842,640],
  hakodate:[140.711,41.808,590,140.714,41.793,610],
  niigata:[139.0665,37.938,900,139.062,37.937,700],
  maizuru:[135.3208,35.457,470,135.3299,35.4706,380,135.394,35.48,500],
  sendai:[141.020,38.2680,1300,141.0068,38.2734,500,141.0314,38.268,800],
  oarai:[140.5751,36.3087,650,140.572,36.3049,400],
  darwin:[130.88135,-12.4904,590,130.885,-12.493,220],
  portmoresby:[147.1135,-9.4281,650],
  honiara:[159.9599,-9.4269,370],
  suva:[178.4245,-18.1328,540,178.4265,-18.125,360],
  auckland:[174.7845,-36.843,670,174.777,-36.8436,500],
  wellington:[174.789,-41.276,670,174.783,-41.2815,490],
  lyttelton:[172.725,-43.6094,600,172.7165,-43.6075,400],
  tauranga:[176.1748,-37.661,610,176.182,-37.656,740],
  sunda:[105.99555,-5.93078,580,105.75486,-5.86920,550,106.1134,-5.95887,650],
  cairns:[145.77967,-16.9314,250,145.7794,-16.9383,260],
  west:[135.1247,34.2138,1000,135.2277,34.6311,1000,135.3475,34.6187,1000,135.3731,34.525,1000,134.681,34.7574,1000,134.0584,34.3641,1000,133.7581,34.4429,1000,133.4343,34.4284,1000,133.2797,33.9892,1000,133.0326,34.055,1000,132.4505,34.343,1000,132.6573,33.904,1000,131.795,33.977,1000,131.2454,33.9202,1000]
};
// Anchored to MLIT N03 shore edges in data/west-coast.json. These are
// estimated scenery search radii, never navigational limits.
const ukoBerths=[133.9500,34.4905,410,134.0518,34.3524,420];
docks.west.push(...ukoBerths,
  133.9788,34.6001,580, // Okayama
  133.7512,34.4877,760,133.7399,34.4822,970, // Mizushima
  133.6752,34.4875,830); // Tamashima
docks.maizuruEast=docks.maizuru;
docks.singaporeStrait=docks.singapore;
docks.chiba=docks.kawasaki=docks.yokohama=docks.bay;

export function nearDocks(mode,lon,lat){
  return near(docks[mode],lon,lat);
}
export function nearUkoBerth(lon,lat){
  return near(ukoBerths,lon,lat);
}
function near(row,lon,lat){
  if(!row)return false;
  for(let i=0;i<row.length;i+=3){
    const dy=(lat-row[i+1])*110900,r=row[i+2];
    if(Math.abs(dy)>r)continue;
    const dx=(lon-row[i])*111320*Math.cos(row[i+1]*Math.PI/180);
    if(dx*dx+dy*dy<r*r)return true;
  }
  return false;
}
