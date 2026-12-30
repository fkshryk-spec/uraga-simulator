// Civil Arctic passage exercises. See NORTH-ICE.md. No maritime clearances
// are read from these forecasts. Time is Unix ms UTC, distance m, speed kt.
const rad=Math.PI/180, hour=3600000, kt=.514444;
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const valid=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h;
const wrap=d=>(d%360+360)%360;
const utc=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+'Z';

function vessel(id,name,iceClass,length,beam,draft,speed,pc=iceClass){
  return [id,Object.freeze({id,name,iceClass,length,beam,draft,speed,pc})];
}
export const iceShips=Object.freeze(Object.fromEntries([
  vessel('container','耐氷コンテナ船','PC5',165,23,7.3,15),
  vessel('lng','砕氷LNG船','Arc7',299,50,11.8,19.5,'PC4'),
  vessel('tanker','耐氷タンカー','PC6',175,29,9.2,14),
  vessel('bulk','耐氷ばら積み船','PC7',190,32,12.9,13),
  vessel('cargo','耐氷一般貨物船','IA',109,18,6.2,12),
  vessel('breaker','民間砕氷船','PC2',142,31,7.4,17),
  vessel('supply','耐氷補給船','PC6',67,15,4.2,11),
  vessel('research','調査船','PC4',83,17,4.8,12),
  vessel('cruise','探検クルーズ船','PC6',129,22,5.8,15)
]));
export function iceLaw(route){
  return (route==='nw'?'カナダ北部VTSは300総トン以上などが対象。対象船は原則カナダ水域進入24時間前に通報。北極水域汚染防止規則・重油規制（例外あり）。'
    :'北極海航路管理水域は許可制。時期・海域・氷級・氷況に応じて砕氷船や氷海水先人の条件あり。')+
    '極地コード適用船の証明書（A/B/C）と運航マニュアルを想定。判定は模擬用・実航海不可。';
}

// MSC.1/Circ.1519 appendix, table 1.3, standard (not decayed) ice.
// Open, new, grey, grey-white, thin FY1/2, medium FY <1m / other,
// thick FY, second year, light/heavy multi-year.
const weights={
  PC2:[3,3,3,3,2,2,2,2,2,1,1,0],
  PC4:[3,3,3,3,2,2,2,2,1,0,-1,-2],
  PC5:[3,3,3,3,2,2,1,1,0,-1,-2,-2],
  PC6:[3,2,2,2,2,1,1,0,-1,-2,-3,-3],
  PC7:[3,2,2,2,1,1,0,-1,-2,-3,-3,-3],
  IA:[3,2,2,2,1,0,-1,-2,-3,-4,-5,-5]
};
export function iceRio(pc,tenths){
  const row=weights[pc];
  if(!Array.isArray(row)||!Array.isArray(tenths)||tenths.length!==row.length||
     !tenths.every(t=>valid(t,0,10))||Math.abs(tenths.reduce((a,b)=>a+b,0)-10)>1e-5)return null;
  return +row.reduce((v,w,i)=>v+w*tenths[i],0).toFixed(1);
}

// ECCC GeoMet 0.2° global forecast. Reject fill values, mixed model runs,
// off-centre replies, invalid dates and distant/stale fields.
function sameCell(a,b){
  return Math.abs(a.lat-b.lat)<=.11&&Math.abs(wrap(a.lon-b.lon+180)-180)<=.11;
}
function nearby(a,b){
  const dx=(wrap(a.lon-b.lon+180)-180)*Math.cos(rad*(a.lat+b.lat)/2);
  return 111195*Math.hypot(dx,a.lat-b.lat)<24000;
}
function readField(data,q,key){
  const feature=data?.features?.[0],p=feature?.properties,c=feature?.geometry?.coordinates;
  if(!p||data.layer!=='OCEAN.GIOPS.2D_'+key||!Array.isArray(c)||!sameCell(q,{lon:c[0],lat:c[1]}))return null;
  const run=Date.parse(p.dim_reference_time);
  if(Date.parse(p.time)!==q.valid||!valid(q.valid-run,0,240*hour)||!valid(q.fetched-run,0,48*hour))return null;
  return {value:key==='UUI'?p.uv_length:p.value,run};
}
export function iceFields(q,fields){
  const gl=readField(fields.GL,q,'GL');
  if(!gl||!valid(gl.value,0,1))return null;
  const a=gl.value;
  const field=(name,max)=>{
    const f=readField(fields[name],q,name);
    return f?.run===gl.run&&valid(f.value,0,max)?f.value:null;
  };
  // GE and SDV are volumes per unit grid cell area, not floe depths.
  const ge=field('GE',10),sdv=field('SDV',150),siii=field('SIII',1e6),uv=field('UUI',3);
  return {...q,run:gl.run,conc:a*10,
    thickness:a>=.05&&ge>0&&ge/a<8?ge/a:null,
    snow:a>=.05&&sdv!==null&&sdv/a<150?sdv/(100*a):null,
    pressure:siii===null?null:clamp(siii/25000),driftKt:uv===null?null:uv/kt};
}
let previous;
export async function fetchIce({lon,lat,epoch,signal}){
  if(!valid(lon,-540,540)||!valid(lat,55,90)||signal?.aborted)return null;
  const fetched=Date.now();
  if(!valid(epoch-fetched,-12*hour,216*hour))return null;
  const target=Math.round(epoch/(3*hour))*3*hour;
  const q={lon:wrap(lon+180)-180,lat,valid:target,fetched};
  if(previous&&sameCell(q,previous.q)&&target===previous.q.valid&&fetched-previous.q.fetched<900000&&!previous.signal?.aborted)
    return previous.promise;
  const ctrl=new AbortController();
  const abort=()=>ctrl.abort();
  const timer=setTimeout(abort,7000);
  signal?.addEventListener('abort',abort,{once:true});
  const field=async k=>{
    const layer='OCEAN.GIOPS.2D_'+k;
    const bounds=[lat-.05,q.lon-.05,lat+.05,q.lon+.05].map(x=>x.toFixed(4)).join(',');
    const url='https://geo.weather.gc.ca/geomet?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&CRS=EPSG:4326'+
      '&LAYERS='+layer+'&QUERY_LAYERS='+layer+'&INFO_FORMAT=application/json&WIDTH=101&HEIGHT=101&I=50&J=50'+
      '&BBOX='+bounds+'&STYLES=&FORMAT=image/png&TIME='+new Date(target).toISOString().replace('.000','');
    try{
      const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      return r.ok?await r.json():null;
    }catch{return null;}
  };
  const promise=(async()=>{
    const GL=await field('GL');
    const row=iceFields(q,{GL});
    if(!row||row.conc<.5)return row;
    const [GE,SDV,SIII,UUI]=await Promise.all(['GE','SDV','SIII','UUI'].map(field));
    return signal?.aborted?null:iceFields(q,{GL,GE,SDV,SIII,UUI});
  })().finally(()=>{
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
  });
  previous={promise,q,signal};
  return promise;
}

function conditions(o){
  const {epoch,segment='',windMS=5,windDir=270,currentKt=.2,currentDir=90}=o;
  const nw=o.route==='nw',date=new Date(epoch),m=date.getUTCMonth()+1;
  const lon=wrap(o.lon),east=!nw&&lon>=94&&lon<195;
  const closed=m<=5||m>=12;
  const channel=/海峡|海峡口|水道|ベロー/.test(segment);
  const limit=o.limit??(/レイ海峡/.test(segment)?7.5:/ジェームズ|ベロー/.test(segment)?8:/サンニコフ/.test(segment)?12.5:Infinity);
  const anchors=[1,1,1,.99,.93,.76,.45,.13,0,.37,.8,.98];
  const fraction=(date.getUTCDate()-7+date.getUTCHours()/24)/30.44;
  const winter=anchors[m-1]+(anchors[(m-1+Math.sign(fraction)+12)%12]-anchors[m-1])*Math.abs(fraction);
  const wave=Math.sin(lon*rad*12+o.lat+epoch/(hour*180))*.7+Math.cos(o.lat*3+epoch/(hour*58))*.35;
  const shelter=!nw&&lon<55&&o.lat<72;
  const base=(nw?4.4:east?4.1:2.8)+clamp((o.lat-72)*.45,-2,3)+wave+(channel ? .45 : 0);
  const manual=o.mode==='manual',f=manual?(typeof o.manual==='number'?{conc:o.manual}:o.manual):o.obs;
  const forecast=o.mode==='live'&&f&&valid(f.conc,0,10)&&valid(f.valid-epoch,-3*hour,3*hour)&&
    valid(Date.now()-f.fetched,0,12*hour)&&valid(f.valid-f.run,0,240*hour)&&nearby(o,f);
  const unknown=manual&&!valid(f?.conc,0,10);
  const data=manual||forecast?f:null;
  const stale=o.mode==='live'&&f&&Number.isFinite(f.valid)&&Math.abs(f.valid-epoch)>3*hour;
  const source=manual?'手動・氷組成は推定':forecast?
    'ECCC GIOPS 海氷予報（日次）有効 '+utc(f.valid)+' / 取得 '+utc(f.fetched)+' / 基準から約'+Math.floor((Date.now()-f.run)/hour)+'時間・氷種等は推定':
    stale?'予報の有効時刻外・一次情報未取得・推定':o.mode==='live'?'一次情報未取得・推定':'季節・位置から推定';
  const value=(k,max,d)=>valid(data?.[k],0,max)?data[k]:d;
  const seasonal=shelter?Math.max(0,wave+winter-.7):clamp(base+(10-base)*winter,0,10);
  const conc=+value('conc',10,seasonal).toFixed(2);
  const thickness=!conc?0:value('thickness',8,.09+.094*conc+winter*(east||nw ? .85 : .25)+wave*.06);
  const old=clamp(value('old',10,conc*clamp((o.lat-70)/9+(nw ? .25 : 0)+wave*.08)*.23),0,conc);
  const snow=conc?value('snow',1.5,.015+.21*winter+.05*old):0;
  const pressure=conc?value('pressure',1,clamp((conc-6)*.12+windMS*.013+wave*.12+(channel ? .11 : 0))):0;
  const ridge=conc>0&&pressure>.49;
  const fast=conc>9.5&&/湾|港|チクシ|ディクソン/.test(segment)&&!(data?.driftKt>.04);
  const kind=conc===0?'開水面':[
    fast?'定着氷':conc<3?'流氷・開水域':pressure>.65?'乱氷帯':'流氷',
    thickness<.3?'新生氷・若い氷':'一年氷',old>=.2?'多年氷':'',ridge?'氷丘脈':''
  ].filter(Boolean).join('・');
  const air=.02*windMS/kt;
  const ux=Math.sin((windDir+200)*rad)*air+Math.sin(currentDir*rad)*currentKt;
  const uy=Math.cos((windDir+200)*rad)*air+Math.cos(currentDir*rad)*currentKt;
  const driftKt=fast||!conc?0:value('driftKt',6,Math.hypot(ux,uy)*(1-.7*pressure));
  const driftDir=driftKt?wrap(Math.atan2(ux,uy)/rad):0;
  return {nw,east,closed,channel,limit,shelter,source,unknown,conc,thickness,snow,pressure,old,kind,
    driftKt,driftDir,fast,ridge,forecast:Boolean(forecast),floeSize:conc?10+conc**2*(1.8+pressure):0};
}

function mix(c,fraction=1){
  const ice=Array(12).fill(0);
  const i=[.1,.15,.3,.5,.7,1,1.2].findIndex(d=>c.thickness<d);
  // Treat broken channel as a mixture of open water and unchanged ice.
  ice[0]=10-c.conc*fraction;
  ice[i<0?8:i+1]=(c.conc-c.old)*fraction;
  ice[11]=c.old*fraction;
  return ice;
}

function convoy(o,c,own,formation){
  const lead=own.id==='breaker';
  const tail=o.role==='tail'&&!lead;
  const count=formation==='tow'||c.pressure>.76?1:c.conc>=7.5?2:c.conc>=5?3:4;
  const {container,research,cargo}=iceShips;
  const shallow=o.id==='ne-khatanga'||o.id==='ne-yenisei';
  const breaker=shallow?{...iceShips.breaker,length:80,beam:19,draft:4.7,name:'浅喫水砕氷船'}:iceShips.breaker;
  // Smaller vessels in the shoaler Canadian passage. Pick the ice-capable
  // trailing ship last, avoid a wider replacement when the player leads.
  const flotilla=formation==='solo'?[own]:[lead?own:breaker];
  if(formation!=='solo'){
    if(!tail&&!lead)flotilla.push(own);
    const pending=shallow?[research,research,research,research]:[container,cargo,container,research];
    while(flotilla.length-1<count-(tail?1:0)){
      const last=flotilla.length===count&&!tail;
      flotilla.push(last?research:pending[flotilla.length-1]);
    }
    if(tail)flotilla.push(own);
    if(formation==='assist')flotilla.splice(tail&&flotilla.length===2?1:2,0,breaker);
  }
  const used=new Map(),raw=mix(c);
  let index=0;
  const ships=flotilla.map((ship,i)=>{
    const me=ship===own&&(lead||!tail||i===flotilla.length-1)&&!used.has('own');
    if(me){index=i;used.set('own',true);}
    const n=used.get(ship.id)??0;
    used.set(ship.id,n+1);
    // A wider escortee also meets intact ice at the edges (§1.6).
    const edge=i?Math.max(0,1-breaker.beam/ship.beam):0;
    const fraction=ship.id==='breaker'||!i?1:edge+(1-edge)*clamp(.34+c.pressure*.35+.05*(i-1));
    const rio=iceRio(ship.pc,mix(c,fraction));
    return {...ship,key:ship.id+n,own:me,edge,rio,independentRio:iceRio(ship.pc,raw),offset:0,side:0};
  });
  return {ships,index};
}
function restrictions(o,c,own,ship,escorted){
  const high=own.id==='breaker'||own.iceClass==='Arc7';
  const risk=ship.independentRio<0||c.ridge||c.old>=1;
  const escort=!high&&(c.conc>6||c.pressure>.52||ship.independentRio< -10||
    own.pc==='IA'&&risk||c.closed&&c.conc>=4)||own.id==='lng'&&c.east&&c.closed&&c.conc>8;
  const reason=o.permit===false?'許可期間外（模擬）':
    // Estimated depth limits remain advisory, independent of ice clearance.
    o.visibility<150?'視程不足・回復待ち':
    c.closed&&!high&&c.conc>=6&&(c.nw||c.east||own.pc==='IA')?'冬季の氷級不足・氷況の改善待ち':
    c.pressure>=.94&&own.id!=='breaker'?'氷圧上昇・後退か迂回':
    ship.rio===null?'氷級・氷種の組み合わせが不明':
    (ship.rio< -10||own.pc==='IA'&&ship.rio<0)&&(escorted||high)?'氷級不足・RIO 特別検討域':
    '';
  if(c.unknown||ship.rio===null)return {status:'情報不足',reason:reason||'氷況の入力が必要',blocked:true,escort};
  if(reason)return {status:'航行不可',blocked:true,reason,escort};
  if(escort)return {status:'砕氷船護衛必須',blocked:!escorted,escort,reason:escorted?
    (ship.edge?'幅の狭い氷路・両舷の抵抗増':'先導船に続き減速'):'単独不可・砕氷船の合流待ち'};
  const condition=ship.rio<0?'RIO 低下・減速':o.visibility<1000?'視界不良・減速':c.pressure>.55?'氷圧上昇':
    c.old>=.5?'多年氷が混在':c.conc>=5?'流氷の密接度上昇':c.limit<Infinity?'水深未確認':'';
  return {status:condition?'条件付き可':'単独航行可',blocked:false,reason:condition||'模擬基準内',escort};
}
function invalid(){
  return {status:'情報不足',reason:'位置・時刻・船種を確認',ships:[],speed:0,blocked:true,
    radio:'待機',source:'一次情報未取得',conc:0,driftKt:0,driftDir:0,pressure:0,snow:0,
    kind:'不明',thickness:0,rio:null,escort:false,spacing:0,permit:'未確認'};
}
export function iceReport(o){
  const ship=iceShips[o.ship?.id??o.ship??'container'];
  const own=o.role==='lead'?iceShips.breaker:ship;
  if(!own||!Object.hasOwn(iceShips,own.id)||!valid(o.epoch,0,8640000000000000)||!valid(o.lat,50,90)||
     !valid(o.lon,-540,540))return invalid();
  const c=conditions(o),formation=o.formation??'normal';
  const {ships,index}=convoy(o,c,own,formation);
  const self=ships[index],escorted=formation!=='solo'&&index>0;
  const r=restrictions(o,c,own,self,escorted);
  const permit=o.permit===false?'許可期間外（模擬）':c.nw?'通報済み想定（模擬）':
    '管理水域の許可取得済み（模擬）';
  const drag=(c.conc/10)**1.4*(.45+c.thickness+.15*c.old+.001*c.floeSize+c.snow*(o.water ? .4 : 1));
  const resistance=drag*(escorted ? .54+self.edge : own.pc==='PC2' ? .36 : own.pc==='PC4' ? .58 : 1);
  const cap=self.rio<0?(['PC6','PC7'].includes(self.pc)?3:5):Infinity;
  const speed=r.blocked?0:Math.min(own.speed/(1+resistance),cap,
    formation==='tow'?3:formation==='solo'?own.speed:Math.min(...ships.map(s=>s.speed)),
    o.visibility<1000?4:Infinity,c.channel?9:Infinity,c.pressure>.72?4:Infinity);
  const v=speed*kt;
  const stopping=v*18+v*v/.12;
  const spacing=formation==='solo'?0:formation==='tow'?16:Math.ceil(Math.max(stopping,390-29*c.conc));
  let station=0;
  for(const [i,s] of ships.entries()){
    if(i)station-=spacing+(s.length+ships[i-1].length)/2;
    s.offset=station;
    s.speed=speed;
  }
  const origin=self.offset;
  for(const s of ships)s.offset-=origin;
  const radio=r.blocked?'停止・'+r.reason:formation==='solo'?'単独航行':
    (formation==='tow'?'近接曳航':'先導船')+'　'+speed.toFixed(1)+' kt 以下・船間 '+spacing+' m';
  return {...c,...r,rio:self.rio,independentRio:self.independentRio,escorted,permit,easy:o.easy,
    formation,ships,radio,spacing,speed,resistance,index,stopping};
}

// Offsets follow the bending track in the renderer. During an ice-pressure
// pause an escort frees the shoulder of the beset ship, then rejoins.
export function stepIce(state,report,dt,actualKt=0,headingDeg=0){
  if(!report||report.blocked||!report.ships.length){
    state.release=0;
    state.timer=0;
    return report;
  }
  const {pressure,formation,driftKt,driftDir}=report;
  const seconds=Math.max(0,dt);
  const heading=wrap(headingDeg);
  const cross=Math.abs(Math.sin((driftDir-heading)*rad))*driftKt*kt;
  const width=report.ships[0].beam;
  const closing=.009+cross*.15+pressure*.065;
  const target=actualKt>0?clamp(width-closing*report.spacing/(actualKt*kt),0,width):0;
  state.channel=state.channel??width;
  state.channel+=(target-state.channel)*(1-Math.exp(-seconds/(target?50:180)));
  const rear=report.index>0;
  const eligible=rear&&formation!=='tow'&&pressure>(report.easy ? .75 : .61);
  state.release=Math.max(0,(state.release||0)-seconds);
  if(!eligible||actualKt< -1)state.timer=0;
  if(eligible&&actualKt>=-1&&!state.timer&&!state.release&&state.channel<width*.52)state.timer=1;
  let speed=report.speed,radio=report.radio;
  const ships=report.ships.map(s=>({...s}));
  if(state.timer){
    state.timer+=seconds;
    const rescue=formation==='assist'?ships.find((s,i)=>s.id==='breaker'&&i>0):ships[0];
    const x=clamp(state.timer/480);
    const f=clamp(Math.min(x,1-x)*3);
    const slide=clamp((Math.min(x,1-x)-.12)*4);
    rescue.side=Math.sin(f*Math.PI/2)*((rescue.beam+ships[report.index].beam)*.5+30);
    rescue.offset=rescue.offset*(1-slide)+slide*(x-.5)*200;
    speed=0;
    radio='機関停止　'+(x<.33?'砕氷船が接近中':x<.67?'船側の氷を排除中':'水路を再開中');
    if(x>=1){
      state.timer=0;state.release=1500;state.channel=width;
    }
  }else if(formation!=='solo'){
    radio=actualKt<-.1?'後退・船間を確認':radio+'　針路 '+(Math.round(heading)%360)+'°';
  }
  return {...report,ships,speed,radio,channelWidth:state.channel,rescuing:Boolean(state.timer)};
}
