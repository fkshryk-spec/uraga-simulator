import {METRES_PER_NM} from './units.js';
// Read-only fictional CH 13 traffic. No radio I/O or manoeuvring commands.
// https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/20250701_tokyowantebiki_jp.pdf
import {inside,uraga} from './zones.js';
const sessions=new WeakMap();
const muted=new WeakSet();
export function setRadioEnabled(sim,enabled){
  if(enabled)muted.delete(sim);
  else {muted.add(sim);delete session(sim).pending;}
}
export function copyRadio(sim){return structuredClone(sessions.get(sim));}
export function restoreRadio(sim,r){if(r)sessions.set(sim,structuredClone(r));else sessions.delete(sim);}
function session(sim){
  let r=sessions.get(sim);
  if(!r||r.last>sim.time){
    r={messages:[],seq:0,last:sim.time,next:15,recent:new Map()};
    sessions.set(sim,r);
  }
  return r;
}
export function radioState(sim){
  return {channel:'13',messages:session(sim).messages};
}

function contact(t,own){
  if(t===own||t.active===false||t.id==null||t.restricted||t.voyage?.arrived||t.wait>0||
    t.spec?.model==='tug'||t.giveWayRule==='emergency'||t.giveWayRule==='coast')return;
  const name=String(t.name??'').trim();
  if(!name||name===String(t.id)||/^(?:[0-9 ]+|unknown|n\/a|不明|船名不明)$/i.test(name))return;
  const range=Math.hypot(t.x-own.x,t.z-own.z);
  if(!(range<=10*METRES_PER_NM))return;
  const factor=t.giveWayFactor??1;
  const vx=(t.dx??Math.sin(t.heading)*t.speed)*factor,vz=(t.dz??-Math.cos(t.heading)*t.speed)*factor;
  const speed=Math.hypot(vx,vz);
  if(!Number.isFinite(speed)||speed<1)return;
  return {t,name,en:t.nameEn||name,range,vx,vz,speed};
}
const cross=(ax,az,bx,bz)=>ax*bz-az*bx;

// Phrases reflect existing movement, never a proposed manoeuvre for the player.
function situation(a,b){
  const x=b.t.x-a.t.x,z=b.t.z-a.t.z,d=Math.hypot(x,z);
  const clear=Math.max(320,(a.t.spec?.length||0)+(b.t.spec?.length||0));
  if(d<clear||d>5000)return;
  const cosine=(a.vx*b.vx+a.vz*b.vz)/(a.speed*b.speed);
  const ax=(x*a.vx+z*a.vz)/a.speed,az=cross(a.vx,a.vz,x,z)/a.speed;
  const bx=(-x*b.vx-z*b.vz)/b.speed,bz=cross(b.vx,b.vz,-x,-z)/b.speed;
  if(cosine>.995&&Math.abs(az)<210&&Math.abs(bz)<210&&d>clear+200&&d<2700){
    const [tail,lead]=ax>0?[a,b]:[b,a];
    if(tail.speed<=lead.speed+.35)return {from:tail,to:lead,kind:'follow'};
    if(tail.t.giveWayTo===lead.name&&tail.t.giveWayFactor<.98)return {from:tail,to:lead,kind:'slow'};
    return;
  }
  const dx=b.vx-a.vx,dz=b.vz-a.vz;
  const seconds=-(x*dx+z*dz)/(dx*dx+dz*dz);
  const cpa=Math.hypot(x+dx*seconds,z+dz*seconds);
  if(!(seconds>25&&seconds<600&&cpa>=clear&&cpa<1600))return;
  if(cosine<-.97&&ax>0&&bx>0&&az<0&&bz<0)return {from:a,to:b,kind:'pass'};
  if(Math.abs(cosine)>.75)return;
  // At the intersection of their projected tracks, the later vessel passes astern.
  const det=cross(a.vx,a.vz,b.vx,b.vz);
  const ta=cross(x,z,b.vx,b.vz)/det,tb=cross(x,z,a.vx,a.vz)/det;
  if(Math.min(ta,tb)<15||Math.max(ta,tb)>600)return;
  if(ta>tb&&az>0)return {from:a,to:b,kind:'astern'};
  if(tb>ta&&bz>0)return {from:b,to:a,kind:'astern'};
}

// The spoken and log versions include call signs. The subtitle already identifies
// the two speakers on its own line, so there it is enough to show the substance.
const dialogue={
  pass:['左舷対左舷で行きます。','左舷対左舷ですね。了解しました。','I will pass you port to port.','Understood. We will pass port to port.'],
  follow:['距離をとって、そちらの後ろにつきます。','こちらの後ろですね。了解しました。','I will keep my distance and follow you.','Understood. You will follow at a distance.'],
  slow:['減速して、そちらの後ろにつきます。','減速してこちらの後ろですね。了解しました。','I am slowing down to follow you.','Understood. You are slowing down to follow me.'],
  astern:['そちらの船尾を通ります。','本船の船尾ですね。了解しました。','I will pass astern of you.','Understood. You will pass astern of me.']
};
const station={name:'東京マーチス',en:'Tokyo MARTIS',t:{id:'tokyo-martis'}};
const information={
  pass:['左前方から反航船が近づいています。','左前方の反航船、了解しました。','Information. An approaching vessel is on your port bow.','Understood. An approaching vessel on my port bow.'],
  follow:['すぐ前に同じ方向へ向かう船がいます。','前方の同航船、了解しました。','Information. A vessel is ahead of you on the same course.','Understood. A vessel ahead on the same course.'],
  astern:['前方を右から左に横切る船がいます。','右から左への横切り船、了解しました。','Information. A vessel is crossing ahead from starboard to port.','Understood. A vessel is crossing ahead from starboard to port.']
};
// Use flag metadata first, then only a standard vessel MMSI. A Latin name
// alone does not establish the ship's flag. https://www.itu.int/gladapp/Allocation/MIDs
function foreign(t){
  const flag=String(t.flag??'').trim().toUpperCase();
  if(/^[A-Z]{2,3}$/.test(flag)&&!['UNK','XX','XXX','ZZ'].includes(flag))
    return flag!=='JP'&&flag!=='JPN';
  const mmsi=String(t.mmsi||t.id);
  return /^[2-7]\d{8}$/.test(mmsi)&&!/^43[12]/.test(mmsi);
}
function inChannel(sim,pair){
  return !sim.west&&!!information[pair.kind]&&inside(pair.from.t,uraga)&&inside(pair.to.t,uraga);
}
function record(r,now,{from,to,kind},martis){
  const [ja,ack,en,readback]=(martis?information:dialogue)[kind];
  const [first,second]=martis?[station,from]:[from,to];
  const international=foreign(first.t)||foreign(second.t);
  function add(a,b,time,body,bodyEn,reply){
    const text=b.name+'、こちら'+a.name+'。'+body+(reply?'以上。':'どうぞ。');
    const textEn=b.en+', this is '+a.en+'. '+bodyEn+(reply?' Out.':' Over.');
    r.messages.push({id:++r.seq,time,channel:'13',speaker:a.name,speakerEn:a.en,
      recipient:b.name,recipientEn:b.en,fromId:a.t.id,toId:b.t.id,international,body,bodyEn,text,textEn});
  }
  add(first,second,r.pending.time,ja,en,false);
  add(second,first,now,ack,readback,true);
  if(r.messages.length>48)r.messages.splice(0,2);
}

export function radioTick(sim){
  if(sim.ended||muted.has(sim))return;
  const r=session(sim);
  r.last=sim.time;
  if(sim.time<r.next)return;
  r.next=sim.time+8;
  for(const [key,until] of r.recent)if(until<=sim.time)r.recent.delete(key);
  const nearby=sim.traffic.map(t=>contact(t,sim.own)).filter(Boolean).sort((a,b)=>a.range-b.range).slice(0,48);
  // Release complete exchanges only. If either ship leaves or changes its
  // manoeuvre before the readback, discard the incomplete pair.
  if(r.pending){
    const p=r.pending;
    const a=nearby.find(v=>v.t.id===p.from),b=nearby.find(v=>v.t.id===p.to);
    const pair=a&&b&&situation(a,b);
    if(pair&&pair.kind===p.kind&&pair.from===a){
      if(p.martis&&!inChannel(sim,pair)){delete r.pending;return;}
      record(r,sim.time,pair,p.martis);
      if(p.martis)r.nextMartis=sim.time+600;
      r.previous=p.kind;
      r.recent.set(p.key,sim.time+900);
      r.next=sim.time+120;
    }
    delete r.pending;
    return;
  }
  let best;
  for(let i=0;i<nearby.length;i++)for(let j=i+1;j<nearby.length;j++){
    const a=nearby[i],b=nearby[j];
    if(a.name===b.name||a.t.id===b.t.id)continue;
    const key=JSON.stringify([a.t.id,b.t.id].sort());
    if(r.recent.has(key))continue;
    const pair=situation(a,b);
    if(!pair)continue;
    const score=a.range+b.range+(pair.kind===r.previous?5000:0)+(pair.kind==='follow'?2100:0);
    if(!best||score<best.score)best={...pair,key,score};
  }
  if(!best)return;
  // The station only describes a real second contact in the simulated
  // channel. Avoid repeated announcements and never involve the player's ship.
  const martis=sim.time>=(r.nextMartis??0)&&inChannel(sim,best);
  r.pending={time:sim.time,martis,from:best.from.t.id,to:best.to.t.id,key:best.key,kind:best.kind};
  r.next=sim.time+5;
}
