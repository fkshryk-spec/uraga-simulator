import {unproject} from './coordinates.js';
import {noPass,kurushimaTracks} from './kurushima.js';
import {KNOT} from './units.js';
import {WATCH_RANGE} from './giveway.js';

// 海上交通安全法6条の2、施行規則5条の2。短い直線の先読みだけでは
// 馬島越しに別の水道の船を拾うので、同じ水道上の進行距離を比較する。
function along(boat,x,z,player){
  const {lon,lat}=unproject(boat);
  if(!noPass(lon,lat))return;
  let best=Infinity,row;
  for(const [side,points] of Object.entries(kurushimaTracks)){
    let distance=0;
    for(let i=1;i<points.length;i++){
      const [p,q]=points[i-1],dx=(points[i][0]-p)*91000,dz=(q-points[i][1])*111000,n=Math.hypot(dx,dz);
      const a=(lon-p)*91000,b=(q-lat)*111000;
      const t=Math.min(n,Math.max(0,(a*dx+b*dz)/n));
      const d=Math.hypot(a-t*dx/n,b-t*dz/n);
      if(d<best){
        best=d;
        row={boat,player,side,s:distance+t,along:(x*dx+z*dz)/n,cross:(x*dz-z*dx)/n,speed:Math.hypot(x,z)};
      }
      distance+=n;
    }
  }
  if(row&&Math.abs(row.along)>Math.abs(row.cross))return row;
}
export function checkKurushima(sim,vx,vz){
  const v=sim.west;
  if(!v?.inKuru)return;
  v.kuruOvertake=false;
  const list=[along(sim.own,vx,vz,true)];
  for(const t of sim.traffic){
    if(!t.active||t.routeHeld||t.wait>0||!(t.speed>0))continue;
    const scale=t.giveWayFactor??1;
    list.push(along(t,t.dx*scale,t.dz*scale,false));
  }
  const rows=list.filter(Boolean).sort((a,b)=>Math.sign(b.along)*b.s-Math.sign(a.along)*a.s);
  for(const [i,a] of rows.entries()){
    for(let j=i-1;j>=0;j--){
      const b=rows[j];
      if(a.side!==b.side||a.along*b.along<=0||Math.abs(a.s-b.s)>WATCH_RANGE)continue;
      if(b.speed<4*KNOT||b.boat.navStatus===7||b.boat.fishingActive||b.boat.authorisedWorks||b.boat.slowEmergency)continue;
      if(Math.abs(a.along)<=Math.abs(b.along)+1e-6)continue;
      if(a.player){v.kuruOvertake=true;break;}
      const ratio=Math.min(b.along/a.along,b.speed/a.speed);
      a.boat.giveWayFactor=(a.boat.giveWayFactor??1)*ratio;
      a.boat.giveWayRule='kurushima';
      a.boat.giveWayTo=b.player?'自船':b.boat.name||String(b.boat.id);
      a.along*=ratio;a.speed*=ratio;
    }
  }
}
