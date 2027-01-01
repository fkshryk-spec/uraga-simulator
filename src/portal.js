// Build-time Markdown tables only. The guide does not ship any JavaScript.
import {version} from '../build-releases.mjs';

export const labels={domestic:'国内',foreign:'海外',both:'国内・海外',civil:'民間船',patrol:'巡視船',naval:'艦艇',history:'歴史船'};
const cell=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 .replaceAll('|','\\|').replace(/[\r\n]+/g,' ').trim();
export const table=(titles,rows)=>[titles,titles.map(()=>'---'),...rows]
 .map(row=>'| '+row.map(cell).join(' | ')+' |').join('\n');

export function historyText(records){
  const rows=[];
  for(const {at,notes,legacy} of records){
    for(const note of notes){
      const prefix=note.match(/^【(大きな変更|小さな修正|未確認)】/);
      const category=prefix?.[1]||(/^(?:未確認|未実施)|(?:は未確認|は未実施)です。$/.test(note)?'未確認':
        /修正|直し|調整|改善|軽減|抑え|表示されない|ずれ|見直し|防ぎ|訂正/.test(note)?'小さな修正':'大きな変更');
      rows.push([at.replace('T',' '),legacy?'版番号導入前':version(at),category,note.slice(prefix?.[0].length??0)]);
    }
  }
  return '更新 '+records.length+' 件。1版に複数行ある。新しい順。旧記録の分類は文言からの推定。過去の仕様より同じ機能の新しい変更と現行の制限を優先する。更新が追いついていない場合があります。\n\n'+
    table(['日時 JST','版','区分','内容'],rows);
}

export function sourceText(sources){
  if(!sources.length)return '出典一覧を生成できませんでした。根拠は未確認です。';
  const groups=new Map();
  for(const row of sources){
    if(!row.title||!row.use||!row.group||!/^\d{4}-\d\d-\d\d$/.test(row.date)||
      !['資料記載','推定','未確認'].includes(row.status)||new URL(row.url).protocol!=='https:')throw Error('Invalid reference');
    if(!groups.has(row.group))groups.set(row.group,[]);
    groups.get(row.group).push([row.title,row.use,row.status,row.date,row.url]);
  }
  return '確認日は参照先を確認した日。資料記載は根拠となる事実、推定は模型や計算上の仮定、未確認は裏付けが取れていない項目を表す。著作権のある海図そのものは同梱せず、事実や規則を抽出して自作データに再構成している。\n\n'+
   [...groups].map(([name,rows])=>'## '+name+'\n\n'+table(['資料名','用途','区分','確認日','URL'],rows)).join('\n\n');
}

export const unavailable='一覧の作成に失敗しました。出航地図で現在の選択肢を確認してください。過去の一覧から推測しないでください。';
export function lists(catalog){
  if(!catalog)return {jp:unavailable,world:unavailable,ships:unavailable,groups:unavailable};
  const {areas,ships}=catalog;
  const key=(n,p)=>p+String(n+1).padStart(2,'0');
  const ids=new Map(ships.map((s,i)=>[s.id,key(i,'S')]));
  const groups=new Map();
  const areasByShip=new Map(ships.map(s=>[s.id,new Set()]));
  const rows=areas.map((a,i)=>{
    const members=a.ships.map(id=>ids.get(id)).sort().join(' ');
    if(!groups.has(members))groups.set(members,key(groups.size,'G'));
    const g=groups.get(members);
    for(const id of a.ships)areasByShip.get(id).add(g);
    return [i+1,a.name,a.detail,labels[a.scope],a.id==='local.cargo'?'本編':'おまけ',g];
  });
  const matching=[...groups].map(([codes,g])=>[g,codes]);
  const shipsTable=ships.map(s=>{
    const locations=areas.filter(a=>a.ships.includes(s.id));
    const jp=locations.some(a=>a.scope!=='foreign'),world=locations.some(a=>a.scope!=='domestic');
    const region=jp?(world?'国内・海外':'国内のみ'):'海外のみ';
    const restrictions=[region,s.limit].filter((x,i,l)=>x&&l.indexOf(x)===i).join('。');
    return [ids.get(s.id),s.name,labels[s.group],s.length,s.beam,s.use,restrictions,[...areasByShip.get(s.id)].sort().join(' ')];
  });
  function areaList(list){
    return list.length+' 項目。本編は浦賀水道。ほかの海域や別モードはおまけ。国内・海外にまたがる出航は両表に同一番号で載る。海外チャートは民間船と巡視船が対象。昭和基地は砕氷船専用。船の対応は groups.txt の G 番号と ships.txt の S 番号を照合する。\n\n'+table(['項目','出航地図の名前','地域・用途','地域区分','本編区分','選船群'],list);
  }
  return {
    jp:areaList(rows.filter((_,i)=>areas[i].scope!=='foreign')),
    world:areaList(rows.filter((_,i)=>areas[i].scope!=='domestic')),
    ships:ships.length+' 選択肢。通常・遠洋や寸法が異なる同名船を含む。選船群はこの船を選べる出航項目の G 番号。海域の表から同じ番号を探す。地域だけで可否を決めない。出航後の通航・接岸可否は別。\n\n'+
       table(['船ID','表示名','分類','全長 m','幅 m','用途','使える海域と制限','選船群'],shipsTable),
    groups:'同じ選船候補を持つ出航項目を G 番号でまとめた。船IDは ships.txt を参照。番号はこの版の中だけで使用する。\n\n'+table(['選船群','選択可能な船ID'],matching)
  };
}
