// Published port pairs, estimated approaches in [longitude, latitude].
// These are not pilotage instructions or recorded AIS tracks. See SHODO-ROUTES.md.
import {shodoFaces} from './shodo-coast.js';

// The final two legs are also the short harbour exercise. End in water
// before the quay, so a player can slow down and choose their approach.
const entrances={
  tonosho:[[134.161,34.496],[134.1658,34.4958],[134.169,34.4941]],
  ikeda:[[134.2165,34.45],[134.22,34.46],[134.2238,34.471]],
  sakate:[[134.314,34.438],[134.316,34.444],[134.318,34.449]],
  fukuda:[[134.366,34.545],[134.362,34.5436],[134.353,34.54303]]
};
function voyage(ja,en,port,legs){
  return {ja,en,port,points:[...legs,...entrances[port],shodoFaces[port][3]]};
}

// 250–256. Keep this order stable for atlas selections and voyages on disk.
export const shodoRoutes=[
  voyage('高松 → 土庄','Takamatsu to Tonosho','tonosho',[
    [134.052,34.355],[134.0534,34.36],[134.0533,34.3635],[134.056,34.371],
    [134.0735,34.391],[134.081,34.406],[134.09,34.428],[134.101,34.451],
    [134.128,34.467],[134.137,34.478],[134.14,34.49],[134.146,34.495],
    [134.154,34.4965]
  ]),
  voyage('高松 → 池田','Takamatsu to Ikeda','ikeda',[
    [134.052,34.355],[134.0534,34.36],[134.0533,34.3635],[134.056,34.371],
    // Complete the turn outside the southern boundary.
    // Segment to 134.192 crosses the modelled Bisan East axis at 90°.
    [134.075,34.387],[134.102,34.395],[134.138,34.404],[134.167,34.405],[134.17983,34.403],
    [134.192,34.425],[134.212,34.44]
  ]),
  voyage('高松東港 → 坂手','Takamatsu East to Sakate','sakate',[
    [134.0729,34.3595],[134.0738,34.367],[134.08,34.381],[134.09,34.394],
    [134.142,34.406],[134.174,34.4075],[134.21,34.403],[134.239,34.3995],
    [134.277,34.407],[134.304,34.422]
  ]),
  voyage('新岡山 → 土庄','Shin-Okayama to Tonosho','tonosho',[
    [134.003,34.599],[134.0125,34.6],[134.026,34.602],[134.038,34.599],
    [134.044,34.593],[134.049,34.586],[134.059,34.581],[134.064,34.568],
    [134.075,34.554],[134.132,34.514],[134.152,34.501]
  ]),
  // Pass off Ieura and Karato. This does not simulate intermediate berthing.
  voyage('宇野 → 豊島（家浦・唐櫃）→ 土庄','Uno via Teshima (Ieura, Karato) to Tonosho','tonosho',[
    [133.951,34.4885],[133.955,34.485],[133.96,34.4835],[133.97,34.484],
    [133.98,34.484],[133.989,34.489],[134.002,34.499],[134.007,34.508],
    [134.0155,34.511],[134.023,34.5101],[134.036,34.498],[134.049,34.492],
    [134.0578,34.4911],[134.063,34.495],[134.067,34.5],[134.081,34.503],
    [134.089,34.5],[134.0995,34.493],[134.11,34.494],[134.14,34.4975]
  ]),
  voyage('神戸（三宮）→ 坂手','Kobe (Sannomiya) to Sakate','sakate',[
    [135.197,34.677],[135.195,34.667],[135.189,34.656],[135.1883,34.6515],
    [135.185,34.641],[135.172,34.617],[135.141,34.593],[135.109,34.58],
    [135.089,34.582],[135.0507,34.6045],[135.01,34.6271],[134.979,34.6254],
    [134.926,34.618],[134.856,34.582],[134.7,34.532],[134.5,34.463],
    [134.385,34.421],[134.349,34.415],[134.326,34.419],[134.313,34.429]
  ]),
  voyage('姫路 → 福田','Himeji to Fukuda','fukuda',[
    [134.675,34.75],[134.68,34.74],[134.675,34.729],[134.646,34.708],
    [134.58,34.699],[134.524,34.695],[134.482,34.683],[134.458,34.675],
    [134.437,34.658],[134.422,34.64],[134.4,34.605],[134.383,34.58],
    [134.373,34.56],[134.37,34.5495]
  ])
];

// The same ferry stops are served in both directions. Only the port pairs
// and order of calls are from timetables. Reuse the port approaches in
// reverse, but give the directed channels their own exercise tracks.
// 300–306 correspond to 250–256. Keep both sets stable for saved voyages.
function islandDeparture(i,ja,en,to,edit){
  const {port,points}=shodoRoutes[i];
  const track=points.slice().reverse();
  edit?.(track);
  return {port,points:track,to,returning:true,ja:ja+'（復路・模擬）',en:en+' (simulated return)'};
}
export const shodoReturns=[
  // Cross the simulated Bisan East route nearly perpendicular to its axis.
  islandDeparture(0,'土庄 → 高松','Tonosho to Takamatsu',['高松','Takamatsu'],p=>{
    p.splice(10,1,[134.0962,34.428]);
  }),
  islandDeparture(1,'池田 → 高松','Ikeda to Takamatsu',['高松','Takamatsu'],p=>{
    p[6]=[134.18,34.403];
  }),
  // Westbound on the north side, then leave towards Takamatsu East.
  islandDeparture(2,'坂手 → 高松東港','Sakate to Takamatsu East',['高松東港','Takamatsu East'],p=>{
    p.splice(6,3,[134.239,34.401],[134.224,34.405],[134.19,34.4178],[134.182,34.4027],[134.17,34.404]);
  }),
  islandDeparture(3,'土庄 → 新岡山','Tonosho to Shin-Okayama',['新岡山','Shin-Okayama']),
  islandDeparture(4,'土庄 → 豊島（唐櫃・家浦）→ 宇野','Tonosho via Teshima (Karato, Ieura) to Uno',['宇野','Uno']),
  // Match the eastbound Akashi track in traffic-west.js, never the
  // westbound leg of the trip from Kobe.
  islandDeparture(5,'坂手 → 神戸（三宮）','Sakate to Kobe (Sannomiya)',['神戸（三宮）','Kobe (Sannomiya)'],p=>{
    p.splice(11,6,[134.93,34.605],[134.983,34.618],[135.008,34.6196],[135.046,34.599],[135.071,34.584],[135.106,34.578]);
  }),
  islandDeparture(6,'福田 → 姫路','Fukuda to Himeji',['姫路','Himeji'])
];
