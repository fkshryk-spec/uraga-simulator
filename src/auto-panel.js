import {setAutomatic,pilotOptions,manualControl} from './auto-steering.js';
import {courseText} from './passage.js';
import {sceneTrafficLabel} from './departure-traffic.js';
const names={
  manual:['手動','Manual'],
  hold:['保針','Hold heading'],
  route:['航路追従','Follow route'],
  avoid:['航路追従＋衝突回避','Follow route + avoid traffic'],
  berth:['桜島港へ自動接岸・係留','Auto berth at Sakurajima']
};
const metric=x=>Number.isFinite(x)?x.toFixed(1)+' m':'—';
const encounters={
  'head-on':['行き会い','Head-on'],
  'route-crossing':['航路横断','Crossing fairway'],
  crossing:['横切り','Crossing'],
  overtaking:['追越し','Overtaking'],
  overtaken:['被追越し','Being overtaken'],
  stationary:['停止船','Stopped vessel']
};
const roles={
  'give-way':['自船避航','Give way'],
  'stand-on':['保持','Stand on'],
  assist:['協力動作','Assist']
};
// Describe the commanded change from the original leg, not the current
// rudder angle or instantaneous heading error while the ship is turning.
export function contactReadout(sim,d,tr){
  const t=sim.traffic?.find(v=>String(v.id)===d.target);
  const label=t?.sceneType?sceneTrafficLabel(t,tr):t?.name?.startsWith('SIM ')?t.name:d.target;
  const side=d.kind==='crossing'&&d.side;
  const kind=side==='starboard'?tr('右舷横切り','Starboard crossing'):
    side==='port'?tr('左舷横切り','Port crossing'):tr(...(encounters[d.kind]??['他船','Traffic']));
  const role=roles[d.role];
  const encounter=[label,d.type==='giant'&&tr('巨大船','Large ship'),kind,role&&tr(...role)].filter(Boolean).join(' · ');
  // Zero is a valid CPA. Do not turn a missing prediction, opening range
  // or zero relative speed into a zero-second collision warning.
  const state={opening:['離反中','Opening'],parallel:['相対停止','No relative motion'],missing:['欠測','Unavailable']}[d.motion];
  const prediction=state?'CPA — / TCPA — · '+tr(...state):
    'CPA '+(Number.isFinite(d.cpa)?Math.round(d.cpa)+' m':'—')+' / TCPA '+(Number.isFinite(d.tcpa)?Math.ceil(d.tcpa)+' s':'—');
  const deg=Number.isFinite(d.turn)?Math.round(d.turn):null;
  const turn=deg>0?tr('右転 ','Starboard '):deg<0?tr('左転 ','Port '):tr('変針 ','Turn ');
  const reduction=Number.isFinite(d.reduction)?d.reduction.toFixed(1)+' kt':'—';
  const order=tr('指令　','Order · ')+turn+(deg!=null?Math.abs(deg)+'°':'—')+tr(' · 減速 ',' · Speed cut ')+reduction;
  return {encounter,prediction,order,reason:tr(...d.reason)};
}
// Keep unavailable course guidance beside the two greyed-out options,
// including on touch screens where disabled buttons cannot show tooltips.
export function courseHint(sim,options,tr){
  if(options.includes('route')){
    if(sim.west)return sim.west.route.sakura?
      tr('桜島航路を追従。自動接岸は鹿児島本港発の79 m級のみ。','Sakurajima crossing. Auto berth requires the 79 m ferry from Kagoshima.'):
      tr('鳥羽〜伊良湖を追従。港内の目標点まで。','Toba–Irago to the harbour waypoint.');
    if(sim.trip?.foilWest)return tr('浦賀水道航路の西側を追従します（推定）。','Simulated track west of the Uraga fairway.');
    if(sim.trip?.pilotApproach)return tr('水先人乗船地点から南口を経て北口まで追従します。','Northbound from the pilot station via the south entrance to the north exit.');
    if(sim.mode==='inbound'&&!sim.trip?.entered)return tr('E線から浦賀南口を経て北口まで追従します。','Follow from Line E through Uraga to the north exit.');
    return sim.mode==='south'||sim.mode==='outbound'?
      tr('浦賀南航。南口から先もE線まで追従します。','Southbound via the south entrance to Line E.'):
      tr('浦賀北航。北口まで追従します。','Northbound to the north exit of Uraga.');
  }
  if(sim.mooring)return tr('係留中は航路追従できません。','Route following is unavailable while moored.');
  if(sim.own.docking)return tr('航路追従には離着岸操作を終了してください。','Exit docking controls to use route following.');
  if(sim.own.throttle<0)return tr('後進指令中は航路追従できません。','Route following is unavailable with astern orders.');
  if(sim.freeSailing||sim.mode==='free')return tr('自由航行では追従できません。出航地図で航路を選んでください。','Free sailing has no track. Select a supported route on the departure map.');
  if(sim.trip?.yokoLeaving||sim.trip?.yokoExit||sim.mode==='yokosuka')return tr('横須賀方面への離脱は追従対象外です。','The Yokosuka exit is outside the supported track.');
  if(sim.mode==='harumiRun')return tr('晴海行きは追従対象外です。出航地図で「浦賀水道・北航」を選んでください。','The Harumi trip is not supported. Choose Uraga northbound on the departure map.');
  return tr('このコース・区間は追従対象外です。浦賀北航・南航、鳥羽〜伊良湖、桜島航路で使えます。','No track here. Choose Uraga N/S, Toba–Irago or Sakurajima.');
}
export function autoPanel(getSim,tr,refresh){
  const el=(tag,id,parent)=>{
    const node=document.createElement(tag);node.id=id;parent.append(node);return node;
  };
  const root=el('div','apControl',document.getElementById('spanStack'));
  const bar=el('div','apBar',root),trigger=el('button','apToggle',bar);
  const back=el('button','apManual',bar),readout=el('div','apData',root);
  // Passage pilots are independent of the local autopilot. Delegate to
  // the existing track command so taking over also resets acceleration.
  const oceanBack=el('button','apOceanManual',bar);
  oceanBack.type='button';oceanBack.hidden=true;
  oceanBack.onclick=()=>{
    const sim=getSim();
    if(!sim.ocean?.pilot||sim.ended)return;
    document.getElementById('trackPilot').click();
    close();refresh();update();
  };
  const dismiss=el('button','apDismiss',bar),handover=el('div','apHandover',root);
  handover.setAttribute('role','status');
  const set=el('strong','apOrders',readout),encounter=el('div','apEncounter',readout);
  const context=el('div','apContext',readout),maneuver=el('div','apManeuver',readout);
  const reason=el('div','apReason',readout),warning=el('small','apWarn',readout);
  const menu=el('div','apMenu',root);menu.hidden=true;
  const title=el('strong','apTitle',menu);
  const keys=Object.keys(names);
  const buttons=keys.map(mode=>{
    const btn=el('button','ap-'+mode,menu);
    btn.onclick=()=>{setAutomatic(getSim(),mode);close();refresh();update();};
    return btn;
  });
  const hint=el('small','apHint',menu);
  for(const button of buttons){
    if(button.id==='ap-route'||button.id==='ap-avoid')button.setAttribute('aria-describedby',hint.id);
  }
  menu.insertBefore(hint,buttons.at(-1));
  const note=el('small','apHelp',menu);
  function close(){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}
  trigger.setAttribute('aria-controls',menu.id);
  trigger.onclick=()=>{
    if(!menu.hidden){close();return;}
    trigger.setAttribute('aria-expanded','true');
    menu.hidden=false;update();
  };
  back.onclick=()=>{manualControl(getSim());close();refresh();update();};
  // Use elapsed display time so that takeover advice stays readable even
  // at accelerated simulation speed. Never present that snapshot as live.
  let lastNotice,expires=0;
  dismiss.onclick=()=>{expires=0;close();update();};
  document.addEventListener('pointerdown',e=>{if(!root.contains(e.target))close();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();e.stopPropagation();}},true);
  // Capture all physical controls before their individual listeners commit
  // an order, including a held joystick and touch sliders on the drive panel.
  const takeover=e=>{
    const sim=getSim();
    // Returning to the active docking tab does not issue a new order.
    if(sim?.own?.docking&&e.target.closest?.('#dockDriveOpen'))return;
    if((sim?.automatic||sim?.pilotRefusal)&&e.target.closest?.('#drivePanel button,#drivePanel input,#dockDriveOpen,#berth499 button,#berth499 input,.shaftInstruments button,#castOff')){
      manualControl(sim);close();refresh();update();
    }
  };
  for(const event of ['input','click','pointerdown'])document.addEventListener(event,takeover,true);
  const show=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function update(hidden=false){
    const sim=getSim(),s=sim.automatic,refusal=sim.pilotRefusal;
    const options=pilotOptions(sim);
    const notice=sim.pilotNotice;
    if(lastNotice!==notice){
      lastNotice=notice;
      expires=performance.now()+(notice?.danger?9000:2400);
    }
    const takingOver=!!notice&&!s&&!refusal&&performance.now()<expires;
    const following=!!sim.ocean?.pilot;
    root.hidden=hidden||!!sim.ended||(!s&&!takingOver&&!following&&options.length===1);
    oceanBack.hidden=!following;
    if(following)show(oceanBack,tr('航路追従中　手動へ','Tracking · Take over'));
    if(root.hidden){close();return;}
    root.classList.toggle('hasOrders',!!(s||refusal||takingOver));
    const caution=tr('試作・実航海不可','Trial · not for navigation');
    trigger.hidden=!s&&options.length===1;
    handover.hidden=!takingOver;
    dismiss.hidden=!takingOver||!notice.danger;
    if(takingOver){
      show(dismiss,tr('閉じる','Dismiss'));
      const lines=[tr('手動に切り替わりました','Switched to manual')];
      if(notice.danger){
        const info=contactReadout(sim,notice.danger,tr);
        lines.push(tr('解除時の推奨 ','At takeover · suggested ')+courseText(notice.targetHeading)+' · '+notice.targetKnots.toFixed(1)+' kt',
          info.encounter,info.prediction,info.order,info.reason,caution);
      }
      show(handover,lines.join('\n'));
    }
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
      hint.classList.toggle('unavailable',!options.includes('route'));
      show(hint,courseHint(sim,options,tr));
      show(note,(options.includes('berth')?
        tr('仮想岸壁へ。強風時は中止・待機。','Simulated quay. Hold in high wind. '):'')+
        (sim.own.spec.cutter?tr('舵か速力ボタンで手動に戻ります。','Steer or use the speed buttons to take over.'):
          tr('舵・機関・スラスターで手動に戻ります。','Steer or use engines or thrusters to take over.')));
    }
    const d=s?.danger??s?.standOn;
    encounter.hidden=maneuver.hidden=!d;
    readout.classList.toggle('contact',!!d);
    if(!s){
      if(refusal){
        show(back,tr('閉じる','Dismiss'));show(set,tr('自動接岸を見送り・手動','Manual · berth not resumed'));
        show(reason,tr(...refusal.reason));
        show(context,tr('船首 ','Bow ')+metric(refusal.gapBow)+tr('　船尾 ','   Stern ')+metric(refusal.gapStern)+(Number.isFinite(refusal.lateralKnots)?' · '+refusal.lateralKnots.toFixed(2)+' kt':''));
        show(warning,caution);readout.classList.add('conflict');
      }
      return;
    }
    show(set,tr('目標 ','Set ')+courseText(s.targetHeading)+'   '+s.targetKnots.toFixed(1)+' kt   WP '+(s.next??'—'));
    if(d){
      const info=contactReadout(sim,d,tr);
      show(encounter,info.encounter);
      show(context,info.prediction);
      show(maneuver,info.order);
      show(reason,s.hold?tr(...s.reason):info.reason);
    }else{
      show(reason,tr(...s.reason));
      show(context,s.mode==='berth'?tr('船首 ','Bow ')+metric(s.gapBow)+tr('　船尾 ','   Stern ')+metric(s.gapStern):
        (s.mode==='hold'?'':tr('横偏位 ','XTE ')+metric(s.offset)+'  ·  ')+(s.mode==='avoid'?tr('回避対象なし','No conflict'):tr('回避なし','Avoidance off')));
    }
    readout.classList.toggle('conflict',!!s.danger||s.stage==='wait');
    show(warning,caution+(s.mode==='berth'?tr('　仮想岸壁',' · simulated quay')+
      (Number.isFinite(s.lateralKnots)?'  '+tr('横 ','Lat ')+s.lateralKnots.toFixed(2)+' kt':''):''));
    if(sim.mooring?.work?.pilotSecured&&s.done)show(reason,tr('係留完了・機関停止','All fast · engines stopped'));
  }
  return update;
}
