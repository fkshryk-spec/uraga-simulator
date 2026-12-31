import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {renderLibrary} from './build-library.mjs';
import {version} from './build-releases.mjs';
import {lists,historyText,sourceText,table,unavailable} from './src/portal.js';

const base='https://uraga-sim-dev.github.io/uraga-simulator/';
const read=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n').trim();
const stamp=at=>version(at)+'　最終更新 '+at.replace('T',' ')+' JST';
const cover='浦賀水道シミュレーター';
const header=(at,title)=>'# '+cover+'　'+title+'\n\n対応版 '+stamp(at)+'　実航海には使えません。\n\n';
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

export function renderPortal(records,catalog,sources){
  const {at}=records[0];
  if(catalog)validateCatalog(catalog);
  const sections=lists(catalog);
  const parts=[
    ['play','遊び方・画面操作・船と海域の選び方',read('src/portal-play.md')],
    ['japan','国内の海域・航路・出航地点',sections.jp],
    ['world','海外の海域・航路・出航地点',sections.world],
    ['ships','選択可能な船と利用制限',sections.ships],
    ['groups','海域と船の組み合わせ',sections.groups],
    ['updates','更新履歴',historyText(records)],
    ['sources','根拠資料と確認状況',sourceText(sources)]
  ];
  const files={};
  const warn=[!catalog&&unavailable,!sources.length&&'出典一覧は未確認です。'].filter(Boolean).join(' ');
  const index=parts.map(([filename,title,body])=>{
    const path='ai/'+filename+'.txt';
    files[path]=header(at,title)+'目次 '+base+'llms.txt\n\n'+body+'\n';
    return [title,base+path];
  });
  files['ai/library.txt']=renderLibrary(version(at));
  index.push(['分野別の詳細資料（旧資料を区別）',base+'ai/library.txt']);
  const intro=read('src/portal-play.md').split('\n## ')[0].replace('下の「海域と船の選び方」','play.txtの「海域と船の選び方」');
  const count=catalog?catalog.areas.length+' 項目、'+catalog.ships.length+' 選択肢。':'';
  files['llms.txt']=header(at,'AI向け説明書')+
    '> 浦賀水道・東京湾を民間船で航行する個人制作のα版。本編は浦賀水道。ほかの海域と歴史船はおまけ。初期設定は浦賀水道・北航、コンテナ船200m級。自作コードはMIT、外部データと素材は各出典の利用条件に従います。\n\n'+
    '遊ぶ '+base+'\n公開版の照合 '+base+'portal-version.json\n開発元 https://github.com/uraga-sim-dev/uraga-simulator\n\n'+
    (warn?warn+'\n\n':'')+'## 資料の目次\n\n'+table(['見出し','静的テキストのURL'],index)+'\n\n'+
    '更新履歴 '+records.length+' 件。最新の変更は次のとおり。更新が追いついていない場合があります。\n\n'+
    records[0].notes.map(note=>'- '+note).join('\n')+'\n\n'+intro+'\n\n'+
    '## 海域と船の照合方法\n\n'+count+'出航地図の初期の選択条件から生成。港の別バース・逆方向・同名の別仕様を含む。実在港や異なる3Dモデルの総数ではない。開始方法の変更でさらに制限される場合がある。\n\n'+
    '1. 国内または海外の表から海域名と出航地点を探し、選船群 G を読む。\n2. 組み合わせ表の同じ G の行から船ID S を拾う。\n3. 船一覧で S の名前と寸法・制限を確認する。船から探すときは逆順。\n\n'+
    read('src/portal-rules.md')+'\n';
  const values={AT:at,VERSION:version(at),DATE:at.replace('T',' '),BASE:base,ALERT:warn?'<p role="alert">'+warn+'</p>':''};
  files['portal.html']=read('src/portal.html').replace('/* STYLES */',()=>read('src/portal.css'))
    .replace(/@@([A-Z]+)@@/g,(_,name)=>values[name])+'\n';
  for(const [name,text] of Object.entries(files))
    if(/@@[A-Z]+@@|\u8a13\u7df4|<script\b|[A-Z]:[\\/]+Users|file:\/\/|github_pat_/i.test(text))throw Error('Portal copy check '+name);
  return files;
}

export async function buildPortal(records){
  let catalog=null,sources=[];
  try{
    const data=(await import('./portal-catalog.mjs')).portalCatalog();
    validateCatalog(data);catalog=data;
  }catch(e){console.warn('Catalogue unavailable:',e.message)}
  try{
    const data=JSON.parse(read('portal-sources.json'));
    sourceText(data);sources=data;
  }catch(e){console.warn('References unavailable:',e.message)}
  const files=renderPortal(records,catalog,sources);
  mkdirSync('docs/portal',{recursive:true});
  mkdirSync('docs/ai',{recursive:true});
  for(const path of ['portal/uraga.webp','portal/bridge.webp'])
    writeFileSync('docs/'+path,readFileSync('assets/'+path));
  for(const [path,content] of Object.entries(files))writeFileSync('docs/'+path,content);
  return {updates:records.length,areas:catalog?.areas.length,ships:catalog?.ships.length,sources:sources.length};
}
