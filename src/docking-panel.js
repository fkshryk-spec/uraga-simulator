import {toggleDps,dockingGear,setDocking,dockingOrder,dockingActive,rudderPreset,DOCK_ENTRY_KT} from './docking-drive.js';
import {shaftState,shaftBrake} from './shaft-flow.js';
import {shaftReadout} from './shaft-readout.js';
import {KNOT} from './units.js';
import {ferryCpp} from './ferry-cpp.js';

const el=(tag,text)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
};
const set=(node,text)=>{if(node.textContent!==text)node.textContent=text};
export function dockingPanel(getSim,tr,changed,modeChanged=()=>{}){
  const dash=document.getElementById('dash'),open=document.getElementById('dockDriveOpen');
  const quick=document.getElementById('quickThruster');
  const panel=el('div');panel.id='drivePanel';panel.hidden=true;dash.append(panel);
  const locks=el('div');locks.className='shaftInstruments';locks.hidden=true;
  document.getElementById('instrumentPanel').querySelector('#graphicsInfo').before(locks);
  const shaftControls=['port','starboard'].map(key=>{
    const btn=el('button');btn.type='button';locks.append(btn);
    btn.onclick=()=>{shaftBrake(getSim().own,key);refresh();};
    return [btn,key];
  });
  const hint=el('small');locks.append(hint);
  const channels=new Map(),helmButtons=new Map();
  let mode,config,lang,lastBoat,indicator,rot,water;
  function send(changes){
    if(!dockingOrder(getSim(),changes))return;
    changed(false);refresh();
  }
  function toggle(on){
    if(!setDocking(getSim(),on)&&dockingActive(getSim())!==on)return;
    changed(true);refresh();
  }
  open.onclick=()=>{
    if(dockingActive(getSim())&&quick)quick.click();
    else toggle(true);
  };
  function control(id,name,type,max){
    const row=el('div'),label=el('label',name),bar=el('input'),read=el('output'),zero=el('button','0');
    row.className='driveChannel';row.dataset.control=id;
    const angle=type==='angle',power=type==='power',twin=config.kind==='twin';
    const jet=config.kind==='jet',paired=twin||config.kind==='electric'||jet;
    const pitch=power&&config.pitch==='CPP';
    const singleJet=type==='thrust'&&!paired;
    if(singleJet)row.className+=' jetSingle';
    const targetText=el('span'),spin=el('span');
    if(twin&&power){
      spin.className='driveSpin';spin.setAttribute('role','img');label.append(spin);
    }
    const split=power&&(twin||config.kind==='electric'||config.kind==='pod');
    const idref='drive-'+id;
    bar.type='range';bar.id=idref;bar.min=-max;bar.max=max;bar.step=1;bar.value=0;
    label.htmlFor=idref;read.setAttribute('for',idref);
    const left=power?tr('後進','Astern'):tr('左','Port'),right=power?tr('前進','Ahead'):tr('右','Stbd');
    const sign=v=>v<0?left:v>0?right:'';
    const short=v=>!v?'':power?(v<0?tr('後','Ast'):tr('前','Fwd')):v<0?tr('左','P'):tr('右','S');
    const scale=angle?1:100;
    const format=v=>sign(v)+Math.abs(v)+(angle?'°':'%');
    bar.title=left+'  ←  0  →  '+right;
    bar.oninput=()=>send({[id]:Number(bar.value)/scale});
    zero.type='button';zero.title=name+' '+tr('中立','Neutral');zero.setAttribute('aria-label',zero.title);
    zero.onclick=()=>send({[id]:0});
    row.append(label,bar);
    const rpmText=el('span'),forceText=el('span');
    if(split){
      row.className+=' splitShaft';
      const summary=el('div');summary.className='shaftSummary';
      const metrics=[
        [tr('指令','Order'),targetText],[tr('ピッチ','Pitch'),read],
        [tr('軸回転','Shaft'),rpmText],[tr('推力','Thrust'),forceText]
      ];
      for(const [text,value] of metrics){
        const field=el('span');field.append(el('small',text),value);summary.append(field);
      }
      summary.id='shaft-'+id;
      bar.setAttribute('aria-describedby',summary.id);
      row.append(zero,summary);
    }else if(paired||singleJet){
      targetText.className='driveCmd';
      const arrow=el('span','→');arrow.className='driveArrow';arrow.setAttribute('aria-hidden','true');
      row.append(targetText,arrow);
    }
    if(!split)row.append(read,zero);
    channels.set(id,s=>{
      if(type==='thrust')bar.disabled=!s.gain;
      const order=Math.round(s.order[id]*scale),actual=s.actual[id];
      if(Number(bar.value)!==order)bar.value=order;
      const rpm=id==='pod'?config.podRpm:config.rpm;
      const useRpm=power&&!pitch&&!jet;
      const val=Math.round(actual*(useRpm?rpm:scale));
      const measured=paired||singleJet?short(val)+Math.abs(val)+(useRpm?' rpm':angle?'°':'%'):
        useRpm?sign(val)+Math.abs(val)+' rpm':format(val);
      const target=format(order);
      if(split){
        const axis=shaftReadout(getSim().own,id),rpm=Math.round(axis.rpm);
        const signed=v=>(v>0?'+':'')+v+'%';
        const force=Math.round(axis.thrust*100);
        bar.disabled=axis.locked;
        set(targetText,short(order)+Math.abs(order)+'%');
        set(rpmText,rpm+' rpm');
        set(forceText,signed(force));
        forceText.dataset.side=force<0?'port':force>0?'starboard':'neutral';
        if(twin&&power){
          // A CPP reverses blade pitch while keeping its rotation. The FPP
          // changes direction with actual shaft RPM, not with the command.
          const aheadCW=(id==='port')===(config.rotation==='inward');
          const clockwise=rpm<0?!aheadCW:aheadCW;
          const stopped=!rpm;
          const turn=stopped?'idle':clockwise?'cw':'ccw';
          if(spin.dataset.turn!==turn){
            spin.dataset.turn=turn;
            spin.title=tr('船尾から見て','Viewed from astern · ')+(stopped?tr('停止','Stopped'):clockwise?tr('右回り','Clockwise'):tr('左回り','Counterclockwise'));
            spin.setAttribute('aria-label',spin.title);
          }
        }
      }else if(paired||singleJet)set(targetText,short(order)+Math.abs(order)+(angle?'°':'%'));
      set(read,split?(pitch?(val>0?'+':'')+val+'%':tr('固定','Fixed')):measured);
      read.dataset.side=split&&!pitch?'neutral':val<0?'port':val>0?'starboard':'neutral';
      bar.setAttribute('aria-valuetext',target);
      read.title=(pitch?tr('翼角指示 ','Pitch order '):tr('指示 ','Set '))+target+' · '+
        (type==='thrust'?tr('有効横力（推定） ','Effective force (est.) '):pitch?tr('実翼角比（推定） ','Actual pitch (est.) '):
          angle?tr('実角度 ','Actual angle '):tr('回転数（推定） ','Speed (est.) '))+measured;
    });
    return row;
  }
  function layout(gear){
    const twin=gear.kind==='twin',pod=gear.kind==='pod',electric=gear.kind==='electric';
    const rotation=gear.rotation==='inward'?tr('内回り','Inward'):tr('外回り','Outward');
    const jet=gear.kind==='jet';
    const title=el('strong',gear.jetGroups?tr('水噴射・左右2群（推定）','Port / stbd jet groups (est.)'):jet?tr('双ウォータージェット','Twin waterjets'):electric?tr('電気推進・双ポッド','Twin electric pods'):
      gear.linked?tr('2軸・連動舵 ','Twin · common helm ')+gear.pitch:
      pod?tr('CRP ポッド','CRP pod'):twin?tr('2軸2舵 ','Twin ')+gear.pitch+' · '+rotation:tr('単軸・単舵 ','Single ')+gear.pitch);
    panel.classList.toggle('driveTwin',twin||electric||jet);
    const head=el('div'),fields=el('div'),actions=el('div');
    head.className='driveTop';fields.className='driveFields';actions.className='driveActions';
    indicator=el('span');rot=el('span');rot.id='driveRot';
    const done=el('button',tr('通常操船に戻る','Normal helm'));
    done.id='driveExit';done.onclick=()=>toggle(false);
    head.append(title,rot,indicator,done);
    channels.clear();helmButtons.clear();
    const power=(id,name)=>control(id,name,'power',100);
    const rudder=(id,name)=>control(id,name,'angle',gear.maxRudder);
    if(twin)fields.append(power('port',tr('左主機','Port')),power('starboard',tr('右主機','Stbd')),
      rudder('portRudder',tr('左舷舵','P rudder')),rudder('starboardRudder',tr('右舷舵','S rudder')));
    else if(jet)fields.append(power('port',tr('左推力','P jet')),power('starboard',tr('右推力','S jet')),rudder('rudder',tr('偏向角','Nozzle')));
    else if(electric)fields.append(power('port',tr('左ポッド','P pod')),power('starboard',tr('右ポッド','S pod')),
      control('portPodAngle',tr('左旋回角','P angle'),'angle',180),control('starboardPodAngle',tr('右旋回角','S angle'),'angle',180));
    else if(pod)fields.append(power('main',tr('主軸','Main')),power('pod',tr('ポッド','Pod')),control('podAngle',tr('旋回角','Pod angle'),'angle',180));
    else fields.append(power('main',gear.pitch==='CPP'?tr('翼角比','Pitch'):tr('主軸','Main')),rudder('rudder',tr('舵角','Rudder')));
    for(const id of ['bow','stern']){
      const name=id==='bow'?tr('船首スラ','Bow'):tr('船尾スラ','Stern');
      if(gear[id])fields.append(control(id,name,'thrust',100));
      else if(twin||electric){
        const empty=el('span',name+tr('　装備なし',' · Not fitted'));
        empty.className='driveAbsent';fields.append(empty);
      }
    }
    const preset=(id,text,values)=>{
      const btn=el('button',text);btn.type='button';btn.id=id;
      btn.onclick=()=>send(values);
      actions.append(btn);
    };
    if(twin){
      preset('driveTurnL',tr('左回頭','Turn L'),{port:-.65,starboard:.65,portRudder:-25,starboardRudder:-25});
      preset('driveTurnR',tr('右回頭','Turn R'),{port:.65,starboard:-.65,portRudder:25,starboardRudder:25});
    }
    if(gear.bow&&gear.stern){
      preset('driveCrabL',tr('左へ横移動','Crab L'),{bow:-.65,stern:-.65});
      preset('driveCrabR',tr('右へ横移動','Crab R'),{bow:.65,stern:.65});
    }
    preset('driveStop',tr('全指示を中立','All neutral'),Object.fromEntries([...channels.keys()].map(k=>[k,0])));
    if(gear.dpsCapable){
      const button=el('button','DPS');button.id='driveDps';
      button.onclick=()=>{toggleDps(getSim());refresh();};
      actions.prepend(button);
    }
    if(twin||electric||pod){
      const hint=el('div',tr('← 後進　0　前進 →　｜　各軸の応答・推力は推定','← Astern  0  Ahead → · Estimated response & thrust'));
      hint.className='shaftHint';fields.prepend(hint);
    }
    if(jet)actions.prepend(el('small',tr('推力・偏向角　指示 → 実応答（推定）','Thrust & nozzle · Order → actual (est.)')));
    else if(electric)actions.prepend(el('small',tr('左右独立 ±180°　指示 → 実応答（推定）','Independent ±180° · Order → actual (est.)')));
    else if(!twin)actions.append(el('small',gear.pitch==='CPP'?tr('翼角比・出力は推定','Estimated pitch & output'):tr('回転数・出力は推定','Estimated')));
    panel.replaceChildren(head,fields,actions);
    water=el('div');water.id='driveWater';
    if(gear.bow||gear.stern)actions.before(water);
    if(gear.brakes){
      const row=el('div');row.className='driveRudders';fields.before(row);
      for(const key of ['port','starboard']){
        const button=el('button');button.type='button';button.id='lock'+key;
        button.onclick=()=>{shaftBrake(getSim().own,key);refresh();};
        row.append(button);
      }
      row.append(el('small',tr('軸固定 · 中立・翼角0・75 rpm未満／推定上限12 kt　▸ 後流','Lock shaft · idle, zero pitch, <75 rpm · est. ≤12 kt · ▸ flow')));
    }
    if(twin&&!gear.linked){
      const selection=el('div');selection.className='driveRudders';
      for(const [id,text,mode] of [['driveV',tr('V舵','V'),'v'],['driveOpen',tr('八の字舵','Open V'),'open'],['driveParallel',tr('平行舵 0°','Parallel 0°'),'parallel']]){
        const btn=el('button',text);btn.type='button';btn.id=id;
        btn.onclick=()=>{if(rudderPreset(getSim(),mode)){changed(false);refresh();}};
        helmButtons.set(mode,btn);selection.append(btn);
      }
      selection.append(el('small',(gear.pitch==='CPP'?tr('主機は翼角比','Engine pitch'):tr('主機は軸回転数','Shaft rpm'))+
        tr('　指示 → 実応答（推定）',' · Order → actual (est.)')));
      fields.before(selection);
    }
  }
  function refresh(){
    const sim=getSim(),b=sim.own;
    const active=dockingActive(sim),same=b===lastBoat&&lang===tr('日','en');
    if(!same){
      config=dockingGear(b.spec);lang=tr('日','en');lastBoat=b;mode=null;
      open.hidden=!config;
      if(quick){
        quick.hidden=!config;
        const shafts=config?.kind==='twin',jets=config?.bow||config?.stern;
        set(quick,shafts?(jets?tr('左右軸・スラ','Shafts / Jets'):tr('左右軸','Shafts')):
          jets?tr('スラスター','Thrusters'):tr('離着岸','Dock'));
      }
    }
    if(panel.hidden===active){
      panel.hidden=!active;dash.classList.toggle('driving',active);
      dash.classList.remove('showOrders');
      modeChanged();
    }
    locks.hidden=!config?.brakes;
    if(config?.brakes){
      set(hint,tr('軸ブレーキ · 中立・翼角0・75 rpm未満、上限12 kt（推定）','Shaft brake · idle, zero pitch, <75 rpm and ≤12 kt (est.)'));
      for(const [button,key] of shaftControls){
        const x=shaftState(b,key);button.disabled=!x.can;
        set(button,(key==='port'?tr('左舷 ','Port '):tr('右舷 ','Stbd '))+Math.round(100*x.pitch)+'% · '+Math.round(x.rpm)+' rpm · '+
          (x.locked?tr('固定中／解除','Locked / release'):x.free?tr('空転／固定','Free / lock'):tr('駆動','Driving'))+
          ' '+ '▸'.repeat(Math.min(5,Math.floor((b[key+'Flow']||0)/1.8))));
      }
    }
    if(!config)return;
    const knots=Math.abs(b.speed/KNOT);
    if(!active){
      const blocked=!!(sim.ended||sim.atPark||sim.anchor||sim.west?.lock||knots>DOCK_ENTRY_KT);
      if(open.disabled!==blocked)open.disabled=blocked;
      set(open,knots>6?tr('離着岸 ≤6 kt','Dock ≤6 kt'):tr('離着岸','Dock'));
      open.title=config.bow||config.stern?tr('6 kt以下で個別推進・スラスター操作','Individual propulsion and thrusters at 6 kt or less'):
        tr('6 kt以下で左右主機と連動舵を操作','Independent shafts and linked rudders at 6 kt or less');
      if(quick){
        if(quick.disabled!==blocked)quick.disabled=blocked;
        if(quick.title!==open.title)quick.title=open.title;
        quick.classList.toggle('speedLocked',knots>DOCK_ENTRY_KT);
      }
      return;
    }
    if(quick){quick.disabled=false;quick.classList.remove('speedLocked');}
    if(mode!==config.kind){layout(config);mode=config.kind;}
    for(const draw of channels.values())draw(b.docking);
    if(config.brakes)for(const key of ['port','starboard']){
      const x=shaftState(b,key),button=document.getElementById('lock'+key);
      button.disabled=!x.can;button.setAttribute('aria-pressed',String(x.locked));
      set(button,(key==='port'?'P ':'S ')+Math.round(100*x.pitch)+'% '+Math.round(x.rpm)+' rpm '+
        (x.locked?tr('固定・解除','Locked · release'):x.free?tr('空転・固定','Free · lock'):tr('駆動','Drive'))+
        ' '+ '▸'.repeat(Math.min(4,Math.ceil((b[key+'Flow']||0)/1.5))));
    }
    if(config.dpsCapable){
      const button=document.getElementById('driveDps'),p=b.docking.target;
      button.disabled=!p&&(knots>1||!!sim.mooring);button.setAttribute('aria-pressed',String(!!p));
      set(button,p?'DPS '+Math.hypot(b.x-p.x,b.z-p.z).toFixed(1)+' m · '+tr('解除','Off'):tr('DPS 船位保持 ≤1 kt','DPS hold ≤1 kt'));
    }
    const {gain,yawGain,depthRatio,order}=b.docking;
    if(config.bow&&config.stern)document.getElementById('driveCrabL').disabled=document.getElementById('driveCrabR').disabled=!gain;
    if(helmButtons.size){
      const a=Math.min(35,config.maxRudder);
      for(const [mode,btn] of helmButtons){
        const port=mode==='parallel'?0:mode==='v'?a:-a;
        const pressed=String(order.portRudder===port&&order.starboardRudder===-port);
        if(btn.getAttribute('aria-pressed')!==pressed)btn.setAttribute('aria-pressed',pressed);
      }
    }
    const rate=b.yawRate*180/Math.PI*60;
    set(rot,'ROT '+(Math.abs(rate)<.05?'':rate<0?'L ':'R ')+Math.abs(rate).toFixed(1)+'°/min');
    if(!config.bow&&!config.stern){indicator.hidden=true;return;}
    set(indicator,tr('スラ横力 ','Jet force ')+Math.round(gain*100)+'%'+tr('・回頭 ',' · yaw ')+Math.round(yawGain*100)+'%');
    indicator.title=tr('停止・深水時に対する推定値。','Estimated relative to rest in deep water. ')+
      (depthRatio==null?tr('水深不明。対水速力のみ反映','Depth unknown. Speed through water only.'):
        tr('水深 / 喫水 ','Depth / draft ')+depthRatio.toFixed(2));
    indicator.classList.toggle('noThruster',gain<=.5||yawGain<=.5);
    const depth=depthRatio==null?null:depthRatio*(sim.draft??b.spec.draft);
    const face=sim.berthFace,contact=sim.berthing?.contactUntil>sim.time;
    const reason=[];
    if(knots>.02)reason.push(tr('船速','speed'));
    if(depthRatio!=null&&depthRatio<6)reason.push(tr('浅水','shoal'));
    const info=[
      tr('スラ指令→実効（推定）','Jet order → force (est.)'),
      tr('対水 ','STW ')+knots.toFixed(2)+' kt',
      depth==null?tr('水深未確認','Depth unknown'):tr('水深推定 ','Depth est. ')+depth.toFixed(1)+' m',
      tr('岸壁 ','Quay ')+(face?face.gap.toFixed(2)+' m':'—')
    ];
    if(reason.length)info.push(tr('低下 ','Loss ')+reason.join('+'));
    if(sim.mooring)info.push(tr('係留中','Moored'));
    else if(contact&&ferryCpp(b.spec)){
      info.push(tr('防舷材に接触','Pad contact'));
      if(sim.berthing.pushStart!=null)info.push(tr('自動係留まで ','Auto lines in ')+
        Math.max(0,Math.ceil(11.5-sim.time+sim.berthing.pushStart))+tr('秒',' s'));
    }
    set(water,info.join(' · '));
  }
  return {refresh,stop:()=>send(Object.fromEntries([...channels.keys()].map(k=>[k,0])))};
}
