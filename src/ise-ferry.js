// Ramp pins and offshore starts differ deliberately. The guide between
// them is an estimate, independent of the two Nagoya through lanes.
export const iseTerminals=[
  {part:183,key:'tobaFerry',name:'鳥羽港（伊勢湾横断）',en:'Toba · Ise Bay ferry',lon:136.8471193,lat:34.4808601},
  {part:184,key:'iragoFerry',name:'伊良湖港（伊勢湾横断）',en:'Irago · Ise Bay ferry',lon:137.0195425,lat:34.5844467}
];
export const iseStarts={
  183:['鳥羽 → 伊良湖（伊勢湾横断）','Toba → Irago · Ise Bay'],
  184:['伊良湖 → 鳥羽（伊勢湾横断）','Irago → Toba · Ise Bay'],
  185:['横断手前 → 伊良湖（大型船あり）','Before crossing → Irago · large ships'],
  186:['横断手前 → 鳥羽（大型船あり）','Before crossing → Toba · large ships']
};
export const isIseFerry=(id,part)=>id==='irago'&&Object.hasOwn(iseStarts,part);
export function iseTrack(part){
  const line=[
    [136.8479857,34.4820068],[136.84956,34.4841],[136.8497,34.4875],
    [136.8491,34.4903],[136.8514,34.4932],[136.8568,34.49565],
    [136.876,34.5019],[136.895,34.507],[136.914,34.511],
    [136.9431,34.5262],[136.967,34.5483],
    [136.982,34.5563],[137.0106,34.5807],
    [137.0134,34.5862],[137.0143,34.5913],[137.0175,34.59315],
    [137.02085,34.59224],[137.02199,34.5896],[137.0201285,34.5857091]
  ];
  if(part===185)return line.slice(11);
  if(part===186)return line.slice(0,13).reverse();
  return part===184?line.reverse():line;
}
export function iseCrossing(route,part){
  const [name,en]=iseStarts[part];
  return {...route,name,en,points:iseTrack(part),iseFerry:part};
}
