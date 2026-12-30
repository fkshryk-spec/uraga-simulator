import {setAutomatic,pilotOptions,manualControl} from './auto-steering.js';
import {courseText} from './passage.js';
const names={
  manual:['手動','Manual'],
  hold:['保針','Hold heading'],
  route:['航路追従','Follow route'],
  avoid:['航路追従＋衝突回避','Follow route + avoid traffic'],
  berth:['桜島港へ自動接岸・係留','Auto berth at Sakurajima']
};
const metric=x=>Number.isFinite(x)?x.toFixed(1)+' m':'—';
export function autoPanel(getSim,tr,refresh){
  const el=(tag,id,parent)=>{
    const node=document.createElement(tag);node.id=id;parent.append(node);return node;
  };
  const root=el('div','apControl',document.body);
  const bar=el('div','apBar',root),trigger=el('button','apToggle',bar);
  const back=el('button','apManual',bar),readout=el('div','apData',root);
  const set=el('strong','apOrders',readout),reason=el('div','apReason',readout);
  const context=el('div','apContext',readout),warning=el('small','apWarn',readout);
  const menu=el('div','apMenu',root);menu.hidden=true;
  const title=el('strong','apTitle',menu);
  const keys=Object.keys(names);
  const buttons=keys.map(mode=>{
    const btn=el('button','ap-'+mode,menu);
    btn.onclick=()=>{setAutomatic(getSim(),mode);close();refresh();update();};
    return btn;
  });
  const hint=el('small','apHint',menu);
  function close(){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}
  trigger.setAttribute('aria-controls',menu.id);
  trigger.onclick=()=>{
    if(!menu.hidden){close();return;}
    trigger.setAttribute('aria-expanded','true');
    menu.hidden=false;update();
  };
  back.onclick=()=>{manualControl(getSim());close();refresh();update();};
  document.addEventListener('pointerdown',e=>{if(!root.contains(e.target))close();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();e.stopPropagation();}},true);
  // Capture all physical controls before their individual listeners commit
  // an order, including a held joystick and touch sliders on the drive panel.
  const takeover=e=>{
    const sim=getSim();
    if((sim?.automatic||sim?.pilotRefusal)&&e.target.closest?.('#drivePanel button,#drivePanel input,#dockDriveOpen,#berth499 button,#berth499 input,.shaftInstruments button,#castOff')){
      manualControl(sim);close();refresh();update();
    }
  };
  for(const event of ['input','click','pointerdown'])document.addEventListener(event,takeover,true);
  const show=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function update(hidden=false){
    const sim=getSim(),s=sim.automatic,refusal=sim.pilotRefusal;
    const options=pilotOptions(sim);
    root.hidden=hidden||!!sim.ended||(!s&&options.length===1);
    if(root.hidden){close();return;}
    root.classList.toggle('hasOrders',!!(s||refusal));
    const caution=tr('試作・実航海不可','Trial · not for navigation');
    show(trigger,s?'AUTO  ·  '+(s.mode==='berth'?tr('接岸','Berth'):s.mode==='avoid'?tr('追従＋回避','Track + avoid'):tr(...names[s.mode]))+'  ▾':tr('自動操舵  ▾','Autopilot  ▾'));
    trigger.setAttribute('aria-pressed',String(!!s));
    back.hidden=readout.hidden=!s&&!refusal;
    show(back,tr('手動へ','Manual'));
    if(!menu.hidden){
      show(title,tr('自動操舵','Autopilot')+'　'+caution);
      buttons.forEach((btn,i)=>{
        const mode=keys[i];
        show(btn,tr(...names[mode]));btn.disabled=!options.includes(mode);
        btn.setAttribute('aria-pressed',String(mode===(s?.mode||'manual')));
      });
      const note=options.includes('berth')?
        tr('港内は仮想岸壁へ。強風時は中止して待機。','Simulated quay. Strong winds interrupt the approach.'):
        options.includes('avoid')?tr('自動接岸は鹿児島本港発の79 m級のみ。','Auto berthing is limited to the 79 m ferry from Kagoshima.'):
        tr('追従試作は浦賀北航・南航、鳥羽〜伊良湖、桜島航路。','Track trials in Uraga N/S, Toba–Irago and Sakurajima.');
      show(hint,note+' '+tr('舵・機関・スラスターの操作で解除。','Steer or use engines or thrusters to take over.'));
    }
    if(!s){
      if(refusal){
        show(back,tr('閉じる','Dismiss'));show(set,tr('自動接岸を見送り・手動','Manual · berth not resumed'));
        show(reason,tr(...refusal.reason));
        show(context,tr('船首 ','Bow ')+metric(refusal.gapBow)+tr('　船尾 ','   Stern ')+metric(refusal.gapStern)+(Number.isFinite(refusal.lateralKnots)?' · '+refusal.lateralKnots.toFixed(2)+' kt':''));
        show(warning,caution);readout.classList.add('conflict');
      }
      return;
    }
    const d=s.danger;
    const target=d&&sim.traffic.find(t=>String(t.id)===d.target);
    const label=target?.sceneType==='roro'?tr('RORO船 ','Ro-ro ')+target.sceneNumber:target?.name?.startsWith('SIM ')?target.name:d?.target;
    show(set,tr('目標 ','Set ')+courseText(s.targetHeading)+'   '+s.targetKnots.toFixed(1)+' kt   WP '+(s.next??'—'));
    show(reason,tr(...s.reason));
    show(context,d?label+' · CPA '+Math.round(d.cpa)+' m / TCPA '+Math.ceil(d.tcpa)+' s':
      s.mode==='berth'?tr('船首 ','Bow ')+metric(s.gapBow)+tr('　船尾 ','   Stern ')+metric(s.gapStern):
      (s.mode==='hold'?'':tr('横偏位 ','XTE ')+metric(s.offset)+'  ·  ')+(s.mode==='avoid'?tr('回避対象なし','No conflict'):tr('回避なし','Avoidance off')));
    readout.classList.toggle('conflict',!!d||s.stage==='wait');
    show(warning,caution+(s.mode==='berth'?tr('　仮想岸壁',' · simulated quay')+
      (Number.isFinite(s.lateralKnots)?'  '+tr('横 ','Lat ')+s.lateralKnots.toFixed(2)+' kt':''):''));
    if(sim.mooring?.work?.pilotSecured&&s.done)show(reason,tr('係留完了・機関停止','All fast · engines stopped'));
  }
  return update;
}
