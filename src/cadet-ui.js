import {mountVectors} from './rig-instruments.js';
import {rigVectors} from './rig-vectors.js';
import {editRig} from './wind-rig.js';

// The sail bar shares a row with the autopilot. A separate fallback is used
// when a course has no autopilot menu. Never change the dashboard controls.
export function cadetPanel(getSim,isEnglish,bridge){
  const find=id=>document.getElementById(id);
  const solo=document.createElement('div');
  solo.id='rigSolo';
  const toggle=document.createElement('button');
  toggle.id='rigToggle';toggle.type='button';toggle.hidden=true;
  toggle.setAttribute('aria-controls','rigSheet');toggle.setAttribute('aria-expanded','false');
  solo.append(toggle);
  const panel=document.createElement('section');
  panel.id='rigSheet';panel.hidden=solo.hidden=true;
  panel.setAttribute('aria-labelledby','rigHeading');
  document.body.append(solo,panel);
  const message=document.createElement('aside');
  message.id='cutterAdvice';message.hidden=true;message.setAttribute('role','status');document.body.append(message);
  let vectors,open=false,language=null,ship=null,hidden=true,needsLayout=true;
  const tr=(ja,en)=>language?en:ja;
  function show(node,t){if(node.textContent!==t)node.textContent=t;}
  function bind(){
    panel.classList.toggle('cutterRig',!!ship?.spec?.cutter);
    const button=(id,ja,en)=>'<button type="button" id="rig'+id+'">'+tr(ja,en)+'</button>';
    const select=(id,ja,en,choices)=>'<label>'+tr(ja,en)+'<select id="rig'+id+'">'+choices.map(([value,j,e])=>'<option value="'+value+'">'+tr(j,e)+'</option>').join('')+'</select></label>';
    panel.innerHTML=`
      <div class="rigTop"><strong id="rigHeading">${tr('帆と風','Sails & wind')}</strong>
        <span id="rigSummary"></span>${button('Close','閉じる','Close')}</div>
      <div class="rigContent">
        <div id="rigStatus" role="status"></div>
        <div class="rigTriple">
          ${select('Mode','推進','Drive',[['steam','機走','Engine'],['sail','帆走','Sail'],['mix','併用','Both']])}
          ${select('Reef','帆の展開','Canvas',[['off','畳帆','Furled'],['auto','自動','Auto'],['low','小','Low'],['half','半帆','Half'],['full','総帆','Full']])}
          ${select('Upwind','風上へ','Upwind',[['tack','間切り','Tack'],['engine','機走','Engine']])}
        </div>
        <div class="rigPair">
          <label>${tr('風向・吹来 °','Wind from °')}<input type="number" inputmode="numeric" min="0" max="359" step="1" id="rigFrom"></label>
          <label>${tr('風速 m/s','Speed m/s')}<input type="number" inputmode="decimal" min="0" max="25" step=".1" id="rigMs"></label>
        </div>
        ${button('Weather','海況の風に戻す','Use weather wind')}
        <div class="rigAngle">
          <label for="rigBrace">${tr('帆桁','Yards')} <b id="rigAngle"></b></label>
          <input id="rigBrace" type="range" min="-65" max="65" step="1">
          ${button('Auto','自動','Auto')}
        </div>
        <div class="rigTriple">${button('Tack','上手回し','Tack')}${button('Wear','下手回し・ジャイブ','Wear / gybe')}${button('Cancel','中止','Cancel')}</div>
        <div class="rigTriple" id="rigViews">${button('Wheel','船尾舵輪','Wheel')}${button('Windward','風上側','Windward')}${button('Bridge','船橋','Bridge')}</div>
      </div>`;
    if(ship?.spec.cutter){
      find('rigMode').options[0].textContent=tr('櫂走','Oars');
      find('rigMode').options[2].remove();
      find('rigUpwind').options[1].textContent=tr('櫂','Oars');
      find('rigWheel').textContent=tr('艇尾','Stern');
      find('rigBridge').textContent=tr('艇内','On board');
      find('rigBrace').previousElementSibling.firstChild.textContent=tr('帆角 ','Sail ');
    }
    vectors=mountVectors(panel.querySelector('.rigContent'),language);
    panel.querySelector('.rigTriple').after(find('rigVectorBox'));
    find('rigClose').onclick=()=>expand(false);
    for(const k of ['Mode','Reef','Upwind']){
      const property=k.toLowerCase(),el=find('rig'+k);
      el.onchange=()=>set({[property]:el.value});
    }
    for(const id of ['From','Ms']){
      const el=find('rig'+id);
      el.onchange=()=>{
        const n=el.valueAsNumber;
        if(!Number.isFinite(n)){el.value=getSim()?.own?.rig?.[id.toLowerCase()]??'';return;}
        const val=id==='From'?((Math.round(n)%360)+360)%360:Math.min(25,Math.max(0,Math.round(10*n)/10));
        el.value=val;set({[id.toLowerCase()]:val});
      };
      el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur();}};
    }
    find('rigWeather').onclick=()=>set({userWind:false});
    find('rigBrace').oninput=e=>set({brace:e.target.valueAsNumber});
    find('rigAuto').onclick=()=>{
      const r=getSim()?.own?.rig;
      if(r)set({brace:r.brace==='auto'?Math.round(r.yard||0):'auto'});
    };
    for(const [id,maneuver] of [['Tack','tack'],['Wear','wear'],['Cancel','']]){
      find('rig'+id).onclick=()=>set({maneuver});
    }
    for(const [id,where] of [['Wheel','wheel'],['Windward','windward'],['Bridge','']]){
      find('rig'+id).onclick=()=>{
        const b=getSim()?.own;
        if(!b||b!==ship)return;
        b.sailView=where;bridge();expand(false);
      };
    }
  }
  function set(patch){
    const s=getSim(),r=s?.own?.rig;
    if(!open||s?.own!==ship||!r)return;
    if(r.inPort&&((patch.mode&&patch.mode!=='steam')||(patch.reef&&patch.reef!=='off')||patch.maneuver))return;
    editRig(s,patch);update(hidden);
  }
  // Resize only when visible controls or screen dimensions change.
  const measure=()=>{needsLayout=true;};
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
  function expand(next){
    open=next;
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    observer?.disconnect();
    if(next){
      const ap=find('apMenu');
      if(ap&&!ap.hidden)find('apToggle')?.click();
      for(const el of [toggle,find('apControl'),find('dash'),find('seaTools'),find('spanWarning')])if(el)observer?.observe(el);
      needsLayout=true;update(hidden);
    }else if(toggle.textContent.endsWith('▴'))toggle.textContent=toggle.textContent.slice(0,-1)+'▾';
  }
  function layout(){
    const box=e=>e?.getBoundingClientRect();
    const rect=box(toggle),ap=box(find('apControl'));
    const top=Math.ceil(Math.max(rect.bottom,ap?.bottom||0,box(find('spanWarning'))?.bottom||0))+5;
    // Keep the centre clear so the rig and the boat stay in sight together.
    const dock=innerWidth>=920;
    const width=dock?Math.min(352,Math.max(300,Math.floor(innerWidth*.272))):Math.min(352,innerWidth-16);
    const left=dock?innerWidth-width-12:Math.max(8,Math.min(innerWidth-width-8,innerWidth/2-width/2));
    let bottom=innerHeight-7;
    for(const el of [find('dash'),find('seaTools'),find('bridgeReadout'),find('drivePanel')]){
      const r=box(el);
      if(r&&r.height&&r.top>top&&r.left<left+width&&r.right>left)bottom=Math.min(bottom,r.top-5);
    }
    panel.style.width=width+'px';panel.style.left=left+'px';
    panel.style.top=top+'px';
    panel.style.maxHeight=Math.max(88,bottom-top)+'px';
    needsLayout=false;
  }
  toggle.onclick=()=>expand(!open);
  window.addEventListener('resize',measure);
  document.addEventListener('pointerdown',e=>{if(open&&!panel.contains(e.target)&&!toggle.contains(e.target))expand(false);},true);
  document.addEventListener('keydown',e=>{
    if(open&&e.key==='Escape'){expand(false);toggle.focus({preventScroll:true});e.stopPropagation();}
  },true);
  panel.addEventListener('keydown',e=>e.stopPropagation());
  function update(hide=false){
    hidden=hide;
    const sim=getSim(),b=sim?.own,r=b?.rig;
    const active=!hide&&!sim?.ended&&!sim?.cover&&r&&(b.spec?.squareRig||sim.bakumatsu);
    const incursion=!!b?.spec?.cutter&&sim.zone?.id==='uraga';
    message.hidden=!incursion||hide||!!sim?.ended;
    if(!message.hidden)show(message,isEnglish()?'Uraga traffic route · Return outside the route. Training limit.':'浦賀水道航路内です。航路外の練習水域へ戻ってください。');
    if(!active){
      if(open)expand(false);
      if(!toggle.hidden)toggle.hidden=true;
      if(!solo.hidden)solo.hidden=true;
      ship=null;return;
    }
    if(ship!==b){if(open)expand(false);ship=b;language=null;}
    const en=!!isEnglish();
    if(language!==en){language=en;bind();needsLayout=true;}
    const ap=find('apControl'),bar=ap&&!ap.hidden?find('apBar'):null;
    const holder=bar||solo;
    if(toggle.parentNode!==holder){holder.append(toggle);needsLayout=true;}
    if(solo.hidden!==!!bar)solo.hidden=!!bar;
    if(toggle.hidden)toggle.hidden=false;
    const percent=Math.round(100*Math.max(0,Math.min(1,r.canvas||0)));
    const angle=Math.round(r.yard||0);
    const going=r.maneuver;
    const summary=r.inPort?tr('畳帆','Furled'):going==='failed'?tr('転回失敗','Failed'):going==='tack'?tr('上手回し','Tacking'):going==='wear'?tr('下手回し','Wearing'):percent+'%';
    const sailing=b.spec.cutter&&r.mode==='sail'&&!r.assist&&!r.inPort;
    const speed=(b.speed/.514444).toFixed(1)+' kt';
    const wind=Math.round(r.from||0)+'° '+Number(r.ms||0).toFixed(1)+' m/s';
    const leeway=(sailing?rigVectors(sim)?.leeway.mag??0:0).toFixed(2)+' m/s';
    const rowLabel=b.spec.cutter&&r.assist?tr('櫂で補助','Oar assist'):
      b.spec.cutter&&r.mode==='steam'?tr('櫂・帆','Oars / sail'):tr('帆 ','Sail ')+summary;
    const reading=sailing&&!open&&innerWidth>=920?tr('帆走 ','Sail ')+summary+' · '+speed+' · '+tr('風 ','Wind ')+wind+' · '+tr('横流れ ','Leeway ')+leeway:rowLabel;
    show(toggle,reading+(open?' ▴':' ▾'));
    if(!open)return;
    vectors(sim);
    const signed=angle>0?'+'+angle+'°':angle+'°';
    const tack=r.tack>0?tr('左舷','PORT'):r.tack<0?tr('右舷','STBD'):'';
    const crew=b.spec.model==='pinnace'?tr('演習では16名のうち漕手14名。','Exercise crew of 16, including 14 rowers. '):
      tr('漕手12名・艇指揮1名・艇長1名。','12 rowers, one commander and one cox. ');
    const state=b.spec.cutter&&(r.inPort||r.mode==='steam'||r.assist)?
      crew+(r.assist?tr('自動操舵が櫂で補助中。','Autopilot is using the oars. '):
        tr('速力ボタンで三段引きの強さを調整。','Use the speed buttons to set the rowing pace. '))+
      tr('航路の外で練習。','Stay outside the traffic route.'):
      r.inPort?tr('港内・離着岸操作中は機走のみ。','In port or docking · engine only.'):
      going==='failed'?tr('転回できません。針路と風向を確認してください。','Turn failed. Check heading and wind.'):
      [going?summary:'',r.assist?tr('補助中','Assisted'):'',tack?tr('風上 ','Windward ')+tack:'',Number.isFinite(b.sailHeel)?tr('傾斜 約','Heel ≈')+Math.abs(b.sailHeel*180/Math.PI).toFixed(1)+'°':''].filter(Boolean).join(' · ');
    const status=find('rigStatus');
    const statusText=sailing?tr('帆走・対水 ','Sailing · STW ')+speed+' · '+tr('横流れ ','Leeway ')+leeway+(state?' · '+state:''):state;
    if(status.textContent!==statusText){if(!status.textContent||!statusText)needsLayout=true;show(status,statusText);}
    const warning=going==='failed'||r.inPort?'yes':'no';
    if(status.dataset.warning!==warning)status.dataset.warning=warning;
    show(find('rigSummary'),(r.userWind?tr('手動 ','Manual '):'')+Math.round(r.from||0)+'° · '+Number(r.ms||0).toFixed(1)+' m/s · '+percent+'%');
    for(const [id,value] of [['Mode',r.mode],['Reef',r.reef],['Upwind',r.upwind],['From',Math.round(r.from||0)],['Ms',Number(r.ms||0).toFixed(1)],['Brace',r.brace==='auto'?angle:r.brace]]){
      const el=find('rig'+id);
      if(el!==document.activeElement&&value!=null&&el.value!==String(value))el.value=value;
    }
    const disable=(key,yes)=>{const el=find('rig'+key);if(el.disabled!==!!yes)el.disabled=!!yes;};
    for(const key of ['Mode','Reef','Upwind','Brace','Auto'])disable(key,r.inPort);
    const turning=going==='tack'||going==='wear';
    for(const key of ['Tack','Wear'])disable(key,r.inPort||turning||r.mode==='steam');
    disable('Cancel',!going);
    const pressed=(k,on)=>{const el=find('rig'+k);if(el.getAttribute('aria-pressed')!==String(on))el.setAttribute('aria-pressed',String(on));};
    pressed('Auto',r.brace==='auto');
    pressed('Wheel',b.sailView==='wheel');pressed('Windward',b.sailView==='windward');pressed('Bridge',!b.sailView);
    show(find('rigAngle'),signed);
    if(needsLayout)layout();
  }
  return update;
}
