// Run from the repository root: node scripts/report-crossings.mjs
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {audit} from './crossing-audit.mjs';
import {projection} from '../src/traffic-graph.js';
import {setoFairways} from '../src/seto-fairways.js';
import {project} from '../src/coordinates.js';
import {itineraries} from '../src/western.js';

const out=resolve(process.argv[2]??'../東京湾検証');
const {groups,summary,mouth,pairs}=audit();
const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=n=>n.toLocaleString('ja-JP');
const tide=f=>f==='N'?'北流':'南流';
const channel=v=>v==='middle'?'中水道':v==='west'?'西水道':v||'未判定';
const names={'guide-cpu':'ガイドとCPU','guide-guide':'ガイド間','cpu-cpu':'CPU間'};
const focus=id=>/^(kurushima|akashiKure|reverseKure)/.test(id);
const focusPairs=pairs.filter(p=>focus(p.a)&&focus(p.b));
const all=pairs.flatMap(p=>p.crossings.map(c=>({...c,key:p.key,kind:p.kind,a:p.a,b:p.b,left:p.left,right:p.right})));
const nearby=all.filter(c=>focus(c.a)&&focus(c.b)&&c.lon>132.8&&c.lon<133.1&&c.lat>34.06&&c.lat<34.18);
const isSpecial=v=>v.hashihama?v.a===0:v.a===1&&v.applies&&v.bSide===(v.expected==='middle'?'北':'南');
const checks=mouth.filter(v=>!isSpecial(v)||v.b||v.bTouch||v.channel!==v.expected);
const byKind=Object.keys(names).map(k=>{
  const rows=pairs.filter(r=>r.kind===k),cuts=all.filter(c=>c.kind===k);
  return [names[k],count(rows.length),count(cuts.length),count(cuts.filter(c=>c.angle>=120).length),count(rows.filter(r=>r.reverse>0).length)];
});
function table(head,rows,id=''){
  return '<div class="wrap"><table id="'+id+'"><thead><tr>'+head.map(h=>'<th>'+text(h)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr>'+r.map(t=>'<td>'+text(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function csv(file,fields,rows){
  const format=row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',');
  writeFileSync(resolve(out,file),'\ufeff'+[fields,...rows].map(format).join('\r\n')+'\r\n');
}
mkdirSync(out,{recursive:true});
csv('crossing-pairs.csv',['条件','種別','線A ID','線A','線B ID','線B','交差点数','120度以上','接点数','逆向き重複m','同向き重複m'],
  pairs.map(p=>[p.key,names[p.kind],p.a,p.left,p.b,p.right,p.crossings.length,p.crossings.filter(c=>c.angle>=120).length,p.touch,p.reverse.toFixed(1),p.same.toFixed(1)]));
csv('crossing-points.csv',['条件','種別','線A ID','線A','線B ID','線B','線Aの区間','線Bの区間','北緯','東経','方向差°','照合範囲内の航路'],
  all.map(c=>[c.key,names[c.kind],c.a,c.left,c.b,c.right,c.i,c.j,c.lat.toFixed(7),c.lon.toFixed(7),c.angle.toFixed(1),c.areas.join('・')]));
const {routes,gate,divider}=setoFairways(),kuru=routes.find(r=>r.id==='kurushima');
function diagram(flow){
  const group=groups.find(g=>g.key==='seto.'+flow);
  const origin=project(132.81,34.191),scale=770/((133.08-132.81)*91000);
  const pt=p=>[(p.x-origin.x)*scale,(p.z-origin.z)*scale].map(v=>v.toFixed(2));
  const pts=ps=>ps.map(p=>pt(p).join(',')).join(' ');
  function line(ps,color,w,dash=''){return '<polyline points="'+pts(ps)+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'" stroke-linejoin="round"/>';}
  function label(p,s,dx,dy,color){const [x,y]=pt(p);return '<text x="'+(+x+dx)+'" y="'+(+y+dy)+'" font-size="16" fill="'+color+'">'+s+'</text>';}
  const elements=['<svg viewBox="0 0 770 435" role="img" aria-label="'+tide(flow)+'の来島海峡と西口の線図">'];
  for(const [i,p] of kuru.rings.entries())elements.push('<polygon points="'+pts(p)+'" stroke="#72a3ac" fill="'+(i?'#102d3a':'#204854')+'"/>');
  for(const id of ['kurushimaW','kurushimaE']){
    const r=group.cpu.find(q=>q.id===id),color=id.endsWith('W')?'#7ce9d2':'#f9bf70';
    elements.push(line(r.points,color,3));
    for(let i=1;i<r.points.length;i++){
      const p=r.points[i-1],q=r.points[i];
      if(Math.hypot(p.x-q.x,p.z-q.z)*scale<46)continue;
      const [x,y]=pt({x:(p.x+q.x)/2,z:(p.z+q.z)/2});
      elements.push('<path fill="'+color+'" d="M-7 -5 L7 0 L-7 5 Z" transform="translate('+x+' '+y+') rotate('+(Math.atan2(q.z-p.z,q.x-p.x)*180/Math.PI)+')"/>');
    }
  }
  const branch=group.guides.find(q=>q.id==='kurushima.19');
  elements.push(line(branch.points,'#e6b7ff',2.3,'6 4'),label(branch.points.at(-1),'波止浜',-62,2,'#edcdff'),
    line(gate,'#f4f1d7',2,'5 5'),line(divider,'#ff7f7f',4),
    label(gate[0],'a線',-35,0,'white'),label(divider[0],'b線',-40,-24,'#ffc6c6'),
    label(project(132.993,34.118),'馬島',29,-11,'#e1f3f4'));
  for(const c of nearby.filter(c=>c.key==='seto.'+flow&&c.kind==='cpu-cpu')){
    const [x,y]=pt(project(c.lon,c.lat));elements.push('<circle cx="'+x+'" cy="'+y+'" r="7" fill="none" stroke="white" stroke-width="2"/>');
  }
  return '<figure><figcaption>'+tide(flow)+'　'+(flow==='N'?'西航は中水道、東航は西水道':'西航は西水道、東航は中水道')+'</figcaption>'+elements.join('')+'</svg></figure>';
}
const main=groups.find(g=>g.key==='uraga'),outbound=main.cpu.find(t=>t.id==='tyOut');
const tokyoWest=[main.guides.find(t=>t.id==='harumiRun'),main.cpu.find(t=>t.id==='ty')].map(a=>{
  const result=pairs.find(p=>p.key==='uraga'&&p.a===a.id&&p.b==='tyOut');
  const d=result.crossings.length?0:Math.min(...a.points.flatMap(p=>outbound.legs.map(l=>projection(p,l).d)),
    ...outbound.points.flatMap(p=>a.legs.map(l=>projection(p,l).d)));
  return [a.id==='ty'?'東京港入航CPU':'晴海通しのガイド','東京港出航CPU',result.crossings.length,Math.round(d)+' m'];
});
const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>航行ガイドと対向経路の交差検査</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1240px;padding:24px clamp(12px,3vw,42px) 72px;background:#f7f9f8;color:#143645;font-family:system-ui,sans-serif;line-height:1.6}
h1{font-size:clamp(24px,3vw,36px);margin:.3em 0}h2{margin:1.65em 0 .4em;font-size:22px}p{max-width:82ch;margin:.5em 0}a{color:#006557}header{border-bottom:3px solid #22877e;padding-bottom:1em}
.wrap{overflow:auto;max-height:520px;margin:10px 0 22px;border:1px solid #bdd5d6;border-radius:7px;background:white}
table{border-spacing:0;width:100%;font-size:14px;font-variant-numeric:tabular-nums}th,td{text-align:left;white-space:nowrap;padding:6px 12px;border-bottom:1px solid #dce7e7}th{position:sticky;top:0;background:#194452;color:#fff}tr:nth-child(even){background:#f3f8f7}tr:hover{background:#fff7db}
.maps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(400px,100%),1fr));gap:12px}figure{margin:0;background:#102d3a;color:white;border-radius:8px;overflow:hidden}figcaption{padding:10px 15px 0;font-size:15px}svg{display:block;width:100%}
label{font-size:14px}input{font:inherit;border-radius:5px;border:1px solid #8eacae;padding:7px;width:min(420px,100%)}small{color:#335964}nav{display:flex;gap:1rem;flex-wrap:wrap;margin:.7rem 0}
</style><header><small>浦賀水道シミュレーター　｜　ローカル検証</small><h1>航行ガイドと対向経路の交差検査</h1>
<p>収録コース ${Object.keys(itineraries).length} 件に浦賀・晴海の基準線を加え、分岐・潮流・検査用反転を含む ${summary.length} ケースを検査。CPU相互を含めて ${count(pairs.length)} 組を照合しました。</p>
<nav><a href="#kuru">来島海峡</a><a href="#tokyo">東京西航路</a><a href="#whole">全経路</a><a href="crossing-pairs.csv">全組み合わせ CSV</a><a href="crossing-points.csv">全交点 CSV</a></nav></header>
<h2 id="kuru">来島海峡の水道選択と西口</h2>
<p>${mouth.length} ケース中、水道・西口の条件に合わないものは ${checks.length} 件。a線を横切る通過ガイドとCPU経路は ${mouth.filter(r=>r.a>0).length} 件で、そのうちb線を横切るものは ${mouth.filter(r=>r.a&&r.b).length} 件です。小島・波止浜間の出入は別に検査しました。</p>
<div class="maps">${diagram('N')}${diagram('S')}</div><small>上が北。水色は西航、黄は東航のCPU経路、紫破線は波止浜の出入ガイド、白丸は東西のCPU経路の交点。着色域は来島海峡航路。図は検査用で実航海には使えません。</small>
<p>御手洗港防波堤灯台と来島梶取鼻灯台を結ぶa線、西口の指定線分b線を照合。b線の距離はゲーム平面上の最近点間の概算で、船幅・航跡の揺れは含みません。呉から明石へは、反対向きの潮流条件で得た明石発の線を反転した検査用の線です。</p>
${table(['潮流','経路','方向','通過水道','a線','b線','b線の側','b線まで'],mouth.map(v=>[tide(v.flow),v.name,v.east?'東航':'西航',channel(v.channel),v.a+'回',v.b+'回',v.hashihama?'対象外':v.bSide,v.hashihama?'—':Math.round(v.distance)+' m']))}
<p>来島の通過線・出入線相互のうち、来島海峡航路内で交差したのは ${focusPairs.flatMap(r=>r.crossings).filter(c=>c.inKuru).length} 点。西側・東側で入れ替わる線は、航路内の交差と区別します。</p>
${table(['潮流','比較','線A','線B','北緯','東経','位置'],nearby.map(c=>[tide(c.key.at(-1)),names[c.kind],c.a,c.b,c.lat.toFixed(5),c.lon.toFixed(5),c.inKuru?'来島航路内':'来島航路外']))}
<p><a href="https://www.kaiho.mlit.go.jp/06kanku/safety/kurushima-keiroshitei.html">第六管区海上保安本部　来島海峡航路西口の経路指定</a>　<a href="https://www6.kaiho.mlit.go.jp/kurushima/info/tab/guide/guide_j/jyunchu.htm">来島海峡海上交通センター　順中逆西</a></p>
<h2 id="tokyo">東京西航路での行き会い</h2>
<p><a href="https://laws.e-gov.go.jp/law/323M40000800029">港則法施行規則 別表第二</a>の入口側区間で、入出航のCPU経路を各船から見て右側の端から約4分の1幅の位置につなぎました。位置は練習用の推定です。距離は二つの参考線の最小間隔で、船体間の実際の距離や安全基準を示すものではありません。</p>
${table(['入航側','出航側','交点','最小間隔'],tokyoWest)}
<h2 id="whole">全経路の照合</h2>
<p>計 ${count(all.length)} 交点。始終点の接続・接するだけの線・同一線の往復は横断に含めません。同じ交点でも別の経路ペアや潮流条件なら別に数えます。方向差120度以上は対向に近い交点を探すための検査目安です。交差は直ちに航法違反や船同士の接近を意味しません。</p>
${table(['比較','検査した組','交差点','うち120°以上','逆向きに重複する組'],byKind)}
<p>航行ガイドは実際の開始設定で選んだ参考線です。浦賀の中央線や入湾の基準線は方位を示すものです。瀬戸内は両潮流で検査し、同じ交通網を使うガイド同士も照合しています。同一ガイドを使う船種違い・途中開始、固有のガイド線がない練習は重複集計していません。任意位置からの自由操船、刻々変わる操船・避航・潮流、船体幅を含む衝突の試験は含みません。</p>
<label>経路名・IDで絞り込む　<input type="search" placeholder="例　来島 / bayTokyo / akashiKure"></label>
${table(['条件','ガイドID','ガイド','CPU線数','対CPU交点','うち120°以上','接点','逆向き重複の延べ長さ'],summary.map(s=>[s.key,s.id,s.name,s.n,s.cuts,s.head,s.touch,Math.round(s.reverse)+' m']),'guides')}
<h2>交点の明細</h2><p>東京湾6航路・瀬戸内8航路の境界と照合し、該当する場合のみ航路名を付けました。その他の海域は境界の照合対象外です。</p>
${table(['条件','比較','線A','線B','北緯','東経','方向差','該当航路'],all.map(c=>[c.key,names[c.kind],c.a+' · '+c.left,c.b+' · '+c.right,c.lat.toFixed(5),c.lon.toFixed(5),Math.round(c.angle)+'°',c.areas.join('・')||'—']),'points')}
<script>const rows=[...document.querySelectorAll('#guides tbody tr,#points tbody tr')];document.querySelector('input').oninput=e=>{const s=e.target.value.trim().toLowerCase();for(const r of rows)r.hidden=!r.textContent.toLowerCase().includes(s)};</script></html>`;
writeFileSync(resolve(out,'crossings.html'),html);
console.log(JSON.stringify({modes:Object.keys(itineraries).length,groups:groups.length,guides:summary.length,pairs:pairs.length,crossings:all.length,mouth:mouth.length,invalid:checks.length,kurushimaInside:focusPairs.flatMap(r=>r.crossings).filter(c=>c.inKuru).length}));
if(checks.length)process.exitCode=1;
