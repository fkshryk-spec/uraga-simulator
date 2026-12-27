import {project} from './coordinates.js';

// Extracts from data/west-coast.json (MLIT N03). These segments face port
// approaches. The ferry slips occupy only the shoreward edge of each inlet.
export const etajimaPorts=[
  ['切串西沖','Kirikushi Nishioki',132.47516,34.28425,132.47712,34.28498,.58],
  ['切串吹越','Kirikushi Fukikoshi',132.48255,34.28816,132.48306,34.28786,.5],
  ['小用','Koyo',132.49343,34.24934,132.49253,34.2477,.72],
  ['高田','Takata',132.43454,34.2369,132.43568,34.23693,.56],
  ['中町','Nakamachi',132.44345,34.22388,132.44488,34.22399,.58],
  ['天応','Tenno',132.50904,34.29276,132.50758,34.29229,.52],
  ['宇品','Ujina',132.45742,34.35152,132.45249,34.3528,.37],
  ['呉中央桟橋','Kure',132.55629,34.24008,132.55521,34.24089,.42]
].map(([name,en,a,b,c,d,t])=>{
  const p=project(a,b),q=project(c,d),dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz);
  const x=p.x+t*dx,z=p.z+t*dz,ux=dx/L,uz=dz/L;
  const half=Math.min(94,L*(Math.min(t,1-t)-.035));
  const point=(along,out)=>({x:x+along*ux+out*uz,z:z+along*uz-out*ux});
  return {name,en,x,z,theta:-Math.atan2(uz,ux),half,point};
});
