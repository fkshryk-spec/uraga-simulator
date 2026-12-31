import {fleet,visitCameraStart,phaseNames,phaseEN,takeLines,lineState,gapAt} from './winter-call.js';
import {tourPoint,tourChart,tourDistance} from './winter-tour.js';
import {setPivot} from './dynamics.js';
export function winterControls(getSim,refresh){
  const el=document.createElement('aside');
  el.id='visitControl';
  el.innerHTML=`<style>
body:has(#visitControl:not([hidden])) #quayReadout{display:none}
#visitControl{position:absolute;top:78px;left:50%;translate:-50% 0;z-index:12;max-width:96vw;width:max-content;border:1px solid #91c2c780;border-radius:9px;background:#081f2fe8;box-shadow:0 3px 17px #021d2e3f;color:#f1f6f7;font:12px/1.55 system-ui,sans-serif;padding:6px 9px;pointer-events:auto}
#visitControl[hidden],#visitControl [hidden]{display:none!important}
#visitControl output{display:block;text-align:center;font-variant-numeric:tabular-nums;letter-spacing:.02em;color:#c6efe7}
#visitControl div{display:flex;justify-content:center;align-items:center;gap:5px;flex-wrap:wrap}
#visitControl :is(button,select){background:#183948;border:1px solid #4a6e7c;color:#fff;border-radius:5px;padding:4px 6px;min-height:26px;font:inherit;max-width:198px}
#visitControl button:first-child{background:#8ee1ce;color:#062c35;font-weight:700}
#visitControl select option{background:#183948}
@media(max-width:840px){#visitControl{top:46px;font-size:11px;padding:4px;width:330px}}
#visitControl #tourPane{padding-top:5px}#visitControl #tourPane>svg{width:152px;height:157px;max-width:46%;flex:none;display:block;border-radius:7px;fill:none;stroke:none;opacity:1}
#tourPane section{max-width:172px}
#visitControl #tourPane input{height:30px;accent-color:#79dbc7}
#visitControl #tourPane button{margin-left:3px}
@media(max-height:560px){#visitControl #tourPane>svg{width:89px;height:92px}}
#tourPane small{font-size:11px;color:#bce1ec;display:block;margin-bottom:6px}#tourPane input{display:block;width:100%;margin:6px 0}#tourPane b{font-size:11px}
</style><div><button id="vSolid"></button><button id="vAuto"></button><button id="vFast"></button>
<select id="vAngle"></select><select id="vClock"></select></div><output></output><div id="vBerth" hidden><span></span><a href="./ship-lengths.html" target="_blank" rel="noopener" style="color:#91e6d7"></a></div><div id="vHands"></div><div id="tourPane" hidden><section><b></b><small></small><input type="range" min="0" max="49" value="8" step="1" aria-label="航跡の地点 / Viewpoint"><select></select><button type="button"></button></section></div></aside>`;
  document.body.appendChild(el);el.hidden=true;
  const $=q=>el.querySelector(q),cam=$('#vAngle'),clock=$('#vClock'),hands=$('#vHands');
  let english,previous;
  const tr=(j,e)=>english?e:j;
  const cmd=(id,fn)=>$(id).onclick=()=>{const m=getSim();if(!m.ended&&m.visit)fn(m.visit,m)};
  cmd('#vSolid',s=>{s.solid=true});
  cmd('#vAuto',(s,m)=>{s.auto=!s.auto;s.sweep=null;if(!s.auto){s.orders=[0,0];setPivot(m.own,0)}else {m.automatic=null;if(s.phase===2)setPivot(m.own,-1)}});
  cmd('#vFast',(s,m)=>{if(!s.fast)s.called=true;else if(!takeLines(m))s.refused=s.elapsed+4});
  cam.onchange=()=>{getSim().visit.angle=+cam.value;refresh()};
  const pane=$('#tourPane'),pin=$('#tourPane input'),look=$('#tourPane select'),rev=$('#tourPane button');
  pin.oninput=()=>{getSim().visit.stop=Number(pin.value);refresh()};
  look.onchange=()=>{getSim().visit.look=Number(look.value);refresh()};
  rev.onclick=()=>{const s=getSim().visit;s.reverse=!s.reverse;refresh()};
  clock.onchange=()=>{
    const m=getSim();if(!clock.value)return;
    m.epoch=Date.parse(clock.value+'+09:00')-m.time*1000;
    clock.value='';refresh();
  };
  for(const j of [1,0]){
    const c=document.createElement('select');
    c.onchange=()=>getSim().visit.orders[j]=+c.value*.022;
    hands.appendChild(c);
  }
  return (hidden,en)=>{
    const m=getSim(),s=m.visit;
    el.hidden=!!hidden||!s;
    if(el.hidden)return;
    const b=m.own;
    if(english!==en||s!==previous){
      previous=s;english=en;
      const opt=(e,list)=>e.replaceChildren(...list.map(([k,j,a])=>new Option(tr(j,a),k)));
      opt(cam,[[0,'通常視点','Own view'],[1,'遊覧船','Harbour tour'],[2,'港口','Entrance'],[3,'桟橋','Pier'],[4,'舷側','Alongside'],[5,'湾内全景','Harbour'],[6,'内火艇','Launch'],[7,'前の曳船','Forward tug'],[8,'後ろの曳船','After tug'],[9,'上空','Above'],[10,'岸壁側','Quayside'],[11,'逸見沖','Hemi'],[12,'吉倉全景','Yoshikura'],[13,'回頭水域','Basin'],[14,'桟橋奥','Inner pier'],[15,'回頭側方','Tugs abeam'],[16,'入船側','Bow'],[17,'船尾の索','Aft lines'],[18,'離隔','Clearance'],[19,'船尾後方','Stern wash'],[20,'回頭俯瞰','Pivot overhead'],[21,'軍港めぐりの航跡','Tour track'],[22,'桟橋突端','Pier head']]);
      const berthed=document.createElement('optgroup');
      berthed.label=tr('停泊船 · 横須賀（再現）','Yokosuka · moored vessels');
      for(const [i,{spec,pier,zone,row}] of fleet.entries()){
        const place=zone==='nagaura'?tr('長浦','Nagaura'):zone==='funakoshi'?tr('船越','Funakoshi'):
          pier<4?'Y-'+(4-pier):tr('逸見','Hemi');
        const name=tr(spec.kind+' '+spec.length+'m級',spec.kindEN+' · '+spec.length+' m');
        const side=row?tr(' 外側',' outer'):'';
        berthed.append(new Option(place+' · '+name+side,visitCameraStart+i));
      }
      cam.append(berthed);
      $('#vBerth a').textContent=tr('全長の出典','Length sources');
      opt(clock,[['','時刻変更','Set time'],['2026-12-31T16:08:00','16:08','16:08'],['2026-12-31T16:40:00','16:40','16:40'],['2026-12-31T16:48:00','16:48','16:48'],['2026-12-31T17:12:00','17:12','17:12'],['2026-12-31T21:00:00','21:00  仮想点灯','21:00 Lights'],['2026-12-31T23:59:55','23:59  仮想開催','23:59 Fictional'],['2027-01-01T00:00:38','00:00  仮想開催','00:00 Fictional']]);
      for(const [k,c] of [...hands.children].entries()){
        const label=tr(k?'後':'前',k?'Aft':'Fwd')+' ';
        opt(c,[[0,label+'中立',label+'idle'],[1,label+'押す',label+'push'],[-1,label+'引く',label+'pull']]);
      }
      opt(look,[[0,'前方','Ahead'],[-1,'左舷','Port'],[1,'右舷','Starboard'],[2,'後方','Astern']]);
      look.setAttribute('aria-label',tr('見る方向','Look'));
      cam.setAttribute('aria-label',tr('視点','View'));clock.setAttribute('aria-label',tr('時刻変更','Time'));
    }
    cam.value=String(s.angle);
    const berth=fleet[s.angle-visitCameraStart];
    $('#vBerth').hidden=!berth;
    if(berth)$('#vBerth span').textContent=tr('停泊配置 '+(s.angle-visitCameraStart+1)+' / '+fleet.length,
      'Moored '+(s.angle-visitCameraStart+1)+' / '+fleet.length)+(berth.zone?tr('　船席は推定',' · Illustrative berth'):'');
    pane.hidden=s.angle!==21;
    if(!pane.hidden){
      if(!pane.querySelector('svg'))pane.insertAdjacentHTML('afterbegin',tourChart());
      const i=s.stop??8,p=tourPoint(i),mark=pane.querySelector('circle');
      pin.value=i;look.value=s.look??0;
      mark.setAttribute('cx',p.x);mark.setAttribute('cy',p.z);
      const text=(tourDistance[i]/1000).toFixed(2)+' / 8.83 km · '+tr('推定','est.');
      const summary=pane.querySelector('small');
      const where=i<2||i>46?tr('汐入','Shioiri'):i>=36&&i<=39?tr('掘割','Canal'):i>=25&&i<=35?tr('長浦','Nagaura'):i>=8&&i<=24?tr('吾妻島沖','Azuma'):tr('横須賀港','Yokosuka');
      const detail=where+' · '+(i+1)+' / 50';
      if(summary.textContent!==detail)summary.textContent=detail;
      const caption=pane.querySelector('b');if(caption.textContent!==text)caption.textContent=text;
      const dir=s.reverse?tr('逆向き','Reverse'):tr('順向き','Forward');if(rev.textContent!==dir)rev.textContent=dir;
    }
    const btn=(id,visible,j,e)=>{const c=$(id);c.hidden=!visible;const t=tr(j,e);if(t!==c.textContent)c.textContent=t};
    btn('#vSolid',!s.solid,'実体化する（接触判定あり）','Make solid (collision on)');
    btn('#vAuto',s.solid&&s.phase<6,s.auto?'手動へ':'自動入港',s.auto?'Take over':'Auto arrival');
    btn('#vFast',!!s.solid&&!s.auto&&s.phase<6&&(!s.called||s.fast),s.fast?'綱取り':'曳船を呼ぶ',s.fast?'Pass lines':'Call tugs');
    hands.hidden=!!(s.auto||!s.fast||s.phase>=6);
    if(!hands.hidden)hands.children[0].value=String(Math.round(s.orders[1]/.022)),hands.children[1].value=String(Math.round(s.orders[0]/.022));
    const time=m.epoch+m.time*1000;
    const status=s.error?tr('模型読込失敗','Model load failed'):!s.solid?tr('ゴースト','Ghost'):
      (en?phaseEN:phaseNames)[s.phase]+(s.auto&&s.phase<7?tr('・自動',' · Auto'):'');
    const detail=s.refused>s.elapsed?tr('距離・速力・向きを確認','Check gap, speed, alignment'):
      s.phase>=5?[44,-44].map(k=>gapAt(b,k).gap.toFixed(2)).join(' / ')+' m'+(s.phase>=6?'  '+[0,1,2,3,4,5].filter(i=>lineState(s,i).tight===1).length+'/6':''):
      s.fast?tr('曳船2隻 接続','Both tugs fast'):s.called?tr('曳船接近','Tugs closing'):tr('内火艇 先行','Launch ahead');
    const event=time>=Date.parse('2026-12-31T21:00:00+09:00')?tr('仮想開催（実際は荒天中止）','Fictional · event cancelled'):'';
    const r=s.sweep;
    const turn=r&&b.pivot&&(s.angle===20||s.angle===19||s.angle===13)?
      tr('積算 ','Turn ')+(r.angle<=0?tr('左','P '):tr('右','S '))+Math.abs(r.angle*180/Math.PI).toFixed(1)+'°  '+tr('中心移動 ','Drift ')+r.drift.toFixed(1)+' m':'';
    const text=['Y-4',status,event||detail,turn].filter(Boolean).join(' · ');
    if($('output').textContent!==text)$('output').textContent=text;
  };
}
