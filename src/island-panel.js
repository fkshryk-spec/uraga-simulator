import {loadIslands,islandSources} from './islands-jp.js';

const setting='uraga.island.level.v1';
const db=()=>globalThis.uragaIslandIndex??={level:2,bins:new Map(),named:[],rows:null};
export function islandLevel(){
  const d=db();
  if(!d.set){
    d.set=true;
    try{const s=localStorage.getItem(setting);if(/^[0123]$/.test(s))d.level=Number(s);}catch{}
  }
  return d.level;
}
function level(n){
  db().level=n;
  try{localStorage.setItem(setting,String(n));}catch{}
  window.dispatchEvent(new Event('uraga-islands'));
}
export function islandTitle(r,en){
  return (en?r.en||r.name:r.name)||'';
}
const rank=r=>(r.inhabited?400:0)+(r.port?200:0)+(r.light?100:0)+Math.sqrt(r.area||0);
function init(){
  const d=db();
  if(d.retryAt>Date.now())return Promise.resolve([]);
  return d.job??=loadIslands().then(rows=>{
    d.rows=rows;
    for(const r of rows){
      const k=Math.floor(r.lon)*100+Math.floor(r.lat);
      if(!d.bins.has(k))d.bins.set(k,[]);
      d.bins.get(k).push(r);
      if(r.name)d.named.push(r);
    }
    d.named.sort((a,b)=>rank(b)-rank(a));
    window.dispatchEvent(new Event('uraga-islands'));
    return rows;
  }).catch(()=>{d.job=null;d.retryAt=Date.now()+30000;return [];});
}
export function nearbyIslands(lon,lat,radiusKm){
  const d=db();
  if(!islandLevel()||!Number.isFinite(lon+lat+radiusKm)||lon<118||lon>159||lat<16||lat>50)return [];
  if(!d.rows){if(typeof window!=='undefined')init();return [];}
  const rx=Math.min(21,radiusKm/75),ry=Math.min(21,radiusKm/110),out=[];
  for(let x=Math.floor(lon-rx);x<=lon+rx;x++)for(let y=Math.floor(lat-ry);y<=lat+ry;y++){
    const list=d.bins.get(x*100+y);
    if(list)for(const r of list)if(Math.abs(r.lon-lon)<=rx&&Math.abs(r.lat-lat)<=ry)out.push(r);
  }
  return out;
}
function fitOutline(c,r){
  const ctx=c.getContext('2d'),path=r.ring;
  if(!path?.length)return;
  const k=Math.cos(r.lat*Math.PI/180);
  let w=180,e=-180,n=-90,s=90;
  for(const [x,y] of path){w=Math.min(x,w);e=Math.max(x,e);s=Math.min(s,y);n=Math.max(n,y);}
  const z=Math.min(465/Math.max(1e-6,(e-w)*k),175/Math.max(1e-6,n-s));
  ctx.clearRect(0,0,c.width,c.height);ctx.beginPath();
  for(const [x,y] of path)ctx.lineTo(270+(x-(w+e)/2)*z*k,105+((s+n)/2-y)*z);
  ctx.closePath();ctx.fillStyle='#509a84';ctx.strokeStyle='#91efd2';ctx.lineWidth=2;ctx.fill();ctx.stroke();
}
export function openIsland(row,en=false,locate){
  const dialog=document.createElement('dialog');
  dialog.className='islandPanel';
  const t=(ja,eng)=>en?eng:ja;
  const make=(tag,text,parent=dialog)=>{const el=document.createElement(tag);el.textContent=text??'';parent.append(el);return el;};
  const header=make('header');
  make('strong',t('日本の島','Islands of Japan'),header);
  const close=make('button',t('閉じる','Close'),header);close.type='button';close.onclick=()=>dialog.close();
  const pick=make('label',t('島名の表示量　','Island labels '));
  const select=make('select','',pick);
  [t('オフ','Off'),t('少なめ','Few'),t('標準','Normal'),t('多め','More')].forEach((s,i)=>select.add(new Option(s,i)));
  select.value=islandLevel();
  select.onchange=()=>level(+select.value);
  const search=make('input');search.type='search';search.placeholder=t('島名・よみ・都道府県で検索','Search islands or prefectures');search.setAttribute('aria-label',search.placeholder);
  const results=make('div');results.className='islRows';
  const detail=make('section');
  const unknown=t('未確認','Unverified');
  function show(r){
    detail.replaceChildren();
    make('h3',islandTitle(r,en)||t('名称未確認','Name unverified'),detail);
    const c=make('canvas','',detail);c.width=540;c.height=210;fitOutline(c,r);
    const yn=x=>x==null?unknown:x?t('あり','Yes'):t('なし','No');
    make('p',[r.reading||unknown,r.pref||unknown,r.lat.toFixed(4)+'°N '+r.lon.toFixed(4)+'°E'].join('　'),detail);
    make('p',[r.inhabited==null?t('居住状況未確認','Population unverified'):r.inhabited?t('有人','Inhabited'):t('無人','Uninhabited'),t('港 ','Port ')+yn(r.port),t('灯台 ','Light ')+yn(r.light)].join('　'),detail);
    make('small',r.source||unknown,detail);
    if(locate){
      const go=make('button',t('地図で見る','Show on map'),detail);go.type='button';
      go.onclick=()=>{dialog.close();locate(r);};
    }
  }
  function refresh(){
    const q=search.value.trim().normalize('NFKC').toLowerCase();
    results.replaceChildren();
    if(!db().rows){results.textContent=t('島を読み込み中…','Loading…');return;}
    const rows=db().named.filter(r=>!q||[r.name,r.reading,r.pref,r.en].some(s=>s?.normalize('NFKC').toLowerCase().includes(q)));
    for(const r of rows.slice(0,55)){
      const pick=make('button',islandTitle(r,en)+'　'+(r.pref??''),results);pick.type='button';pick.onclick=()=>show(r);
    }
    if(!rows.length)results.textContent=t('該当する島がありません','No matches');
    if(rows.length===1||q&&rows.length)show(rows[0]);
    if(q&&!rows.length)detail.replaceChildren();
  }
  const memo=make('small',t('行政区域から抽出した概形。人工島等を含み、航海には使えません。','Generalized administrative outlines include artificial islands. Not for navigation.'));
  for(const s of islandSources){
    const a=make('a',s.label+' · '+s.license,memo);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';
  }
  if(row)show(row);
  search.oninput=refresh;refresh();
  init().then(rows=>{
    if(!rows.length)results.textContent=t('島データを取得できません','Island data unavailable');
    else refresh();
  });
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  document.body.append(dialog);dialog.showModal();
  if(row)close.focus();
}

export function islandMap(ctx,{lon,lat,w,h,scale,xy,en,avoid=[],outlines=false}){
  const d=db(),l=islandLevel();
  if(!l||lon<105||lon>170||lat<8||lat>60||scale<4)return [];
  if(!d.rows){init();return [];}
  const limit=Math.min(20,Math.ceil(w/100))*l,labels=[];
  const rows=scale<85?d.named:nearbyIslands(lon,lat,Math.min(1250,64*Math.hypot(w,h)/scale));
  const sorted=scale<85?rows:rows.sort((a,b)=>rank(b)-rank(a));
  ctx.save();
  ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const r of sorted){
    const value=islandTitle(r,en);
    const p=xy(r.lon,r.lat);if(!p)continue;
    const [x,y]=p;
    if(!Number.isFinite(x+y)||x<0||y<0||x>w||y>h)continue;
    if(outlines&&scale>85&&r.area<10000&&Math.sqrt(r.area)*scale>45&&r.ring?.length){
      ctx.beginPath();
      for(const q of r.ring){const pt=xy(...q);if(pt)ctx.lineTo(...pt);}
      ctx.closePath();ctx.fillStyle='#66968099';ctx.fill();ctx.strokeStyle='#94d9b9aa';ctx.lineWidth=.8;ctx.stroke();
    }
    if(!value||labels.length>=limit||(Math.sqrt(r.area||0)*scale*l<350&&!((r.port||r.light||r.inhabited)&&scale*l>80)))continue;
    const a=ctx.measureText(value).width/2+6,Y=y-17;
    if(x<a||x>w-a||Y<14||Y>h-10)continue;
    const rect=[x-a,Y-10,x+a,Y+10];
    if(avoid.some(b=>b[0]<rect[2]&&b[2]>rect[0]&&b[1]<rect[3]&&b[3]>rect[1]))continue;
    avoid.push(rect);labels.push({r,rect});
    ctx.lineWidth=3;ctx.strokeStyle='#072633';ctx.strokeText(value,x,Y);ctx.fillStyle='#deffdd';ctx.fillText(value,x,Y);
    if(!outlines&&labels.length===limit)break;
  }
  ctx.restore();
  return labels;
}
export const islandHit=(labels,x,y)=>labels?.find(({rect:[x1,y1,x2,y2]})=>x>=x1&&x<=x2&&y>=y1&&y<=y2)?.r;
