import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {version} from './build-releases.mjs';

const read=file=>readFileSync(file,'utf8');
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tag=(label,style='')=>'<span class="tag '+style+'">'+esc(label)+'</span>';
const date=at=>esc(at.replace('T',' '));
const kindLabels=['大きな変更','小さな修正','未確認'];
function item(note){
  // Older entries have no explicit class. Keep every original sentence visible.
  const prefix=note.match(/^【(大きな変更|小さな修正|未確認)】/);
  const kind=prefix?kindLabels.indexOf(prefix[1]):
    /^(?:未確認|未実施)|(?:は未確認|は未実施)です。$/.test(note)?2:
    /修正|直し|調整|改善|軽減|抑え|表示されない|ずれ|見直し|防ぎ|訂正/.test(note)?1:0;
  return '<li>'+tag(kindLabels[kind],['','minor','unknown'][kind])+
    '<span>'+esc(note.slice(prefix?.[0].length??0))+'</span></li>';
}
function article(record){
  const label=record.legacy?'版番号導入前':version(record.at);
  return '<article><h3><time datetime="'+esc(record.at)+'+09:00">'+date(record.at)+'</time>'+esc(label)+
    '</h3><ul>'+record.notes.map(item).join('')+'</ul></article>';
}
function sourceList(sources){
  const groups=new Map();
  for(const row of sources){
    if(!row.title||!row.use||!row.group||!/^\d{4}-\d\d-\d\d$/.test(row.date)||
      !['資料記載','推定','未確認'].includes(row.status)||new URL(row.url).protocol!=='https:')throw Error('Invalid reference');
    if(!groups.has(row.group))groups.set(row.group,[]);
    groups.get(row.group).push('<div class="source"><a href="'+esc(row.url)+'" target="_blank" rel="noopener noreferrer">'+
      esc(row.title)+' ↗</a><p>'+esc(row.use)+'</p>'+tag(row.status,row.status==='資料記載'?'':'unknown')+
      '<small>確認日 '+date(row.date)+'</small></div>');
  }
  return [...groups].map(([name,links])=>'<details><summary>'+esc(name)+'　'+links.length+'件</summary>'+links.join('')+'</details>').join('\n');
}
export function validateCatalog({areas,ships}){
  if(!areas.length||!ships.length)throw Error('Empty catalogue');
  const keys=new Map(ships.map(s=>[s.id,s]));
  if(keys.size!==ships.length||new Set(areas.map(a=>a.id)).size!==areas.length)throw Error('Duplicate selectable entry');
  const offered=new Set();
  for(const a of areas){
    if(!a.name||!a.ships.length||!['domestic','foreign','both'].includes(a.scope))throw Error('Invalid departure');
    for(const id of a.ships){
      if(!keys.has(id)||a.scope!=='domestic'&&keys.get(id).group!=='civil')throw Error('Invalid matching vessel');
      offered.add(id);
    }
  }
  if(ships.some(s=>!offered.has(s.id)||!s.name||!(s.length>0)||!(s.beam>0)||!s.use))throw Error('Invalid vessel');
}
export function renderPortal(records,catalog,sources,images){
  const at=records[0].at,stamp=version(at),stampDate=date(at);
  let summary='一覧の作成に失敗しました。出航地図で現在の選択肢を確認してください。';
  if(catalog){
    validateCatalog(catalog);
    summary='海域・航路など '+catalog.areas.length+' 項目　/　船 '+catalog.ships.length+' 選択肢　/　'+stamp+'・'+stampDate+' JST の出航地図から生成';
  }
  const data=JSON.stringify(catalog).replaceAll('<','\\u003c');
  const values={AT:at,VERSION:stamp,DATE:stampDate,COUNT:records.length,REFCOUNT:sources.length,
    NEWS:records.slice(0,4).map(article).join('\n'),ARCHIVE:records.slice(4).map(article).join('\n'),
    SUMMARY:summary,DATA:data,SOURCES:sourceList(sources)||'<p>資料の一覧は現在準備中です。</p>',
    HERO:images[0],BRIDGE:images[1]};
  const html=read('src/portal.html').replace('/* STYLES */',()=>read('src/portal.css'))
    .replace('/* BEHAVIOR */',()=>read('src/portal.js')).replace(/@@([A-Z]+)@@/g,(_,name)=>values[name]);
  if(/@@[A-Z]+@@|\u8a13\u7df4/.test(html))throw Error('Portal copy check');
  return html;
}
export async function buildPortal(records){
  let catalog=null,sources=[];
  try{
    const data=(await import('./portal-catalog.mjs')).portalCatalog();
    validateCatalog(data);catalog=data;
  }catch(e){console.warn('Catalogue unavailable:',e.message)}
  try{
    const data=JSON.parse(read('portal-sources.json'));
    sourceList(data);sources=data;
  }catch(e){console.warn('References unavailable:',e.message)}
  const photos=['uraga','bridge'].map((name,i)=>{
    const path='portal/'+name+'.webp';
    if(!existsSync('assets/'+path))return '';
    mkdirSync('docs/portal',{recursive:true});
    writeFileSync('docs/'+path,readFileSync('assets/'+path));
    return '<img src="'+path+'" width="1680" height="'+(i?1050:756)+'" alt="'+
      (i?'外部視点の船体と画面下部の操船パネル':'浦賀水道を北航するコンテナ船のゲーム画面')+'" '+(i?'loading="lazy"':'fetchpriority="high"')+'>';
  });
  writeFileSync('docs/portal.html',renderPortal(records,catalog,sources,photos));
  return {updates:records.length,areas:catalog?.areas.length,ships:catalog?.ships.length,sources:sources.length};
}
