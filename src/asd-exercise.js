import {createAsd,stepAsd,asdOrder,asdLine,asdLevels} from './asd-physics.js';

const deg=n=>String((Math.round(n)+360)%360).padStart(3,'0')+'°';
const hdg=b=>deg(b.heading*180/Math.PI);
const signed=n=>(n>0?'+':'')+Math.round(n);
const station={bow:['船首','Bow'],mid:['中央','Midships'],stern:['船尾','Stern']};
const motions={ccw:['左回頭','Turn left'],ahead:['前進','Ahead'],cw:['右回頭','Turn right'],port:['左横移動','Slide left'],
  stop:['停止','Stop'],starboard:['右横移動','Slide right'],astern:['後進','Astern'],manual:['独立操作','Manual']};
const warnings={range:['接続点まで24m以内へ','Move within 24 m of the lead'],angle:['曳索が船体を横切ります','Line across hull'],
  approach:['接近が速すぎます。減速してください','Closing too fast · slow down'],speed:['6kt以下で接続','Slow to 6 kt to attach'],
  limit:['曳索接続中は6ktまで','Line fast · limited to 6 kt'],impact:['接触の危険','Unsafe approach'],overload:['曳索過負荷','Excessive tension'],
  outside:['演習範囲外','Outside exercise area']};

// This exercise never publishes or overwrites the main voyage, AIS or saved state.
export function tugExercise(cover,tr,invalidate){
  const dialog=document.getElementById('launchDialog'),ui=document.createElement('section');
  ui.id='asdHelm';ui.hidden=true;dialog.append(ui);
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
    find('Line').setAttribute('aria-pressed',String(s.connected));
    set('Pause',paused?tr('再開','Resume'):tr('一時停止','Pause'));
    set('View',[tr('斜め上','Oblique'),tr('真上','Top'),tr('全景','Wide')][mode]+' ↻');
    refresh=0;
  };
  function reset(){
    const [end,side]=find('Start').value.split(',');
    const {x,z,spec}=cover.own;
    s=createAsd({target:{x,z,heading:Math.PI/2,length:spec.length,beam:spec.beam},station:end,side:Number(side)});
    exercise={...cover,own:{...cover.own},time:0,asd:s};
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
      tr('取付点まで ','To lead ')+l.distance.toFixed(1)+' m'));
    set('Tow',s.stopped?tr('停止しました。再配置でやり直せます。','Use Reset to try again.'):s.connected?tr('曳索 ','Line ')+Math.round(l.tension)+' kN · '+deg(l.bearing)+' / ≤6 kt':
      tr('押すときは前進13%　引くときは接続して後進','Push at 13% ahead · make fast then reverse to pull'));
    set('Warn',(s.stopped?tr('演習停止 · 再配置　','Stopped · reset　'):paused?tr('一時停止中　','Paused　'):'')+(s.warning?tr(...warnings[s.warning]):''));
    if(s.stopped)for(const el of ui.querySelectorAll('#asdPad button,#asdPad input,#asdPause'))el.disabled=true;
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
    document.getElementById('launchStart').focus({preventScroll:true});invalidate();
  }
  dialog.addEventListener('cancel',e=>{if(s){e.preventDefault();close();}});
  document.getElementById('launchTug').onclick=()=>{
    ui.innerHTML='<header><div><strong>'+tr('曳船操船','Tug handling')+'</strong>　ASD 36 m · '+tr('推定','Est.')+'</div>'+
      button('Pause','')+button('Home',tr('戻る','Exit'))+'</header>'+
      '<div id="asdHUD"><b id="asdStatus"></b><div id="asdGap"></div><div id="asdTow"></div><div id="asdWarn" role="status"></div></div>'+
      '<div id="asdPanel"><div id="asdTools"><select id="asdStart" aria-label="'+tr('初期配置','Initial position')+'">'+
      [1,-1].flatMap(side=>['bow','stern'].map(end=>'<option value="'+end+','+side+'">'+(side>0?tr('右舷','Stbd '):tr('左舷','Port '))+tr(...station[end])+'</option>')).join('')+
      '</select>'+button('Reset',tr('再配置','Reset'))+button('View','')+'</div>'+
      '<div id="asdPad"><div id="asdOrder"></div><div id="asdLevels">'+asdLevels.slice(1).map(v=>'<button type="button" data-power="'+v+'">'+v+'%</button>').join('')+'</div>'+
      '<div id="asdMotion">'+Object.keys(motions).slice(0,-1).map(k=>'<button type="button" data-order="'+k+'">'+tr(...motions[k])+'</button>').join('')+'</div>'+
      '<div id="asdDrives">'+drive('L',tr('左舷','Port'))+drive('R',tr('右舷','Stbd'))+'</div>'+
      '<div id="asdActs">'+button('Toggle','')+button('Halt',tr('両舷停止','All stop'))+button('Line','')+'</div></div></div>';
    ui.hidden=false;dialog.classList.add('asdActive');dialog.scrollTop=0;
    const deploy=()=>{for(const el of ui.querySelectorAll(':disabled'))el.disabled=false;reset();};
    mode=0;deploy();
    find('Start').onchange=find('Reset').onclick=deploy;
    find('Home').onclick=close;
    find('Pause').onclick=()=>{paused=!paused;sync();};
    find('Toggle').onclick=()=>{manual=!manual;if(!manual&&order==='manual')command('stop');sync();};
    find('Halt').onclick=()=>command('stop');
    find('Line').onclick=()=>{asdLine(s,!s.connected);sync();};
    find('View').onclick=()=>{mode=(mode+1)%3;sync();};
    for(const b of ui.querySelectorAll('[data-order]'))b.onclick=()=>command(b.dataset.order);
    for(const b of ui.querySelectorAll('[data-power]'))b.onclick=()=>{power=+b.dataset.power;command(order);};
    for(const [k,side] of [['L','port'],['R','starboard']])for(const field of ['Angle','Power']){
      const el=find(k+field);
      el.oninput=()=>{order='manual';s[side][field.toLowerCase()]=+el.value;sync();};
    }
    find('View').focus({preventScroll:true});invalidate();
  };
  return {get active(){return !!s;},tick(dt){
    if(!paused&&!s.stopped){
      stepAsd(s,dt);
      if([s.tug,s.target].some(o=>Math.hypot(o.x-cover.own.x,o.z-cover.own.z)>400)){s.stopped=true;s.warning='outside';}
    }
    exercise.time=s.time;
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
