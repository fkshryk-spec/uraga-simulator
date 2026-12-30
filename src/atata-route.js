// [longitude, latitude]. Recreational track through the local coastline,
// not the operator's navigation plan. See ATATA-ROUTE.md.
const outbound=[[132.22406,34.23548],[132.22411,34.2346],[132.22408,34.2337],[132.22555,34.23336],[132.2305,34.2302],[132.24,34.2285],[132.254,34.2235],[132.272,34.2155],[132.2935,34.2059],[132.3064,34.2012],[132.3116,34.2008],[132.31345,34.1996],[132.3140037,34.1978359],[132.3151517,34.1967976],[132.31495,34.19614]];
const inbound=outbound.toReversed();
export const atataPier=[[132.3146796,34.1954044],[132.3150229,34.1953512],[132.3150014,34.195227],[132.3148727,34.1952447],[132.3148083,34.1949697],[132.3147332,34.1949786],[132.3147975,34.1952537],[132.3146474,34.1952802],[132.3146796,34.1954044]];
const park=[132.22545,34.23672],landing=[132.224387,34.23622];
const tour=(part,ja,en,a,b,h,m,see)=>({part,ja,en,port:'ogata',points:[a,b],ship:'pleasure',mode:'hiroshima',stop:true,h,m,see});
const ferry=(part,ja,en,port,points)=>({part,ja,en,mode:'hiroshima',ship:'ferry73',port,points});
const regular=[ferry(280,'小方港 → 阿多田島','Ogata to Atata Island','atata',outbound),ferry(281,'阿多田港 → 小方港','Atata to Ogata','ogata',inbound)];
export const atataStarts=[...regular,...regular.map(r=>({...r,part:r.part+10,near:true,points:r.points.slice(-5),ja:r.ja+' · 入港手前',en:r.en+' · Approach'})),
 tour(282,'晴海臨海公園 · 大晦日の待機車列','Harumi Park · New Year’s Eve queue',[132.223903,34.235878],park,13,4,'park'),
 tour(283,'小方港 · 帰港とハマチ受取','Ogata · Ferry arrival and yellowtail collection',[132.223903,34.235878],landing,13,5,'unload'),
 tour(284,'小方港 · 年末の積み込み','Ogata · Year-end pickup',[132.223903,34.235878],[132.22464,34.23655],13,7,'pickup'),
 tour(285,'小方港 · 夜の桟橋','Ogata · Evening pier',[132.223903,34.235878],[132.22440,34.236062],18,36,'night'),
 {...tour(286,'阿多田島 · 海上釣り堀と養殖筏','Atata · Fishing platforms and aquaculture',[132.3140037,34.1978359],[132.3151195,34.1972413],11,0,'rafts'),port:'atata'}
].map(s=>({...s,atata:true}));
export function otakeClock(epoch,seconds){
 const date=new Date(epoch+seconds*1000+9*3600000);
 const month=date.getUTCMonth()+1,day=date.getUTCDate(),t=date.getUTCHours()*3600+date.getUTCMinutes()*60+date.getUTCSeconds();
 const busy=month===12&&day===31;
 return {busy,shipping:month===11&&day>=24||month===12||month<=2,t,
  phase:!busy||t<43200||t>=50400?0:t<47100?1:t<47135?2:t<47590?3:4};
}
export function atataMessage(r,epoch,time,tr){
 const {phase,shipping}=otakeClock(epoch,time);
 if(r.port==='atata')return shipping?tr('養殖筏 · ハマチ出荷期の再現','Fish farms · simulated winter shipping'):tr('養殖筏 · 配置推定','Fish farms · estimated positions');
 const labels=[['小方港 · 航跡・運航は推定','Ogata · estimated track and service'],['年末再現 · 公園で待機／路上待機なし','Year-end scene · park queue only'],['年末再現 · 13:05 帰港・下船','Year-end scene · 13:05 arrival'],['年末再現 · 公園から順次入場・受取','Year-end scene · phased pickup'],['年末再現 · 入場終了','Year-end scene · end of queue']];
 return tr(...labels[phase]);
}
