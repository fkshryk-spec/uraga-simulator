// Only the controls and the lazy loader are resident in normal play.
import {unproject} from './coordinates.js';
import {makeBoat} from './boats.js';
import {depthAt} from './depth.js';

export function fisheryView({loadModelLayer}){
  const root=document.createElement('section'),note=document.createElement('output');
  root.id='fisherySettings';
  root.style.cssText='margin:8px 0;padding:10px;border:1px solid #65d3cb4d;border-radius:12px;text-align:left;line-height:1.6';
  root.innerHTML=`<label style="display:flex;align-items:center;gap:7px"><input type="checkbox" style="width:1.1em;min-width:1.1em" id="fisheryMode"><strong></strong></label>
    <div hidden><label class="instrument-choice"><span></span><select id="fisheryDisplay"><option value="surface"></option><option value="depth"></option><option value="off"></option></select></label>
    <label class="instrument-choice"><span></span><select id="fisheryMethod"></select></label><small></small>
    <div id="fisheryCatch" style="background:#0e4354a8;color:#c3fffa;padding:6px 9px;border-radius:8px;overflow-wrap:anywhere"></div></div>
    <small role="status"></small>`;
  const $=s=>root.querySelector(s),switcher=$('#fisheryMode'),display=$('#fisheryDisplay'),method=$('#fisheryMethod'),panel=$('div'),status=$('[role=status]');
  note.id='fisheryNotice';
  note.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:25%;z-index:215;max-width:88vw;background:#061f30ee;color:#ffdb8a;border:1px solid #ffdb8a55;padding:6px 12px;border-radius:10px;font:600 13px/1.45 sans-serif;text-align:center;pointer-events:none';
  note.hidden=true;
  const parent=document.getElementById('ghostSettings');
  parent?.before(root);document.body.append(note);
  let live,layer,pending,failed=false,closed=false,lang,lastShip,falseStart=false,lastState;
  const set=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
  function stop(){
    if(live){delete live.fisheryShare;delete live.fisheryChart;delete live.fisheryRisk;}
    set($('#fisheryCatch'),'');
    note.hidden=true;layer?.stop();lastState=null;
  }
  function copy(){
    const t=(ja,en)=>lang?en:ja;
    set($('strong'),t('漁業モード','Fisheries'));
    panel.hidden=!switcher.checked||!layer;
    set($('div label span'),t('漁具表示','Gear visibility'));
    [...display.options].forEach((o,i)=>set(o,(lang?['Surface','Show submerged gear','Hide gear']:['水面のみ','水面下も表示','表示しない'])[i]));
    set($('label + label span'),t('自船の操業','My operation'));
    method.disabled=!lastShip;
    if(layer){
      const prior=method.value;
      method.replaceChildren(...layer.choices(lang).map(([code,name])=>new Option(name,code)));
      method.value=prior||'';
    }
    set($('div small'),lastShip?
      t('船型を変えずに模擬漁具を展開します。ゴーストで「自船も表示する」が入の時は操業情報も共有します。','Simulated gear only. Ship type stays the same. Shared with “Share my ship”.'):
      t('プレジャーボートなどの小型船で模擬操業を試せます。','Choose a pleasure boat to try simulated gear.'));
    set(status,!switcher.checked?t('初期は切。漁船・漁具・魚群の推定例を付近に追加します。','Off by default. Adds simulated fishing activity nearby.'):
      failed?t('読込失敗。切ってから再試行してください。','Load failed. Switch off and retry.'):
      !layer?t('漁具を準備中…','Preparing gear…'):
      t('配置は推定。海しる未接続。実航海には使えません。非表示でも接近を判定します。','Estimated layout, no MSIL connection. Not for navigation. Hidden gear still triggers warnings.'));
  }
  switcher.onchange=()=>{
    failed=false;falseStart=false;
    if(!switcher.checked){method.value='';stop();}
    else if(!pending&&!layer){
      const pack=typeof FISHERY_PACK==='undefined'?null:FISHERY_PACK;
      pending=Promise.resolve().then(()=>{if(!pack)throw Error('no fishery pack');return loadModelLayer(pack);})
        .then(value=>{if(closed)value.dispose();else layer=value;})
        .catch(()=>{failed=true;})
        .finally(()=>{pending=null;if(!closed)copy();});
    }
    copy();
  };
  display.onchange=method.onchange=()=>{lastState=null;if(live)delete live.fisheryShare;};
  copy();
  return {
    draw(s,offset,day,en,clean,hidden){
      if(closed)return;
      const spec=s.own.spec;
      const fishing=spec.model==='fishing'||(spec.length<=30&&['pleasure','workboat'].includes(spec.model));
      if(live!==s){stop();live=s;method.value='';}
      if(lang!==en||lastShip!==fishing){lang=en;lastShip=fishing;if(!fishing)method.value='';copy();}
      if(!switcher.checked||!layer||hidden||s.ended||s.atPark){
        if(lastState||s.fisheryChart)stop();return;
      }
      if(falseStart)return;
      try{
        const run=()=>{
          const cfg={mode:display.value,method:fishing?method.value:'',en,day,makeBoat,position:unproject(s.own),depth:p=>depthAt(unproject(p))};
          lastState=layer.draw(s,cfg);
          s.fisheryRisk=lastState.risk;
          set($('#fisheryCatch'),lastState.stock);
          if(lastState.share)s.fisheryShare=lastState.share;else delete s.fisheryShare;
          note.hidden=!!clean||!lastState.notice;
          if(!note.hidden)set(note,lastState.notice);
        };
        run();
        s.fisheryChart=(ctx,f)=>{
          if(!switcher.checked||live!==s)return;
          if(s.time!==lastState?.time)run();
          layer.chart(ctx,f);
        };
      }catch(e){
        stop();falseStart=failed=true;copy();console.warn('Fisheries unavailable',e.message);
      }
    },
    dispose(){closed=true;stop();layer?.dispose();root.remove();note.remove();live=null;}
  };
}
