import {createAsd,stepAsd,asdOrder,asdLine,asdLevels,syncAsdGeometry} from './asd-physics.js';
import {cpuTowable,tugTargets,trainingTargets,tugSpec,hullInput,tugPeer,haltTug,applyCpuMotion,checkWorkingArea} from './asd-targets.js';
import {unproject} from './coordinates.js';

const deg=n=>String((Math.round(n)+360)%360).padStart(3,'0')+'°';
const hdg=b=>deg(b.heading*180/Math.PI);
const signed=n=>(n>0?'+':'')+Math.round(n);
const station={bow:['船首','Bow'],mid:['中央','Midships'],stern:['船尾','Stern']};
const motions={ccw:['左回頭','Turn left'],ahead:['前進','Ahead'],cw:['右回頭','Turn right'],port:['左横移動','Slide left'],
  stop:['停止','Stop'],starboard:['右横移動','Slide right'],astern:['後進','Astern'],manual:['独立操作','Manual']};
const warnings={range:['取付点に近づいてください','Move closer to the lead'],angle:['曳索が船体を横切ります','Line across hull'],
  approach:['接近が速すぎます。減速してください','Closing too fast · slow down'],speed:['両船が低速のときに接続できます','Both vessels must slow down'],
  limit:['曳索接続中 · 低速を維持','Line fast · keep speed low'],impact:['接触の危険','Unsafe approach'],overload:['曳索過負荷','Excessive tension'],
  outside:['作業範囲外','Outside working area'],shore:['岸に近すぎます','Too close to shore'],
  lost:['実体化・等倍・接続状態を確認','Check solid mode, normal speed and connection'],
  ineligible:['曳船支援の対象外です','Not eligible for tug assistance'],
  released:['相手が支援を解除しました','Assistance declined or ended'],gone:['対象船がいません','Target unavailable']};

// The launch-menu drill is isolated. At sea, an optional tug can assist
// nearby simulated traffic and solid players using the existing sharing controls.
export function tugExercise(cover,tr,invalidate){
  const dialog=document.getElementById('launchDialog'),ui=document.createElement('section');
  ui.id='asdHelm';ui.hidden=true;dialog.append(ui);
  let voyage,entry,targets,session;
  let s,exercise,order,paused,power,manual,mode=0,refresh=0;
  const find=id=>ui.querySelector('#asd'+id);
  const set=(id,value)=>{const el=find(id);if(el.textContent!==value)el.textContent=value;};
  const button=(key,txt)=>'<button type="button" id="asd'+key+'">'+txt+'</button>';
  const drive=(key,name)=>'<fieldset><legend>'+name+' <b id="asd'+key+'Read"></b></legend>'+
    ['Angle','Power'].map((kind,i)=>'<label>'+(i?tr('推力','Power'):tr('角度','Angle'))+
      '<input id="asd'+key+kind+'" type="range" min="'+(i?-100:-180)+'" max="'+(i?100:180)+'" step="1" value="0"></label>').join('')+'</fieldset>';
  const sync=()=>{
    for(const [key,m] of [['L',s.port],['R',s.starboard]]){
      find(key+'Angle').value=Math.round(m.angle);
      find(key+'Power').value=m.power;
      set(key+'Read',signed(m.angle)+'° / '+signed(m.power)+'%');
    }
    for(const b of ui.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',String(b.dataset.order===order));
    for(const b of ui.querySelectorAll('[data-power]'))b.setAttribute('aria-pressed',String(!manual&&+b.dataset.power===power));
    find('Halt').hidden=!manual;
    find('Drives').hidden=!manual;find('Motion').hidden=manual;find('Levels').hidden=manual;
    set('Toggle',manual?tr('一括操作','Presets'):tr('左右独立','Split drives'));
    set('Line',s.connected?tr('曳索を解放','Release'):tr('曳索を接続','Make fast'));
    find('Target').disabled=s.connected;find('Start').disabled=s.connected;
    find('Line').setAttribute('aria-pressed',String(s.connected));
    set('Pause',paused?tr('再開','Resume'):tr('一時停止','Pause'));
    set('View',[tr('斜め上','Oblique'),tr('真上','Top'),tr('全景','Wide')][mode]+' ↻');
    refresh=0;
  };
  function reset(){
    const [end,side]=find('Start').value.split(',');
    entry=targets[Number(find('Target').value)];
    const scene=voyage||cover;
    if(entry.ghost){
      entry.accepted=false;
      const current=voyage.ghosts?.find(g=>g.id===entry.id&&g.solid);
      if(current)entry.ship=current;
    }
    s=createAsd({target:hullInput(entry),station:end,side:Number(side),autoLead:true});
    s.carryWay=!!voyage&&!entry.ghost&&!entry.moved;
    s.origin={x:s.target.x,z:s.target.z};
    s.cameraSide=s.side;
    const spec={...entry.spec};
    // Render the handled hull once, and use a separate tug for the controls.
    // The original command vessel is parked outside the working scene.
    exercise={...scene,own:{...cover.own,spec},frameRemainder:NaN,time:scene.time,asd:s,
      traffic:scene.traffic.filter(v=>v!==entry.ship),ghosts:[],visit:null,mooring:null,anchor:null};
    if(entry.ghost&&!voyage.ghosts?.some(g=>g.id===entry.id&&g.solid))haltTug(s,'lost');
    if(voyage&&!entry.ghost&&!cpuTowable(entry.ship))haltTug(s,'ineligible');
    const hazard=checkWorkingArea(s,entry,voyage);
    if(hazard)haltTug(s,hazard);
    if(voyage)voyage.asdAssist={id:entry.id,tug:s.tug,load:s.load,connected:false,line:s.line,contact:s.contact,stopped:true};
    power=13;order='stop';paused=manual=false;
    sync();update();
  }
  function update(){
    const c=s.contact,l=s.line,t=s.tug;
    const pair=u=>signed(u.angle)+'° '+signed(u.power)+'%';
    const manualText='L '+pair(s.port)+'　R '+pair(s.starboard);
    const direction={ahead:0,astern:180,port:-90,starboard:90}[order];
    const heading=order==='manual'?manualText:(order==='stop'?'0%':power+'%')+
      (direction==null?'':' · '+deg(t.heading*180/Math.PI+direction));
    set('Order',tr('曳船1','Tug 1')+'  /  '+tr(...motions[order])+'  /  '+heading);
    set('Status',tr('自船 ','Tug ')+hdg(t)+' · '+t.kt.toFixed(1)+' kt　'+tr('本船 ','Ship ')+hdg(s.target)+' · '+s.target.kt.toFixed(1)+' kt');
    set('Gap',tr('防舷材 ','Fender ')+s.gap.toFixed(1)+' m　'+(c.force>0?
      (c.side>0?tr('右舷','Stbd '):tr('左舷','Port '))+tr(...station[c.station])+' '+tr('押し ','Push ')+Math.round(c.force)+' kN '+deg(c.bearing):
      tr(...station[l.station])+' '+tr('取付点まで ','to lead ')+l.distance.toFixed(1)+' m'));
    set('TargetInfo',tr('推定質量 ','Est. mass ')+Math.round(s.target.mass).toLocaleString('en-US')+' t  ·  '+
      (entry.ghost?(s.stopped?tr('支援終了','Assistance ended'):entry.accepted?tr('支援受入済','Accepted'):tr('相手の許可待ち · 手元のみ','Local only · awaiting consent')):
      tr('力のモーメント ','Moment ')+signed(s.load.moment)+' kN·m'));
    set('Tow',s.stopped?tr('停止しました。再配置でやり直せます。','Use Reset to try again.'):s.connected?tr('曳索 ','Line ')+Math.round(l.tension)+' kN · '+deg(l.bearing):
      tr('低速で近づくと索を取れます。引くときは後進。','Approach slowly to make fast. Reverse to pull.'));
    set('Warn',(s.stopped?tr('作業停止 · 再配置　','Stopped · reset　'):paused?tr('一時停止中　','Paused　'):'')+(s.warning?tr(...warnings[s.warning]):''));
    if(s.stopped)for(const el of ui.querySelectorAll('#asdPad button,#asdPad input,#asdPause'))el.disabled=true;
    if(s.stopped){find('Target').disabled=false;find('Start').disabled=false;}
    ui.dataset.model=s.modelReady?'glb':'preview';
  }
  function command(key){
    if(s.stopped)return;
    order=key;asdOrder(s,key,power);sync();
  }
  function close(){
    if(!s)return;
    ui.replaceChildren();
    ui.hidden=true;dialog.classList.remove('asdActive');s=exercise=null;
    if(voyage){
      delete voyage.asdAssist;
      dialog.close();document.body.classList.remove('launching','launchSetup');
      voyage=session=null;
    }else document.getElementById('launchStart').focus({preventScroll:true});
    targets=entry=null;invalidate();
  }
  dialog.addEventListener('cancel',e=>{if(s){e.preventDefault();close();}});
  document.getElementById('launchTug').onclick=()=>open(null,null,trainingTargets(cover,tr));
  function open(scene,link,choices){
    voyage=scene;session=link;targets=choices;
    if(voyage){
      document.body.classList.add('launching','launchSetup');
      dialog.showModal();
    }
    ui.innerHTML='<header><div><strong>'+tr('曳船操船','Tug handling')+'</strong>　ASD 36 m · '+tr('推定','Est.')+'</div>'+
      button('Pause','')+button('Home',tr('戻る','Exit'))+'</header>'+
      '<div id="asdHUD"><div id="asdChoose"><select id="asdTarget" aria-label="'+tr('作業対象船','Ship to assist')+'"></select><span id="asdTargetInfo"></span></div><b id="asdStatus"></b><div id="asdGap"></div><div id="asdTow"></div><div id="asdWarn" role="status"></div></div>'+
      '<div id="asdPanel"><div id="asdTools"><select id="asdStart" aria-label="'+tr('初期配置','Initial position')+'">'+
      [1,-1].flatMap(side=>['bow','mid','stern'].map(end=>'<option value="'+end+','+side+'">'+(side>0?tr('右舷','Stbd '):tr('左舷','Port '))+tr(...station[end])+'</option>')).join('')+
      '</select>'+button('Reset',tr('再配置','Reset'))+button('View','')+'</div>'+
      '<div id="asdPad"><div id="asdOrder"></div><div id="asdLevels">'+asdLevels.slice(1).map(v=>'<button type="button" data-power="'+v+'">'+v+'%</button>').join('')+'</div>'+
      '<div id="asdMotion">'+Object.keys(motions).slice(0,-1).map(k=>'<button type="button" data-order="'+k+'">'+tr(...motions[k])+'</button>').join('')+'</div>'+
      '<div id="asdDrives">'+drive('L',tr('左舷','Port'))+drive('R',tr('右舷','Stbd'))+'</div>'+
      '<div id="asdActs">'+button('Toggle','')+button('Halt',tr('両舷停止','All stop'))+button('Line','')+'</div></div></div>';
    ui.hidden=false;dialog.classList.add('asdActive');dialog.scrollTop=0;
    const deploy=()=>{for(const el of ui.querySelectorAll(':disabled'))el.disabled=false;reset();};
    for(const [i,item] of targets.entries())find('Target').add(new Option(
      item.label+' '+item.spec.length+' m'+(voyage?tr(' · 乗換え前 ',' · Originally ')+Math.round(item.distance)+' m':''),String(i)));
    mode=0;deploy();
    find('Target').onchange=find('Start').onchange=find('Reset').onclick=deploy;
    find('Home').onclick=close;
    find('Pause').onclick=()=>{paused=!paused;sync();};
    find('Toggle').onclick=()=>{manual=!manual;if(!manual&&order==='manual')command('stop');sync();};
    find('Halt').onclick=()=>command('stop');
    find('Line').onclick=()=>{
      if(voyage&&!entry.ghost&&!cpuTowable(entry.ship))haltTug(s,'ineligible');
      if(!s.connected&&entry.ghost){
        tugPeer(s,entry,voyage,0);
        if(!s.stopped){
          // Check actual remote speed again, even if the local replica has coasted.
          s.target.vx=entry.ship.vx;s.target.vz=entry.ship.vz;syncAsdGeometry(s);
        }
      }
      asdLine(s,!s.connected);sync();update();
    };
    find('View').onclick=()=>{mode=(mode+1)%3;sync();};
    for(const b of ui.querySelectorAll('[data-order]'))b.onclick=()=>command(b.dataset.order);
    for(const b of ui.querySelectorAll('[data-power]'))b.onclick=()=>{power=+b.dataset.power;command(order);};
    for(const [k,side] of [['L','port'],['R','starboard']])for(const field of ['Angle','Power']){
      const el=find(k+field);
      el.oninput=()=>{order='manual';s[side][field.toLowerCase()]=+el.value;sync();};
    }
    find('View').focus({preventScroll:true});invalidate();
  };
  return {get active(){return !!s;},get assisting(){return !!voyage;},
  nearby(sim,link){
    const choices=tugTargets(sim,tr);
    if(!choices.length)return false;
    document.getElementById('instrumentPanel').close();
    open(sim,link,choices);
    return true;
  },tick(dt){
    if(voyage){
      if(!entry.ghost&&!s.stopped&&!cpuTowable(entry.ship))haltTug(s,'ineligible');
      Object.assign(voyage.asdAssist,{load:s.load,connected:s.connected,stopped:paused||s.stopped});
      const collision=session.frame(voyage,tugSpec,()=>unproject(s.tug),s.tug.heading,1,!s.stopped&&!paused);
      if(collision)haltTug(s,'impact');
      exercise.ghosts=voyage.ghosts?.filter(g=>g.id!==entry.id)??[];
      if(entry.ghost&&!s.stopped)tugPeer(s,entry,voyage,paused?0:dt);
      if(!entry.ghost&&!s.stopped&&(!entry.ship.active||!voyage.traffic.includes(entry.ship)))haltTug(s,'gone');
    }
    if(!paused&&!s.stopped){
      stepAsd(s,dt);
      const hazard=checkWorkingArea(s,entry,voyage);
      if(hazard&&!s.stopped)haltTug(s,hazard);
      if(voyage&&!entry.ghost)applyCpuMotion(s,entry);
    }
    exercise.time=(voyage?.time??0)+s.time;
    Object.assign(exercise.own,s.target);
    s.mode=mode;
    refresh-=dt;
    if(refresh<=0){
      update();refresh=.09;
      const freeTop=find('HUD').getBoundingClientRect().bottom;
      const freeEnd=find('Panel').getBoundingClientRect().top;
      s.split=innerHeight<=530&&innerWidth>innerHeight;
      s.lift=s.split?-Math.round(freeTop*.47):Math.round((innerHeight-freeEnd-freeTop)*.5);
      s.frameScale=Math.max(1,innerHeight*.61/Math.max(100,(s.split?innerHeight:freeEnd)-freeTop));
    }
    return exercise;
  }};
}
