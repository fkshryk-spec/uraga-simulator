// Static Pages reads one shared, non-personal snapshot. No ship position in the request.
const maxAge=8*3600e3;
const path='https://raw.githubusercontent.com/uraga-sim-dev/uraga-simulator/marine-warning-feed/latest.json';
const source='https://www1.kaiho.mlit.go.jp/TUHO/keiho/cgi/local_disp_warnings.cgi?TANA=';
const code=/^(?:0[1-9]|1[01])\d{6}$/;
export function warningSnapshot(payload,now){
  const {checkedAt,regions,notices,activeTana,version}=payload??{};
  const stamp=Date.parse(checkedAt),until=stamp+maxAge;
  if(version!==1||!Number.isFinite(stamp)||stamp>now+60000||until<=now||
     !Array.isArray(regions)||regions.length!==11||!Array.isArray(notices)||notices.length>2000||
     !Array.isArray(activeTana)||activeTana.some(t=>typeof t!=='string'||!code.test(t)))return;
  const active=new Set(activeTana);
  for(let i=1;i<=11;i++){
    const r=regions.find(d=>d?.area===String(i).padStart(2,'0'));
    if(!r||!Number.isInteger(r.listed)||!Number.isInteger(r.accepted)||r.listed<r.accepted||r.accepted<0)return;
  }
  if(active.size!==activeTana.length||regions.some(r=>
    activeTana.filter(t=>t.slice(0,2)===r.area).length!==r.listed))return;
  const entries=[];
  for(const n of notices){
    if(!n||!['works','fireworks','shoal','unlit','restricted','aid','obstacle'].includes(n.kind)||!active.has(n.tana)||n.area!==n.tana.slice(0,2)||n.sourceType!=='warning'||
       !/^\d{1,4}(-\d+)?$/.test(n.id)||+String(n.id).split('-')[0]!==+n.tana.slice(-4)||typeof n.title!=='string'||!n.title||
       !/^\d{4}-\d\d-\d\d$/.test(n.issueDate)||!Array.isArray(n.points)||!n.points.length||
       n.points.length>256||n.points.length===2&&n.openLine!==true||n.openLine===true&&n.points.length<2||
       n.radiusM>0&&n.points.length!==1||n.points.some(p=>!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||
          !Number.isFinite(p[1])||p[0]<115||p[0]>165||p[1]<16||p[1]>52)||
       !(n.radiusM>=0&&n.radiusM<=200000)||!Number.isFinite(n.radiusM)||!Array.isArray(n.windows)||
       !n.windows.length||n.windows.some(w=>!Array.isArray(w)||w.length!==2||!Number.isFinite(Date.parse(w[0]))||
          !(w[1]===null||Date.parse(w[0])<Date.parse(w[1]))))continue;
    entries.push({id:String(n.id),tana:n.tana,sourceType:'warning',district:Number(n.area),kind:n.kind,
      issueDate:n.issueDate,source:source+n.tana+'&LANG=JP',title:n.title.slice(0,140),en:typeof n.en==='string'?n.en.slice(0,200):'',
      note:typeof n.note==='string'?n.note.slice(0,200):'',noteEn:typeof n.noteEn==='string'?n.noteEn.slice(0,240):'',
      radiusM:n.radiusM,openLine:n.openLine===true,daylightOnly:n.daylightOnly===true,
      windows:n.windows,points:n.points,observed:stamp,until});
  }
  if(entries.length!==notices.length||regions.some(r=>
    new Set(entries.filter(n=>n.district===Number(r.area)).map(n=>n.tana)).size!==r.accepted))return;
  return {entries,active,stamp,until};
}

let nextTry=0,busy=false,feed,status='loading';
export function warningStatus(){return status;}
async function get(url){
  const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),10500);
  try{
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:timeout.signal});
    if(!response.ok)return;
    return warningSnapshot(await response.json(),Date.now());
  }catch{return;}
  finally{clearTimeout(timer);}
}
async function refresh(){
  busy=true;
  try{
    const remote=await get(path);
    const fresh=remote??await get('marine-warnings.json');
    if(feed&&feed.until<=Date.now())feed=undefined;
    if(fresh&&fresh.until>Date.now()&&(!feed||fresh.stamp>=feed.stamp)){
      feed=fresh;status=remote?'remote':'packaged';
    }else status=feed?'cached':'unavailable';
  }finally{busy=false;nextTry=Date.now()+(status==='remote'?30:10)*60000;}
}
export function getWarnings(){
  const now=Date.now();
  if(feed&&now>=feed.until){feed=undefined;status='expired';nextTry=0;}
  if(!busy&&now>=nextTry)void refresh();
  return feed;
}
