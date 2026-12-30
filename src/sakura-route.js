// A short estimated link on the existing Kagoshima chart, independent of
// the seven-call Amami voyage. Pins mark ramps, not the offshore starts.
export const ferryPorts=[
  {part:181,key:'kagoshimaHonko',name:'鹿児島本港（桜島フェリー）',en:'Kagoshima · Sakurajima Ferry',lon:130.56340,lat:31.59696},
  {part:182,key:'sakurajima',name:'桜島港',en:'Sakurajima Port',lon:130.59851,lat:31.59217}
];
export function isSakura(id,part){
  return id==='ryukyu'&&(part===181||part===182);
}
// Exercise limit for the two simulated breakwater openings, not a port rule.
export const fitsSakura=ship=>ship?.length<=175;
export function sakuraTrack(part){
  const line=[
    [130.564736,31.597848],[130.56615,31.59792],[130.56895,31.59802],
    [130.5721,31.59831],[130.5739,31.59831],[130.581,31.5974],
    [130.59405,31.5948],[130.59635,31.59435],[130.597376,31.593242]
  ];
  return part===182?line.reverse():line;
}

export function sakuraCrossing(route,part){
  const points=sakuraTrack(part),ports=part===181?ferryPorts:[...ferryPorts].reverse();
  return {...route,chart:{...route.chart,route:points},sakura:{ports,stops:[0,points.length-1]},
    name:'桜島フェリー（推定経路）',en:'Sakurajima Ferry · estimated track'};
}
