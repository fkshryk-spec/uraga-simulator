// Only launch labels are eagerly loaded. Stops are indices in the lazy chart.
const towns=[
  ['havana','ハバナ','Havana'],['varadero','バラデロ','Varadero'],
  ['north','北岸沖','North coast'],['east','東端沖','Eastern cape'],
  ['santiago','サンティアゴ','Santiago'],['turquino','トゥルキーノ山沖','Pico Turquino'],
  ['caribbean','カリブ海沖','Caribbean Sea'],
  ['cienfuegos','シエンフエゴス','Cienfuegos'],['youth','青年島','Isla de la Juventud'],
  ['west','西端沖','Western cape'],['gulf','北西沖','Northwest offshore'],
  ['mariel','マリエル','Mariel']
];
export const cubaStarts={
  0:['一周・時計回り（ハバナ発着）','Clockwise loop · Havana'],
  2:['一周・反時計回り（ハバナ発着）','Counterclockwise loop · Havana'],
  62:['沖合一周・時計回り（高速航行向け）','Offshore loop · clockwise'],
  63:['沖合一周・反時計回り（高速航行向け）','Offshore loop · counterclockwise']
};
const stages={};
for(let i=0;i<towns.length;i++){
  const a=towns[i],b=towns[(i+1)%towns.length];
  for(const reverse of [false,true]){
    const id=reverse?50+i:i?25+i:1;
    const [from,to]=reverse?[b,a]:[a,b];
    stages[id]={a:a[0],b:b[0],reverse};
    cubaStarts[id]=[1,2].map(j=>from[j]+' → '+to[j]);
  }
}
export function cubaStage(chart,part){
  if(part===62||part===63)return {points:part===62?chart.offshore:chart.offshore.toReversed(),reverse:part===63,loop:true};
  const stage=stages[part];
  if(!stage)return {points:part===2?chart.opposite:chart.route,reverse:part===2,loop:true};
  const points=chart.route.slice(chart.stops[stage.a],(chart.stops[stage.b]||chart.route.length-1)+1);
  return {points:stage.reverse?points.reverse():points,reverse:stage.reverse,loop:false};
}
