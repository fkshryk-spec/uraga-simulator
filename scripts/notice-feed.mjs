// Japan Coast Guard regional warnings. Match the six yearly tabs in local_nw.html.
// National listing with KANKU=0, then the same grouped form as "全てを表示".
// Never infer a polygon from a list of isolated shoals, or a duration from a date.
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

const site='https://www1.kaiho.mlit.go.jp/TUHO/keiho/';
const districts='零 一 二 三 四 五 六 七 八 九 十 十一'.trim().split(' ');
const clean=s=>s.normalize('NFKC').replace(/[−－]/g,'-').replace(/\s+/g,' ').trim();
const double=n=>String(n).padStart(2,'0');
export function readList(xml,year){
  if(!/^\s*<opt>[^]*<\/opt>\s*$/.test(xml))throw Error('Unexpected XML '+year);
  const items=[];
  for(const [,block] of xml.matchAll(/<Member>([^]*?)<\/Member>/g)){
    const tag=k=>block.match(new RegExp('<'+k+'>([^<>]+)</'+k+'>'))?.[1];
    const area=tag('kanku'), code=tag('tana'),title=tag('title');
    if(!/^(0[1-9]|1[01])$/.test(area)||!/^\d{6}$/.test(code)||code.slice(0,2)!==String(year).slice(-2)
       ||code.slice(2)!==tag('number')||!title||title.length>150)throw Error('Invalid list item '+year);
    const tana=area+code;
    items.push({area,tana,year,id:String(Number(code.slice(2))),title:clean(title),
      source:site+'cgi/local_disp_warnings.cgi?TANA='+tana+'&LANG=JP'});
  }
  if(xml.replace(/<Member>[^]*?<\/Member>|\s+/g,'')!=='<opt></opt>')throw Error('Unparsed XML '+year);
  return items;
}
function stamp(year,[month,day,hour,minute]){
  const date=year+'-'+double(month)+'-'+double(day)+'T'+hour+':'+minute+':00';
  const utc=Date.parse(date+'Z');
  if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,19)!==date)return null;
  return date+'+09:00';
}
const pair=/(?:北緯|ホ)(\d{2})(?:度|-)(\d{1,2}(?:\.\d+)?)(?:(?:分|-)(\d{1,2}(?:\.\d+)?)秒?|分)?[、,]?(?:東経|ト)(\d{3})(?:度|-)(\d{1,2}(?:\.\d+)?)(?:(?:分|-)(\d{1,2}(?:\.\d+)?)秒?|分)?(?![.\d-])/g;
function degrees(d,m,s){
  if(+m>=60||s!==undefined&&(m.includes('.')||+s>=60))return NaN;
  return +d + +m/60 + +(s||0)/3600;
}
const rejected=reason=>({reason});
export function extract(item,fragment,checkedAt){
  const {area,year,title,id,source,tana}=item;
  const header=clean(fragment.replace(/<[^>]+>/g,' '));
  const m=header.match(/([一二三四五六七八九十]+)管区地域航行警報\s*番号\s*(\d+)[、」 ]+\s*(\d{1,2})月\s*(\d{1,2})日\s*(\d{2})(\d{2})/);
  if(!m||m.index>42||m[1]!==districts[+area]||Number(m[2])!==+id)return rejected('header');
  const issued=stamp(year,m.slice(3));
  if(!issued||Date.parse(issued)>Date.parse(checkedAt))return rejected('issue');
  const text=header.slice(m.index+m[0].length).replace(/\s+/g,'').replace(/[一二三四五六七八九十]+管区(?:地域)?航行警報番号\d+(?:は、?)?(?:削除|取消)[^。]*。?/g,'');
  if(/削除|取消|解除|終了|復旧|復帰|点灯開始|撤去|解消|移動|漂着|漂流|射撃|射爆撃|爆発|訓練/.test(text+title))return rejected('change-or-outside-scope');
  const found=[...text.matchAll(pair)];
  if(!found.length||found.length!==text.match(/北緯|ホ(?=\d)/g)?.length||
     found.length!==text.match(/東経|ト(?=1\d{2}-)/g)?.length)return rejected('coordinates');
  const pts=found.map(([,a,b,c,d,e,f])=>[degrees(d,e,f),degrees(a,b,c)]);
  if(pts.some(([x,y])=>!(x>=120&&x<=160&&y>=18&&y<=50)))return rejected('range');
  let start=issued,end=null,kind,en,geometry=[pts];
  const job=text.match(/期間は、?(\d{1,2})月(\d{1,2})日(\d{2})(\d{2})から(当分の間|(\d{1,2})月(\d{1,2})日(\d{2})(\d{2})まで)、?区域は、?([^]+?)により囲まれる区域です/);
  if(job&&/作業/.test(title)){
    start=stamp(year,job.slice(1,5));
    if(job[5]!=='当分の間')end=stamp(year,job.slice(6,10));
    if(!start||Date.parse(start)<Date.parse(issued)||job[5]!=='当分の間'&&(!end||Date.parse(end)<=Date.parse(start)))return rejected('period');
    if(pts.length<3||job[10].replace(pair,'').replace(/[、,]/g,'')||job[10].match(pair)?.length!==pts.length)return rejected('area');
    kind='works';en='Work area';
  }else{
    if(/期間|から|まで|当分|区域|範囲|半径|結ぶ|[0-9]日|[0-9]月|[0-9]時|毎日|夜間|昼間|日出|日没|一時的|予定|実施|開始|除く/.test(text))return rejected('period-or-area');
    if(/浅所/.test(title)&&/浅所/.test(text)){
      if(pts.length>1&&(text.match(/水深約/g)?.length!==pts.length||text.match(/\(\d+\)/g)?.length!==pts.length))return rejected('multiple');
      kind='shoal';en='Shoal';geometry=pts.map(p=>[p]);
    }else if(pts.length!==1)return rejected('multiple');
    else if(/沈船|錨鎖/.test(title)&&/沈船|錨鎖/.test(text)){
      kind='obstacle';en=title.includes('沈船')?'Wreck':'Anchor chain';
    }else if(title.includes('消灯')&&text.includes('消灯')||title.includes('仮灯')&&text.includes('消灯')){
      kind='unlit';en='Light out'+(text.includes('仮灯')?' · temporary light':'');
    }else if(/灯質不規則|倒壊|仮灯設置|浮標流失|浮標不存在|バーチャルAIS/.test(title)&&/不規則|倒壊|流失|不存在|バーチャルAIS/.test(text)){
      kind='aid';en='Navigation aid change';
    }else return rejected('unclassified');
  }
  if(Date.parse(start)>Date.parse(checkedAt)||end&&Date.parse(end)<=Date.parse(checkedAt))return rejected('not-current');
  const entries=geometry.map((points,i)=>{
    const suffix=geometry.length>1?'-'+(i+1):'';
    return {area,tana,id:id+suffix,sourceType:'warning',source,issued,issueDate:issued.slice(0,10),
      title,en:en+' · JCG '+area,kind,points,radiusM:0,windows:[[start,end]]};
  });
  return {entries};
}

export async function collect(request,checkedAt=new Date().toISOString()){
  const current=new Date(Date.parse(checkedAt)+9*3600000).getUTCFullYear();
  const items=[],notices=[],skipped=[],years=[],activeTana=[];
  const regions=districts.slice(1).map((_,i)=>{
    const area=double(i+1);
    return {area,listed:0,accepted:0,source:site+'kanku/'+area+'kanku.html'};
  });
  for(let y=current;y>=current-5;y--){
    const list=readList(await request('local_warnings.cgi',{YEAR:y,KANKU:0,LANG:'JP'}),y);
    years.push({year:y,count:list.length});items.push(...list);
  }
  if(!items.length||new Set(items.map(i=>i.tana)).size!==items.length)throw Error('Empty or repeated warning list');
  for(let i=0;i<items.length;i+=30){
    const batch=items.slice(i,i+30);
    const html=await request('local_disp_warnings.cgi',{TANA:batch.map(n=>n.tana).join(':')+':',LANG:'JP'});
    const fragments=html.split(/<strong>/i).slice(1);
    if(fragments.length!==batch.length)throw Error('Incomplete warnings');
    for(const [j,item] of batch.entries()){
      const region=regions[+item.area-1];
      region.listed++;activeTana.push(item.tana);
      const result=extract(item,fragments[j],checkedAt);
      if(result.entries){
        region.accepted++;notices.push(...result.entries);
      }else skipped.push({tana:item.tana,source:item.source,reason:result.reason});
    }
  }
  if(items.length>=10&&!notices.length)throw Error('No supported warnings, check source format');
  return {data:{version:1,checkedAt,activeTana,regions,notices},audit:{checkedAt,years,skipped}};
}
async function run(){
  const [, , output, audit]=process.argv;
  if(!output)throw Error('node scripts/notice-feed.mjs <output.json> [audit-directory]');
  let calls=0;
  const {data,audit:record}=await collect(async(path,params)=>{
    if(calls++)await delay(1200);
    const response=await fetch(site+'cgi/'+path,{method:'POST',body:new URLSearchParams(params),signal:AbortSignal.timeout(22000)});
    if(!response.ok)throw Error('JCG HTTP '+response.status);
    const text=await response.text();
    if(text.includes('\uFFFD'))throw Error('JCG encoding changed');
    return text;
  });
  const summary={checkedAt:data.checkedAt,calls,listed:data.activeTana.length,
    accepted:data.regions.reduce((sum,r)=>sum+r.accepted,0),features:data.notices.length,skipped:record.skipped.length};
  if(audit){
    await mkdir(audit,{recursive:true});
    await writeFile(join(audit,'check.json'),JSON.stringify({...summary,...record},null,2)+'\n');
  }
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify(data)+'\n');
  console.log(JSON.stringify(summary));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await run();
