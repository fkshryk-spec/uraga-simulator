import {gulfPorts} from './gulf-ports.js';

// Only the channel entrances. The off-lying joins are deliberately separated
// from the near-port legs used by the shoreline patch in scripts/.
const sabine=[[-93.8648,29.726],[-93.8537,29.707],[-93.842,29.68],[-93.836,29.652,'サビン水路口']];
const calcasieu=[[-93.3455,29.755],[-93.344,29.736],[-93.344,29.706,'カルカシュー水路口']];
export const inlets={
  houston:[[-94.978105,29.605025],[-94.975878,29.602723],[-94.975077,29.599792],[-94.974789,29.58924],[-94.974065,29.586232],[-94.972071,29.583699],[-94.913802,29.532839,'ガルベストン湾'],[-94.831,29.456],[-94.785,29.396],[-94.754,29.358],[-94.709,29.335],[-94.64,29.302,'ガルベストン湾口'],[-94.55,29.244]],
  freeport:[[-95.299,28.932],[-95.292,28.918,'フリーポート港口'],[-95.279,28.889]],
  corpus:[[-97.165,27.819],[-97.119,27.82],[-97.087,27.826],[-97.067,27.838],[-97.051,27.84,'ポート・アランサス'],[-97.034,27.835],[-97.016,27.825],[-96.976,27.804]],
  sabine,
  golden:[[-93.908,29.76],[-93.889,29.751],[-93.874,29.7417],...sabine],
  cameron:[[-93.336,30.017],[-93.34,29.983],[-93.34,29.923],[-93.347,29.863],[-93.347,29.801],[-93.345,29.7705,'カルカシュー・パス'],...calcasieu],
  calcasieu
};
export const gulfHub=[-89.1,25.55,'メキシコ湾'];
export const gulfExits={
  east:[[-85,24.17,'メキシコ湾東部'],[-83.1,23.84],[-81.15,23.8,'フロリダ海峡'],[-80.2,24.72],[-79.87,25.45],[-79.54,26.5],[-79.25,27.4],[-78.2,28.55],[-75,29.75,'大西洋・欧州方面']],
  west:[[-86.54,22.85],[-85.74,21.56,'ユカタン海峡'],[-85.55,20.34],[-84,18.9],[-81.4,17.5,'カリブ海'],[-79.75,15.9],[-79.64,13.1],[-79.9,10.35],[-79.9169,9.4215,'コロン沖・パナマ運河北口']]
};
export function gulfRoutes(mississippi){
  const mouth=mississippi.findIndex(p=>p[2]==='ミシシッピ川河口沖');
  const river=mississippi.slice(mouth,mississippi.findIndex(p=>p[0]===-89.863615)).reverse();
  return gulfPorts.flatMap(p=>Object.entries(gulfExits).map(([exit,legs])=>{
    const coastal=p.key==='plaquemines'?river:inlets[p.key]??[];
    const end=exit==='east'?'フロリダ海峡・欧州方面':'ユカタン海峡・パナマ方面';
    return {id:'gulf-'+p.key+'-'+exit,region:'cu',gulf:true,exit,key:p.key,name:p.name+' → '+end,
      defaultShip:p.kind==='lng'?'lng':p.kind==='loop'?'vlcc':'crude',
      note:p.note+'　'+(exit==='east'?'欧州向けの大西洋出口まで。':'コロン沖まで。旧閘門に適合する船はパナマ運河・太平洋へ。')+'　航路・岸線・施設は推定。水深と入出港可否は未確認。',
      points:[[p.lon,p.lat,p.name],...coastal,gulfHub,...legs]};
  }));
}
