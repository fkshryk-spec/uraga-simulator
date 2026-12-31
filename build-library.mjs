import {existsSync,readdirSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('.',import.meta.url));
const directories=['assets','data','docs','src','scripts','test','.github'];
const ignore=new Set(['node_modules','.git','vendor']);
const keyDocs={
  'docs/reading.md':['航法・水深・標識・橋','実装済み','日英カードの要旨と参照資料。法令の適用判定を含まない'],
  'README.md':['案内・更新手順','実装済み','公開ページと主要資料への入口'],
  'CONTRIBUTING.md':['案内・更新手順','調査中','提案や変更時の参照資料。製品機能の保証なし'],
  'README.en.md':['導入・画面・操作','古い資料','旧英語版。現在の操作は遊び方を優先'],
  'src/portal-play.md':['導入・画面・操作','実装済み','現行操作の説明書。自動操舵の試作条件も含む'],
  'src/portal-rules.md':['案内・更新手順','実装済み','回答指示・試作と制限の区分']
};
const priority=['導入・画面・操作','民間船・性能・船体','操船・離着岸・共有','交通・通信・気象・通報','航法・水深・標識・橋','浦賀水道・横須賀・東京湾','北海道・伊勢湾・名古屋','瀬戸内海・西日本・離島','海外の民間航路・港','遠洋・極域','地形・建物・設備・資料','国内限定の外観資料','案内・更新手順'];
function paths(dir=root){
  const found=[];
  for(const file of readdirSync(dir,{withFileTypes:true})){
    const p=join(dir,file.name);
    if(file.isFile()&&/\.md$/i.test(file.name))found.push(relative(root,p).split(sep).join('/'));
    if(file.isDirectory()&&!ignore.has(file.name)&&(dir!==root||directories.includes(file.name)))found.push(...paths(p));
  }
  return found;
}
const read=p=>readFileSync(join(root,p),'utf8').replaceAll('\r\n','\n');
const strip=s=>s.replace(/^> \*\*対象\*\*　.*\n>\n> \*\*状態\*\*.*\n>\n> \*\*対応バージョン\*\*.*\n>\n> \*\*推定・未確認の範囲\*\*.*\n/m,'')
  .replace(/^> Scope　.*\n>\n> Status　.*\n>\n> Applicable version　.*\n>\n> Estimates and unknowns　.*\n/m,'');
const yes=x=>x?'有':'—';
const cell=s=>String(s).replaceAll('|','／').replace(/[\r\n\t]+/g,' ').trim();
export function libraryRows(){
  return paths().sort().map(p=>{
    const src=read(p),body=strip(src);
    const title=body.match(/^#+\s+(.+)$/m)?.[1]??p;
    const section=src.match(/^> \*\*対象\*\*　(.*?) ／ /m)?.[1]||'未分類';
    const state=src.match(/^> \*\*状態\*\*　(実装済み|試作|調査中|古い資料)　(.*)$/m);
    const [group,status,basis]=keyDocs[p]??[section,state?.[1]||'調査中',state?.[2]||'ヘッダー未確認'];
    const updated=src.match(/\*\*最終更新日\*\*　(\d{4}-\d\d-\d\d)/)?.[1]||(keyDocs[p]?'2026-12-31':'未確認');
    const before=src.match(/(?:整理前の本文 |Previous text updated )(\d{4}-\d\d-\d\d)/)?.[1]??'—';
    const source=yes(/https?:\/\/|\]\([^)]+\)|出典|出所|参照資料|資料確認|資料照合|根拠資料|sources?\b/i.test(body));
    const estimate=yes(/推定|推算|近似|概算|概略|仮定|仮置|estimate|approximate/i.test(body));
    const unknown=yes(/未確認|未実施|未検証|未照合|未計測|未精査|未判定|未詳|不明|unconfirmed|unverified|not verified/i.test(body));
    const url='https://raw.githubusercontent.com/uraga-sim-dev/uraga-simulator/main/'+p.split('/').map(encodeURIComponent).join('/');
    return {p,title,group,status,basis,updated,before,source,estimate,unknown,url};
  });
}
export function renderLibrary(version){
  const rows=libraryRows(),groups=new Map(priority.map(k=>[k,[]]));
  for(const row of rows){
    if(!groups.has(row.group))groups.set(row.group,[]);
    groups.get(row.group).push(row);
  }
  const lines=['# 浦賀水道シミュレーター　分野別の詳細資料', '',
    '索引の対応版　'+cell(version)+'　／　Markdown '+rows.length+'件',
    '入口　https://uraga-sim-dev.github.io/uraga-simulator/llms.txt',
    '操作は遊び方、出航候補は海域・船一覧、変更時期は更新履歴を先に確認。ここでは質問に関係する資料だけ開く。実航海には使用不可。',
    '各URLは公開リポジトリの main の本文を直接指す。以後の変更で本文が索引より新しくなる場合がある。索引の版を各資料の動作確認版に読み替えない。',
    '',
    '## 判定方法',
    '',
    '- 実装済み　根拠欄の対象に限る。条件や推定値を実際の運用・実機動作の保証に使わない。',
    '- 試作　比較用や条件付きで試した機能。掲載だけでは選択可能とは判定できない。',
    '- 調査中　資料、調査メモ、実装との対応を全項目で確認していないもの。未実装とは限らない。',
    '- 古い資料　旧画面・旧集計・旧検証条件を含む。当時の記録として参照し、現行の仕様には使わない。',
    '- 最終更新は整理した日を含む。整理前は従来本文を最後に変更したコミットの日付。各資料に書かれた原典の調査日とは別。',
    '- 出典等はURL・参照先・出典語、推定と未確認は該当表現を整理用ヘッダーを除く本文から機械抽出。「—」は検出なし。出典の正確性・現行性や推定の有無を保証しない。'];
  for(const [g,items] of groups)if(items.length){
    lines.push('','## '+cell(g)+'（'+items.length+'件）','',
      '| ファイル | 対象 | 状態 | 判定根拠・範囲 | 最終更新 | 整理前 | 出典等 | 推定 | 未確認 | 本文URL |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for(const r of items)lines.push('| '+[r.p,r.title,r.status,r.basis,r.updated,r.before,r.source,r.estimate,r.unknown,r.url].map(cell).join(' | ')+' |');
  }
  return lines.join('\n')+'\n';
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const version=existsSync(join(root,'docs/portal-version.json'))?JSON.parse(read('docs/portal-version.json')).version:'未確認';
  mkdirSync(join(root,'docs/ai'),{recursive:true});
  writeFileSync(join(root,'docs/ai/library.txt'),renderLibrary(version));
}
