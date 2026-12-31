import sources from './data/ship-lengths.json' with {type:'json'};
import controls from './data/ship-sources.json' with {type:'json'};
import {fleet} from './src/winter-call.js';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function row(name,en,length,source){
  if(length!==source.length||!name.includes(length+'m級'))throw Error('Check source for '+name);
  const link=(url,title)=>'<a href="'+esc(url)+'" rel="noreferrer">'+esc(title)+'</a>';
  const detail=source.typeURL?' · '+link(source.typeURL,'同型の根拠'):source.additional?' · '+link(source.additional,'小学館・日本大百科全書'):'';
  return '<tr><th scope="row">'+esc(name)+'<small lang="en">'+esc(en)+'</small></th><td>'+length+
    ' m</td><td>'+link(source.url,source.title)+detail+'<small>'+esc(source.status??(source.typeURL?'同型の公表値':'公表値'))+'</small></td></tr>';
}
export function lengthsPage(version){
  const main=Object.entries(sources.main).map(([id,r])=>row(...controls.vessels[id].name,r.length,r));
  const moored=fleet.map(({id,spec:s})=>row(s.kind+' '+s.length+'m級',s.kindEN+' · '+s.length+' m',s.length,sources.visit[id]));
  const table=rows=>'<table><thead><tr><th>表示名</th><th>全長</th><th>参照資料と確認範囲</th></tr></thead><tbody>\n'+rows.join('\n')+'\n</tbody></table>';
  return `<!doctype html>
<html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>艦種と全長の出典 | 浦賀水道シミュレーター</title>
<style>
body{max-width:920px;margin:0 auto;padding:24px 4%;font:16px/1.7 system-ui,sans-serif;color:#17354a;background:#f7fafb}
h1{font-size:1.7em}h2{font-size:1.24em;margin-top:2.2em}a{color:#07666f;text-underline-offset:3px}
table{width:100%;border-collapse:collapse;background:white;text-align:left}td,th{padding:12px;border-bottom:1px solid #cadce4;vertical-align:top}
thead{background:#123e54;color:white}td:nth-child(2){white-space:nowrap;font-variant-numeric:tabular-nums}
small{display:block;color:#4f6577;font-weight:400}nav{display:flex;flex-wrap:wrap;gap:1em}
@media(max-width:590px){td,th{padding:7px;font-size:13px;overflow-wrap:anywhere}body{padding:18px 3%}}
</style><main>
<nav><a href="portal.html">浦賀水道シミュレーター</a><a href="./">遊ぶ</a><a href="#berths">横須賀の停泊船</a></nav>
<h1>艦種と全長の出典</h1>
<p>${esc(version)}　資料照合 ${sources.date}</p>
<p>船種と全長で表示します。資料に記載された桁を保ち、フィート表示は 1 ft = 0.3048 m で換算しました。計画値・同型船の値・公式資料で未確認の参考値は区別しています。模型や接触判定の寸法と異なる場合があります。</p>
<h2>選択船・歴史船</h2>${table(main)}
<h2 id="berths">横須賀の停泊船 · ${moored.length}隻</h2>
<p>入港・港めぐり画面の視点選択順です。同じ艦種・全長の船も1隻ずつ記載しています。配置はゲーム内の再現です。長浦・船越の個別船席は推定で、資料は全長の根拠です。</p>${table(moored)}
<p>実航海には使えません。</p></main></html>\n`;
}
