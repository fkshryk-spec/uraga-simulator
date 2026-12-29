import {dockingGear,setDocking,dockingOrder,dockingActive,DOCK_ENTRY_KT} from './docking-drive.js';
import {KNOT} from './units.js';

const el=(tag,text)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
};
const set=(node,text)=>{if(node.textContent!==text)node.textContent=text};
export function dockingPanel(getSim,tr,changed){
  const dash=document.getElementById('dash'),open=document.getElementById('dockDriveOpen');
  const panel=el('div');panel.id='drivePanel';panel.hidden=true;dash.append(panel);
  const channels=new Map();
  let mode,config,lang,lastBoat,indicator,rot;
  function send(changes){
    if(!dockingOrder(getSim(),changes))return;
    changed(false);refresh();
  }
  function toggle(on){
    if(!setDocking(getSim(),on)&&dockingActive(getSim())!==on)return;
    changed(true);refresh();
  }
  open.onclick=()=>toggle(true);
  function control(id,name,type,max){
    const row=el('div'),label=el('label',name),bar=el('input'),read=el('output'),zero=el('button','0');
    row.className='driveChannel';row.dataset.control=id;
    const angle=type==='angle',power=type==='power';
    const idref='drive-'+id;
    bar.type='range';bar.id=idref;bar.min=-max;bar.max=max;bar.step=angle?1:5;bar.value=0;
    label.htmlFor=idref;read.setAttribute('for',idref);
    const left=power?tr('後進','Astern'):tr('左','Port'),right=power?tr('前進','Ahead'):tr('右','Stbd');
    const sign=v=>v<0?left:v>0?right:'';
    const scale=angle?1:100;
    const format=v=>sign(v)+Math.abs(v)+(angle?'°':'%');
    bar.title=left+'  ←  0  →  '+right;
    bar.oninput=()=>send({[id]:Number(bar.value)/scale});
    zero.type='button';zero.title=name+' '+tr('中立','Neutral');zero.setAttribute('aria-label',zero.title);
    zero.onclick=()=>send({[id]:0});
    row.append(label,bar,read,zero);
    channels.set(id,s=>{
      if(type==='thrust')bar.disabled=!s.gain;
      const order=Math.round(s.order[id]*scale),actual=s.actual[id];
      if(Number(bar.value)!==order)bar.value=order;
      const rpm=id==='pod'?config.podRpm:config.rpm;
      const val=Math.round(actual*(power?rpm:scale));
      const measured=power?sign(val)+Math.abs(val)+' rpm':format(val);
      const target=format(order);
      set(read,measured);
      read.dataset.side=val<0?'port':val>0?'starboard':'neutral';
      bar.setAttribute('aria-valuetext',target);
      read.title=tr('指示 ','Set ')+target+' · '+(type==='thrust'?tr('有効横力（推定） ','Effective force (est.) '):tr('実出力 ','Actual '))+measured;
    });
    return row;
  }
  function layout(gear){
    const twin=gear.kind==='twin',pod=gear.kind==='pod';
    const title=el('strong',pod?tr('CRP ポッド','CRP pod'):twin?tr('2軸・2舵','Twin screw'):tr('単軸・単舵','Single screw'));
    const head=el('div'),fields=el('div'),actions=el('div');
    head.className='driveTop';fields.className='driveFields';actions.className='driveActions';
    indicator=el('span');rot=el('span');rot.id='driveRot';
    const done=el('button',tr('通常操船に戻る','Normal helm'));
    done.id='driveExit';done.onclick=()=>toggle(false);
    head.append(title,rot,indicator,done);
    channels.clear();
    const power=(id,name)=>control(id,name,'power',100);
    const rudder=(id,name)=>control(id,name,'angle',gear.maxRudder);
    if(twin)fields.append(power('port',tr('左舷軸','Port')),power('starboard',tr('右舷軸','Stbd')),
      rudder('portRudder',tr('左舷舵','P rudder')),rudder('starboardRudder',tr('右舷舵','S rudder')));
    else if(pod)fields.append(power('main',tr('主軸','Main')),power('pod',tr('ポッド','Pod')),control('podAngle',tr('旋回角','Pod angle'),'angle',180));
    else fields.append(power('main',tr('主軸','Main')),rudder('rudder',tr('舵角','Rudder')));
    fields.append(control('bow',tr('船首スラ','Bow'),'thrust',100));
    if(gear.stern)fields.append(control('stern',tr('船尾スラ','Stern'),'thrust',100));
    const preset=(id,text,values)=>{
      const btn=el('button',text);btn.type='button';btn.id=id;
      btn.onclick=()=>send({...Object.fromEntries([...channels.keys()].map(k=>[k,0])),...values});
      actions.append(btn);
    };
    if(twin){
      preset('driveTurnL',tr('左回頭','Turn L'),{port:-.65,starboard:.65,portRudder:-25,starboardRudder:-25});
      preset('driveTurnR',tr('右回頭','Turn R'),{port:.65,starboard:-.65,portRudder:25,starboardRudder:25});
    }
    if(gear.stern){
      preset('driveCrabL',tr('左へ横移動','Crab L'),{bow:-.65,stern:-.65});
      preset('driveCrabR',tr('右へ横移動','Crab R'),{bow:.65,stern:.65});
    }
    preset('driveStop',tr('全指示を中立','All neutral'),{});
    const note=el('small',tr('回転数・出力は推定','Estimated'));
    actions.append(note);
    panel.replaceChildren(head,fields,actions);
  }
  function refresh(){
    const sim=getSim(),b=sim.own;
    const active=dockingActive(sim),same=b===lastBoat&&lang===tr('日','en');
    if(!same){
      config=dockingGear(b.spec);lang=tr('日','en');lastBoat=b;mode=null;
      open.hidden=!config;
    }
    if(panel.hidden===active){
      panel.hidden=!active;dash.classList.toggle('driving',active);
    }
    if(!config)return;
    const knots=Math.abs(b.speed/KNOT);
    if(!active){
      const blocked=!!(sim.ended||sim.anchor||sim.west?.lock||knots>DOCK_ENTRY_KT);
      if(open.disabled!==blocked)open.disabled=blocked;
      set(open,knots>6?tr('離着岸 ≤6 kt','Dock ≤6 kt'):tr('離着岸','Dock'));
      open.title=tr('6 kt以下で個別推進・スラスター操作','Individual propulsion and thrusters at 6 kt or less');
      return;
    }
    if(mode!==config.kind){layout(config);mode=config.kind;}
    for(const draw of channels.values())draw(b.docking);
    const {gain,yawGain,depthRatio}=b.docking;
    if(config.stern)document.getElementById('driveCrabL').disabled=document.getElementById('driveCrabR').disabled=!gain;
    const rate=b.yawRate*180/Math.PI*60;
    set(rot,'ROT '+(Math.abs(rate)<.05?'':rate<0?'L ':'R ')+Math.abs(rate).toFixed(1)+'°/min');
    set(indicator,tr('スラスター 横力 ','Jet force ')+Math.round(gain*100)+'%'+tr('・回頭 ',' · yaw ')+Math.round(yawGain*100)+'%');
    indicator.title=tr('停止・深水時に対する推定値。','Estimated relative to rest in deep water. ')+
      (depthRatio==null?tr('水深不明。対水速力のみ反映','Depth unknown. Speed through water only.'):
        tr('水深 / 喫水 ','Depth / draft ')+depthRatio.toFixed(2));
    indicator.classList.toggle('noThruster',gain<=.5||yawGain<=.5);
  }
  return {refresh,stop:()=>send(Object.fromEntries([...channels.keys()].map(k=>[k,0])))};
}
