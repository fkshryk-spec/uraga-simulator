import {project,offset,routes,centre} from './zones.js';
import {bayPassages} from './bay-rules.js';

// 横浜海上保安部 錨地参考図 2025年5月 p.2. Each tuple is latitude
// minutes/seconds N of 35°, longitude minutes/seconds E of 139°.
const coord=([n,s,e,t])=>[139+e/60+t/3600,35+n/60+s/3600];
const toXY=p=>project(...p);
const circle=offset(coord([28,51,45,3]),89,2170);
const anchorData=[
  ['KL',[[27,3,45,2],[28,33,47,28],[27,56,48,1],[26,36,45,47]]],
  ['YL4',[[25,6,41,43],[25,19,42,36],[25,43,42,51],[25,17,43,32],[24,58,42,57],[24,27,42,30]]],
  ['YK2',[[27,38,43,31]],200],
  ['YK3',[[27,31,43,19]],170],
  ['ON',[[27,22,45,1]],450],
  ['N4',[[22,29,41,6]],450],
  ['NR',[[21,52,41,8]],650],
  ['YL5',[[23,29,40,59],[23,57,41,33],[24,30,41,53],[24,8,42,19],[22,56,41,41]]],
  ['YL1',[[26,59,44,29]],575],
  ['YL3',[[26,1,43,2],[26,33,43,22],[26,48,43,42],[27,23,44,27],[26,36,45,47],[25,30,43,54]]],
  ['Y2',[[27,10,43,17],[27,34,43,53],[27,54,44,5],[27,23,44,27],[26,48,43,42]]],
  ['Y1',[[26,49,41,44],[27,11,42,7],[27,19,42,31],[26,33,43,22],[26,1,43,2]]],
  ['N1',[[23,20,39,16],[23,41,39,48],[23,21,40,6],[23,1,39,36]]],
  ['N2',[[22,48,39,38],[23,16,40,20],[23,0,40,41],[22,31,39,58]]],
  ['N3',[[22,43,39,30],[22,48,39,38],[22,31,39,58],[23,0,40,41],[22,46,40,59],[22,36,40,48],[21,48,40,39],[21,54,39,36],[21,35,39,4]]],
  ['K2',[[29,35,46,58],[29,24,47,6],[29,11,46,37],[29,0,46,44],[28,39,46,36],[28,33,46,23],[29,9,45,59]]],
  ['K1',[[29,23,47,56],[28,50,48,33],[28,15,48,33],[27,56,48,1],[28,33,47,28]]],
  ['KK2',[[28,25,45,1],[28,33,45,14],[28,7,45,38],[28,0,45,25]]],
  ['KK1',[[29,9,45,59],[28,33,46,23],[28,21,45,56],[28,50,45,16]]],
  ['YK1',[[27,55,43,12],[28,19,44,8],[27,54,44,5],[27,34,43,53]]]
];
const mean=ring=>({x:ring.reduce((a,b)=>a+b.x,0)/ring.length,z:ring.reduce((a,b)=>a+b.z,0)/ring.length});
export const bayAnchorages=anchorData.map(([id,points,radius])=>{
  const ring=points.map(coord).map(toXY);
  if(id==='K2'){
    // The fourth–fifth leg follows the *outside* of the quarantine circle.
    const c=toXY(circle),angle=p=>Math.atan2(p.x-c.x,c.z-p.z);
    const a=angle(ring[3]),b=angle(ring[4])-2*Math.PI;
    ring.splice(4,0,...Array.from({length:9},(_,i)=>toXY(offset(circle,(a+(b-a)*(i+1)/10)*180/Math.PI,450))));
  }
  return {id,ring,radius,center:mean(id==='K2'?ring.slice(0,3):ring)};
});

// 厚生省告示第299号. Quarantine areas are separate, not general anchorages.
function chain(start,...legs){
  const points=[start];
  for(const leg of legs)points.push(offset(points.at(-1),...leg));
  return points;
}
function yokosukaQ(){
  // The two rays intersect adjacent segments of the outer port boundary.
  const [,corner,a]=chain(coord([19,49,38,27]),[64,2470],[46.5,1450]).map(toXY);
  const b=toXY(offset(coord([15,22,44,43]),90,1000));
  const light=coord([19,9,40,31]),west=offset(light,311,1380);
  function meet(p,bearing,a,b){
    const dx=b.x-a.x,dz=b.z-a.z;
    const u=toXY(p),v=toXY(offset(p,bearing,1000));
    const f=((u.x-a.x)*(v.z-u.z)-(u.z-a.z)*(v.x-u.x))/(dx*(v.z-u.z)-dz*(v.x-u.x));
    return {x:a.x+f*dx,z:a.z+f*dz};
  }
  return [toXY(light),toXY(west),meet(west,10,corner,a),a,meet(light,50,a,b)];
}
function keihinQ(){
  const tokyo=chain(coord([33,57,49,59]),[112,1160],[22,285]);
  const c=offset(tokyo.at(-1),292,580);
  for(let i=1;i<=18;i++)tokyo.push(offset(c,112-i*10,580));
  const east=coord([27,24,42,25]),west=coord([26,53,41,38]);
  const yoko=[offset(east,138,1562),...chain(offset(east,138,2190),[131,920]),
    offset(west,126.5,3365),offset(west,126.5,2037)];
  return [tokyo.map(toXY),yoko.map(toXY),[toXY(circle)]];
}
export const quarantine=[
  chain(coord([24,18,49,18]),[85,3500],[355,1500],[265,3500]).map(toXY),
  chain(offset([140+2/60+45/3600,35+34/60+5/3600],341,1440),[238,4010],[323,1000],[53,4000]).map(toXY),
  yokosukaQ(),...keihinQ()
].map(ring=>({ring,center:mean(ring),radius:ring.length===1?450:null}));

// Main chart already draws Uraga, Nakanose and the entrance. Bay packs
// use a separate renderer and need the southern routes here too.
export function drawBayChart(ctx,w,h,m,X,Z,en,bayPack,anchorIcon){
  ctx.save();
  ctx.lineJoin='round';ctx.textAlign='center';ctx.font='bold 11px "Yu Gothic",sans-serif';
  const visible=(x,z,pad=0)=>x>=-pad&&x<=w+pad&&z>=-pad&&z<=h+pad;
  const stroke=(p,color,dash=[],close=false,fill='')=>{
    ctx.beginPath();ctx.setLineDash(dash);
    for(const q of p)ctx.lineTo(X(q.x),Z(q.z));
    if(close)ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
  };
  function label(x,y,text,color){
    ctx.strokeStyle='#072335';ctx.lineWidth=3;ctx.strokeText(text,x,y);
    ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  for(const a of [...bayAnchorages,...quarantine]){
    const x=X(a.center.x),y=Z(a.center.z);
    if(!visible(x,y,4000*m+15))continue;
    const color=a.id?'#ddb0fe':'#ffc464';
    ctx.lineWidth=m<.012?.85:1.3;
    if(a.radius){
      ctx.beginPath();ctx.arc(x,y,a.radius*m,0,Math.PI*2);
      ctx.fillStyle=color+'18';ctx.fill();
      ctx.strokeStyle=color;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
    }else stroke(a.ring,color,[3,3],true,color+'18');
    if(m>.017&&visible(x,y,8)){
      if(a.id)anchorIcon(ctx,x,y,color,m<.03?.68:1);
      if(m>.031||!a.id)label(x,y+(a.id?-10:4),a.id||(en?'Quarantine':'検疫'),color);
    }
  }
  for(const r of bayPack?[...routes,...bayPassages]:bayPassages){
    const {ring,gates}=r;
    if(ring.every(p=>X(p.x)<0)||ring.every(p=>X(p.x)>w)||ring.every(p=>Z(p.z)<0)||ring.every(p=>Z(p.z)>h))continue;
    ctx.lineWidth=m<.008?1:1.65;
    stroke(ring,'transparent',[],true,'#ff695928');
    for(let i=0;i<ring.length;i++){
      const gate=gates.includes(i)||i===r.shared;
      stroke([ring[i],ring[(i+1)%ring.length]],gate?'#ffcd72':'#ff796b',gate?[4,3]:[]);
    }
    if(r.id==='uraga')stroke(centre,'#ffb69a',[4,3]);
    const p=r.outer??ring[0],name=r.name??(r.id==='uraga'?'浦賀水道航路':'中ノ瀬航路');
    const text=en?(r.en??(r.id==='uraga'?'Uraga':'Nakanose')):name;
    if(m>.01||w>440)label(X(p.x),Z(p.z)+15,text,'#ffccab');
  }
  ctx.restore();
}
