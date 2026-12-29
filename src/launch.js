import {rulesButton} from './pilot-display.js';
import {thrusterControls} from './berth-panel.js';
import vesselSpecs from '../data/ships.json' with {type:'json'};
import {groupDeparture} from './passage-ocean.js';
import nanseiPorts from '../data/nansei-ports.json' with {type:'json'};
import {nanseiIndex,nanseiStarts,ikiNight} from './offshore.js';
// Keep selection local until the user starts. A route change on the active
// bridge normally restarts the simulation, so no synthetic change events.
import {publicEdition} from './edition.js';
import {limitNote,restrictSelect,civilianOnly,cubaNotice,excluded,hiddenShip} from './passage-rules.js';
import {regions} from './world.js';
import {portStart} from './ports.js';
import {ondoStarts} from './ondo.js';
import {kisarazuPart} from './kisarazu.js';
import {bisanStarts} from './bisan-ports.js';
import {bisanRoute} from './bisan-rules.js';
import {departureParts,departureInstant} from './departure-clock.js';
import {hasCalendarTraffic} from './traffic-calendar.js';
export const launchParts=(items,route)=>[...items].filter(o=>!o.dataset.route||o.dataset.route===route);
// Port-specific ships are omitted entirely outside their own chart.
const extraShip=o=>o.dataset.extra!==undefined;
export const launchShips=(items,bonus,route)=>[...items].filter(o=>
  (bonus||!extraShip(o))&&(!o.dataset.route||bonus&&o.dataset.route===route)&&
  !hiddenShip(route,o.value));
export function createLaunch({start,continueSailing,english,preview,prepareDeparture,prepareArea,observe,checkPassage}){
  const byId=id=>document.getElementById(id);
  // A local manoeuvring exercise, separate from the existing offshore route.
  const berthStart=new Option('日物岸壁側 → 全天候岸壁付近（概略・内航499型）',kisarazuPart);
  Object.assign(berthStart.dataset,{route:'bayKisarazu',ja:berthStart.textContent,en:'Kimitsu · covered berth (approx., 499 GT)'});
  berthStart.hidden=berthStart.disabled=true;
  const quayStart=new Option('千葉中央ふ頭・右舷接岸（内航499型）',127);
  Object.assign(quayStart.dataset,{route:'chiba',ja:quayStart.textContent,en:'Chiba Chuo · starboard berth (499 GT)'});
  quayStart.hidden=quayStart.disabled=true;
  byId('westPart').append(berthStart,quayStart);
  const coasterPart=()=>['126','127'].includes($('Part').value);
  const tr=(ja,en)=>english()?en:ja;
  const dialog=document.createElement('dialog');
  dialog.id='launchDialog';
  dialog.innerHTML=`
    <div class="launchHomeView">
      <a id="releaseLink" href="changelog.html" target="_blank" rel="noopener">
        <span id="launchVersion"></span><span id="launchUpdates"></span>
      </a>
      <div class="launchMast">
        <div class="launchKicker" id="launchKicker"></div>
        <h1 id="launchTitle"></h1>
        <div class="launchSub" id="launchSub"></div>
      </div>
      <form id="launchForm">
        <div class="launchSection">
          <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><path d="M16 1v5m0 20v5M1 16h5m20 0h5M21 6 14 14 11 26 18 18Z"/><path fill="currentColor" d="M21 6 14 14 18 18Z"/></svg>
          <h2 id="launchSettings"></h2>
          <span></span>
          <button type="button" id="launchObserve"></button>
          <button type="button" id="launchWorld"></button>
          <button type="button" id="launchLanguage"></button>
        </div>
        <div class="launchVessel">
          <fieldset><legend id="launchAreaLabel"></legend><div class="launchGroup" id="launchMain"><button type="button" id="launchPrimaryBay"></button><button type="button" id="launchBonus"></button></div><div class="launchGroup" id="launchAreas"></div></fieldset>
          <div id="launchWest">
            <label><span id="launchShipLabel"></span><select id="launchShip"></select></label>
            <label><span id="launchPartLabel"></span><select id="launchPart"></select></label>
          </div>
          <label id="launchConvoy" hidden><span id="launchGroupLabel"></span><select id="launchGroupSpeed"></select></label>
          <div id="launchRestrictions" role="note" hidden></div>
          <div class="auditRoute"><div><label for="launchRoute" id="launchRouteLabel"></label><button type="button" id="launchAudit"></button></div><select id="launchRoute"></select></div>
        </div>
        <fieldset>
          <legend id="launchConditions"></legend>
          <div class="launchGroup" id="launchTimes">
            <button type="button" id="launchFixed"></button>
            <button type="button" id="launchNoon"></button>
            <button type="button" id="launchDusk"></button>
            <button type="button" id="launchNight"></button>
            <button type="button" id="launchCapture"></button>
          </div>
          <div id="launchClockBar">
            <input type="date" id="launchDate" value="2026-12-25" min="1900-01-01" max="2099-12-31" required>
            <output id="launchDay" for="launchDate"></output>
            <select id="launchHour"></select><span>:</span><select id="launchMinute"></select>
            <output id="launchTime" for="launchDate launchHour launchMinute"></output>
          </div>
          <label id="launchSky"><span id="launchSkyLabel"></span><select id="launchWeather">
            <option value="fair"></option><option value="auto"></option><option value="rain"></option><option value="fog"></option><option value="rough"></option>
          </select></label>
          <div id="launchToggles">
            <label><input id="launchCurrent" type="checkbox" checked><b id="launchCurrentLabel"></b></label>
            <label><input id="launchSound" type="checkbox" checked><b id="launchSoundLabel"></b></label>
            <label id="launchTrafficOption" hidden><input id="launchSimulated" type="checkbox"><b id="launchSimulatedLabel"></b></label>
          </div>
          <div id="launchHint" aria-live="polite"></div>
          <div id="launchTrafficGuide" hidden>
            <div><b id="launchGuideTitle"></b><a id="launchSources" href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/BISAN-FISHING.md" target="_blank" rel="noopener noreferrer"></a></div>
            <div id="launchFishHours"></div><div id="launchRush"></div>
          </div>
        </fieldset>
        <div class="launchSubmit">
          <button type="submit" class="launchPrimary" id="launchStart"><span></span>
            <svg viewBox="0 0 26 16" aria-hidden="true"><path d="M1 8h23L17 1m7 7-7 7"/></svg></button>
          <div id="launchCaution"></div>
        </div>
      </form>
    </div>
    <div class="launchGoalView">
      <div class="launchKicker" id="launchArrived"></div>
      <h2 id="launchGoalTitle"></h2>
      <div class="launchDecision">
          <button type="button" id="launchNextPort" hidden></button>
        <button type="button" class="launchPrimary" id="launchContinue"></button>
        <button type="button" id="launchHome"></button>
      </div>
    </div>`;
  document.body.append(dialog);
  const $=id=>byId('launch'+id);
  const set=(id,ja,en)=>{$(id).textContent=tr(ja,en);};
  const source=byId('situation');
  for(const [id,count,initial] of [['Hour',24,12],['Minute',60,0]]){
    for(let i=0;i<count;i++)$(id).add(new Option(String(i).padStart(2,'0'),i));
    $(id).value=initial;
  }
  const selected=(button,value)=>button.setAttribute('aria-pressed',String(value));
  const names={
    tokyo:['東京湾・追加船','Tokyo Bay · Extra ships'],kanmon:['関門海峡','Kanmon Strait'],
    kii:['紀伊水道・大阪湾・淡路島','Kii · Osaka · Awaji'],seto:['瀬戸内海','Seto Inland Sea'],
    ...Object.fromEntries(Object.entries(regions).filter(([,r])=>!r.pack&&!r.homePort&&(!r.port||r.domestic)).map(([id,r])=>[id,r.label])),
    homePorts:['日本の港・自由航行','Japanese ports'],
    ports:['海外の港・自由航行','Overseas ports']
  };
  function area(o){
    if(regions[o.value]?.homePort)return 'homePorts';
    if(regions[o.value]?.port&&!regions[o.value].domestic)return 'ports';
    if(Object.hasOwn(regions,o.value))return regions[o.value].pack??o.value;
    if(/^kanmon/i.test(o.value))return 'kanmon';
    const g=o.parentElement;
    if(g===source.options[0].parentElement||g.dataset.bay)return 'tokyo';
    if([...g.children].some(a=>a.value==='kiiOsaka'))return 'kii';
    return 'seto';
  }
  let region,mode,bonus=false,areaState='',selection=0;
  // Suggest a night crossing only for an untouched clock. Preserve manual
  // edits as the user tries the three start points or changes language.
  let beforeNight=null,dateEdited=false,timeEdited=false;
  function nightClock(){
    const ferry=$('Route').value==='ikiTsushima';
    if(!ferry&&!beforeNight)return;
    beforeNight??=[$('Date').value,+$('Hour').value,+$('Minute').value];
    const [day,h,m]=ferry?ikiNight[+$('Part').value]??ikiNight[0]:beforeNight;
    if(!dateEdited)$('Date').value=day;
    if(!timeEdited){$('Hour').value=h;$('Minute').value=m;}
    if(!ferry)beforeNight=null;
  }
  const secondary=o=>/^(liner1912|escort248|escort161|escort133|asev|usCarrier|usCruiser|mikasa|kurofune|shimakaze|yukikaze|hibiki|tugPractice|anchorPractice|taura|yoshikura|pivot|harumi)/.test(o.value)||o.value.endsWith('-harumiRun');
  function section(extra){
    bonus=extra;
    $('Areas').hidden=!extra;
    selected($('PrimaryBay'),!extra);selected($('Bonus'),extra);
    $('Start').firstElementChild.textContent=extra?tr('操船開始','Start sailing'):tr('浦賀水道で操船開始','Start in Uraga');
  }
  $('PrimaryBay').onclick=()=>{section(false);remembered.set('tokyo','cargo');choose('tokyo');};
  $('Bonus').onclick=()=>{if(!bonus){section(true);remembered.set('tokyo','anchorPractice');choose('tokyo');}};

  const remembered=new Map();
  function options(el,items,value){
    el.replaceChildren(...items.map(o=>new Option((english()?o.dataset.en:o.dataset.ja)||o.textContent,o.value)));
    if(items.some(o=>o.value===value))el.value=value;
  }
  function instant(){
    return mode==='capture'?null:departureInstant($('Route').value,$('Date').value,+$('Hour').value,+$('Minute').value);
  }
  // Keep each choice through date, ship and language changes within this tab.
  // Entering Bisan must not switch Uraga away from AIS on the way back.
  const choices={bisan:true,other:false};
  const trafficGroup=id=>bisanRoute(id)?'bisan':'other';
  const simulatedFor=id=>hasCalendarTraffic(id)&&choices[trafficGroup(id)];
  const simulated=()=>!$('TrafficOption').hidden&&$('Simulated').checked;
  function trafficGuide(id,live){
    const bisan=bisanRoute(id),akashi=['akashi','awaji'].includes(id);
    const supported=hasCalendarTraffic(id);
    $('TrafficOption').hidden=!supported||live;
    $('Simulated').checked=!live&&simulatedFor(id);
    $('TrafficGuide').hidden=!bonus||!(bisan||akashi||region==='tokyo'&&supported);
    $('Sources').hidden=!bisan;
    set('Sources','根拠資料：GitHub','Sources · GitHub');
    set('GuideTitle','混雑の目安（模擬・推定）','Traffic patterns · simulated estimates');
    if(bisan){
      set('FishHours','春の朝はイカナゴ込網。4〜11月は北航路西口などで流刺し網（長い場合は18時〜日の出）。',
        'Spring mornings · set nets. Apr–Nov · drift nets near the western exit of the North Route, sometimes 18:00–sunrise.');
      set('Rush','平日5時台・17時台は商船、夏の土日12〜16時は小型船。',
        'Fishing at dawn · weekday rush · summer weekends 12–16 small craft');
    }else{
      if(akashi)set('FishHours','明石海峡　東航 4〜7時 ／ 西航 12〜19時','Akashi · east 04–07 · west 12–19');
      else set('FishHours','浦賀水道　北航 5〜6時 ／ 南航 17〜18時','Uraga · north 05–06 · south 17–18');
      set('Rush','夜明け〜正午は漁船、夏の土日12〜16時は小型船','Fishing dawn–noon · small craft on summer weekends 12–16');
    }
  }
  function conditions(next){
    mode=next;
    const id=$('Route').value,live=mode==='capture';
    if(live){
      const now=departureParts(id,Date.now());
      $('Date').value=now.date;$('Hour').value=now.hour;$('Minute').value=now.minute;
    }
    const hour=+$('Hour').value,minute=+$('Minute').value,at=instant();
    for(const [key,h] of [['Fixed',8],['Noon',12],['Dusk',16],['Night',20]])selected($(key),!live&&!minute&&hour===h);
    const day=new Date($('Date').value+'T00:00Z').getUTCDay();
    $('Day').textContent=tr('日月火水木金土'.split(''),['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])[day]??'';
    $('Day').classList.toggle('weekend',day===0||day===6);
    const zone=regions[id]?.tz??'Asia/Tokyo';
    $('Time').textContent=zone==='UTC'?'UTC':zone==='Asia/Tokyo'?'JST':tr('現地','Local');
    $('Time').title=zone;
    const convoy=id==='aden'&&+$('Part').value<2;
    $('Hour').disabled=$('Minute').disabled=convoy;
    trafficGuide(id,live);
    if(!live&&(!Number.isFinite(at)||!$('Date').validity.valid)){
      set('Hint','有効な現地の日付・時刻を指定してください。','Choose a valid date and local time.');
      return;
    }
    preview?.(at,$('Weather').value,$('Ship').value);
    selected($('Capture'),mode==='capture');
    if(regions[$('Route').value]?.long){
      $('Hint').textContent=tr('架空交通・参考線は推定です。','Synthetic traffic · estimated routes.');
      if(id==='nansei'){
        const stop=nanseiPorts[nanseiIndex($('Part').value)];
        const vessel=vesselSpecs[$('Ship').value];
        const outside=nanseiIndex($('Part').value)<6&&vessel&&(vessel.length>145||vessel.beam>24||vessel.draft>6.3);
        set('Hint',(outside?'この船型は港外から開始。':'')+stop.berth+'　'+stop.law+'。'+stop.caution,
          (outside?'This vessel starts outside the harbour. ':'')+stop.summary);
      }
      if(id==='ikiTsushima')set('Hint','深夜便の模擬コース。入港時刻と経路は推定。貨物フェリー121m級は右舷で荷役。','Night ferry · estimated approaches and times. 121 m freight ferry loads to starboard only.');
      if($('Route').value==='aden'){
        const speed=$('GroupSpeed').value||'12',part=+$('Part').value;
        set('GroupLabel','船団速力・集合時刻','Convoy speed · meeting time');
        $('GroupSpeed').replaceChildren(...[10,12,14,16,18].map(k=>{
          const t=groupDeparture(part,k),stamp=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+' UTC';
          if(part<2&&k===+speed){
            $('Hour').value=Math.floor(t/60);$('Minute').value=t%60;
          }
          return new Option(k+' kt'+(part>=2?'':' · '+stamp),k);
        }));
        $('GroupSpeed').value=speed;
      }
      return;
    }
    $('Hint').textContent=simulated()?tr('指定日時に応じた架空交通です。実際のAISは使いません。','Simulated fleet for this date and time. No live AIS.'):
      bisanRoute(id)?tr('初回取得のAIS船位を使います。小型船の一部は模擬です。','Initial AIS positions. Some small boats may be simulated.'):
      tr('AISは初回取得の船位です。履歴は出航後「過去を指定」。','Initial AIS snapshot. For history, select Past time after departure.');
  }
  function check(){
    const id=$('Route').value;
    const at=instant(),invalid=at!==null&&(!Number.isFinite(at)||!$('Date').validity.valid);
    const result=invalid?null:checkPassage?.(id,$('Ship').value,at,$('Weather').value,+$('Part').value);
    rulesButton($('Audit'),id,english(),()=>result);
    const box=$('Restrictions'),button=$('Start'),blocked=invalid||!!result?.blocked||
      (region!=='tokyo'&&(!$('Ship').value||!!excluded(id,$('Ship').value)));
    const gear=thrusterControls(vesselSpecs[$('Ship').value],tr);
    const docking=gear&&gear+tr('（岸壁付近・4 kt未満）',' (near a quay, below 4 kt)');
    const berthNote=id==='bayKisarazu'&&+$('Part').value===kisarazuPart?
      tr('県資料の西岸壁7〜12号は水深11 m。奥の現況水深は未確認。','West 7–12 published depth 11 m. Inner depth unknown.'):id==='chiba'&&+$('Part').value===127?
      tr('県公表の所定水深はA〜Eが10 m、F〜Hが12 m。接岸位置は推定。','Published design depths A–E 10 m, F–H 12 m. Berth location estimated.'):'';
    box.textContent=[box.dataset.note,result?.message,berthNote,docking].filter(Boolean).join('　');
    box.hidden=!box.textContent;
    $('Form').classList.toggle('hasPassageNote',!!result?.message||bonus);
    box.setAttribute('aria-live','polite');
    button.disabled=areaState==='loading'||areaState!=='error'&&blocked;
    button.toggleAttribute('data-blocked',blocked);
    if(!areaState)button.firstElementChild.textContent=blocked?tr('出航不可・船や条件を変更','Change vessel or conditions'):
      bonus?tr('操船開始','Start sailing'):tr('浦賀水道で操船開始','Start in Uraga');
    return blocked;
  }
  function parts(){
    const id=$('Route').value;
    $('Current').parentNode.hidden=id==='ondoKure';
    options($('Part'),launchParts(byId('westPart').options,id),'0');
    nightClock();
    const starts=id==='ondoKure'?ondoStarts:regions[id]?.starts??bisanStarts[id];
    if(starts)for(const o of $('Part').options)if(starts[+o.value])o.textContent=tr(...starts[+o.value]);
    if(regions[id]?.port){
      for(const o of $('Part').options)if(+o.value<3)o.textContent=portStart(id,+o.value,english());
    }
    if(region!=='tokyo'){
      populateShips($('Ship').value,id);
      restrictSelect($('Ship'),id,english());
      if(id==='nansei')$('Ship').value='ferry145';
      if(id==='ikiTsushima')$('Ship').value='cargoFerry121';
      if($('Ship').value==='container'){
        if(id==='aomori'||id==='hakodate')$('Ship').value='ferry144';
        if(id==='maizuruEast')$('Ship').value='ferry224';
        if(['okayama','uno','takamatsu'].includes(id))$('Ship').value='ropax';
      }
      // The standard 13 m laden container ship is too deep for this approach.
      if(['cairns','honiara'].includes(id)&&$('Ship').value==='container')$('Ship').value='ropax';
    }
    const notice=cubaNotice(id,english());
    const note=[limitNote(id,english()),notice?.ships].filter(Boolean).join('　');
    $('Convoy').hidden=id!=='aden';
    const warning=id==='nansei'?tr('汎用フェリーの喫水6.3 m。港内は手動。経路・岸壁位置は推定。礁は概略。信号は実際の管制と非連動。実航海不可。','Ferry draft 6.3 m. Manual control in port. Estimated tracks and berths. Incomplete reefs. No live signals. Not for navigation.'):['iwoto','minamitori'].includes(id)?tr('一般の立ち入りは制限されています。沖合までのコースです。','Restricted access · offshore only.'):['hormuz','blacksea','blackFree','redSea','aden'].includes(id)?tr('シミュレーターであり、実航海には使用不可。現実の情勢を反映していません。','Simulation only. Not for navigation. Current events are not modelled.'):'';
    const cuba=notice?notice.cargo+tr('（31 CFR §515.207、例外 §515.550）',' (31 CFR §515.207, exceptions §515.550)')+
      (id==='cubaLoop'?'':tr('経路・海流は推定です。',' Route and current estimated.')):'';
    const island=id==='cubaLoop'?tr('高速航行は開始地点で「沖合一周」を選択。外洋では航路追従で1000倍・2000倍、陸岸や他船に近づくと1倍に戻ります。礁は概略、浅瀬・コースは推定です。','Select an offshore loop for 1000× or 2000× track pilot. It returns to 1× near land or traffic. Reefs approximate, shoals and tracks estimated.'):'';
    $('Restrictions').dataset.note=[note,warning,cuba,island].filter(Boolean).join('　');
    check();
  }
  function loadSelection(){
    const revision=++selection;
    const task=prepareArea($('Route').value);
    const button=$('Start'),label=button.firstElementChild;
    function status(state){
      if(revision!==selection)return;
      areaState=state;
      button.disabled=state==='loading';
      button.setAttribute('aria-busy',String(button.disabled));
      label.textContent=button.disabled?tr('海域を読み込み中…','Loading chart…'):
        state==='error'?tr('海域を再読み込み','Retry chart download'):
        bonus?tr('操船開始','Start sailing'):tr('浦賀水道で操船開始','Start in Uraga');
      if(state==='error')set('Hint','海域を読み込めません。再試行するか別の海域を選んでください。','Cannot load this chart. Retry or select another area.');
    }
    status(task?'loading':'');
    check();
    if(task)task.then(()=>status(''),()=>status('error')).then(()=>{if(revision===selection)check();});
  }
  function routes(key){
    const list=[...source.options].filter(o=>area(o)===region&&(region!=='tokyo'||o.dataset.ship===key&&(bonus||!secondary(o))));
    const items=list.map(o=>{
      const d=o.dataset;
      if(region!=='tokyo')return o;
      const name=english()?d.labelEn??(d.en||o.textContent).split(' · ').slice(1).join(' · '):d.label??(d.ja||o.textContent).split('　').at(-1);
      return new Option(name||o.textContent,o.value);
    });
    options($('Route'),items,remembered.get(region));
    parts();
    if(bonus&&region==='tokyo'){
      const added=items.filter(o=>secondary(o));
      if(added.length){
        const group=document.createElement('optgroup');group.label=tr('おまけ','Extras');
        for(const o of added)group.append([...$('Route').options].find(row=>row.value===o.value));
        $('Route').prepend(group);
        $('Route').value=added.find(o=>o.value===remembered.get(region))?.value??added[0].value;
        check();
      }
    }
  }
  function populateShips(id,route){
    const ship=launchShips(byId('westShip').options,bonus,route);
    options($('Ship'),ship,id);
    if(bonus&&!civilianOnly(route)){
      const group=document.createElement('optgroup');group.label=tr('おまけ・歴史船／大型艦','Extras · Historic and large ships');
      for(const [i,o] of [...$('Ship').options].entries())if(extraShip(ship[i]))group.append(o);
      $('Ship').append(group);if(ship.some(o=>o.value===id))$('Ship').value=id;
    }
  }
  function choose(next){
    region=next;
    for(const b of $('Areas').children)selected(b,b.dataset.area===next);
    const west=region!=='tokyo';
    $('Part').parentNode.hidden=!west;
    $('West').style.gridTemplateColumns=west?'':'1fr';
    set('RouteLabel',(region==='ports'||region==='homePorts')?'港を選ぶ':'航行コース',(region==='ports'||region==='homePorts')?'Port':'Route');
    if(!west){
      const last=[...source.options].find(o=>o.value===remembered.get(region));
      populateShips(last?.dataset.ship??'container');
    }
    routes($('Ship').value);
    conditions(mode);
    loadSelection();
  }
  function show(goal){
    dialog.classList.toggle('launchAtGoal',goal);
    dialog.setAttribute('aria-labelledby',goal?'launchGoalTitle':'launchTitle');
    document.body.classList.add('launching');
    document.body.classList.toggle('launchSetup',!goal);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    (goal?$('Continue'):$('Areas').querySelector('[aria-pressed=true]')).focus({preventScroll:true});
  }
  function close(){
    dialog.close();
    document.body.classList.remove('launching','launchSetup');
  }
  function home(){
    $('Version').textContent=byId('homePort').dataset.version;
    set('Updates','更新履歴','Updates');
    set('Kicker','URAGA CHANNEL','浦賀水道');
    set('Title','浦賀水道','Uraga Channel');
    set('Sub','操船シミュレーター','Ship Simulator');
    set('Settings','出航準備','Prepare to sail');
    set('Language','EN','日本語');
    set('Observe','AIS観賞モード','Watch AIS');
    set('World','世界航行','World sailing');
    $('Language').hidden=!byId('language');
    set('AreaLabel','航行モード','Sailing mode');
    set('PrimaryBay','浦賀水道','Uraga Channel');
    for(const group of source.querySelectorAll('optgroup')){
      const areaName=area(group.firstElementChild);
      if(regions[areaName]){group.label=regions[areaName].domestic?tr('おまけ・日本の水道と港','Extras · Japanese waters'):tr('おまけ・世界の水路','Extras · World waterways');continue;}
      group.label=group.dataset.bay?tr('おまけ・東京湾／追加船','Extras · Tokyo Bay / Ships'):areaName==='tokyo'?tr('浦賀水道','Uraga Channel'):tr('おまけ・','Extras · ')+(areaName==='kii'?tr('紀伊水道・大阪湾・淡路島','Kii / Osaka / Awaji'):tr('瀬戸内海・関門海峡','Seto Inland Sea / Kanmon'));
    }
    set('Bonus','おまけ　他海域・追加船','Extras · Areas and ships');
    set('ShipLabel','自船','Your vessel');
    set('PartLabel','開始地点','Starting point');
    set('Conditions','開始条件','Conditions');
    set('Fixed','朝 8 時','08:00');
    set('Noon','昼 12 時','12:00');
    set('Dusk','夕 4 時','16:00');
    set('Night','夜 8 時','20:00');
    set('SkyLabel','天候','Weather');
    const skies=[['晴れ・微風','Clear · light breeze'],['出航時刻の気象を反映','Weather at departure'],['雨','Rain'],['霧','Fog'],['荒天','Rough seas']];
    [...$('Weather').options].forEach((o,i)=>o.textContent=tr(...skies[i]));
    set('CurrentLabel','潮流を適用','Current drift');
    set('SimulatedLabel','日時別の模擬交通','Simulated traffic');
    $('Date').ariaLabel=tr('出航日','Departure date');
    $('Hour').ariaLabel=tr('出航時刻・時','Hour');
    $('Minute').ariaLabel=tr('出航時刻・分','Minute');
    set('Capture','実時間取得','Capture now');
    set('SoundLabel','環境音','Ambient sound');
    set('Caution','α版　推定値を含みます　実航海には使用不可','Alpha · Includes estimates · Not for navigation');
    $('Start').firstElementChild.textContent=tr('操船開始','Start sailing');
    const current=source.selectedOptions[0]||source.options[0];
    remembered.set(area(current),current.value);
    $('Areas').replaceChildren();
    for(const [id,label] of Object.entries(names)){
      if(![...source.options].some(o=>area(o)===id))continue;
      const b=document.createElement('button');
      b.type='button';b.dataset.area=id;b.textContent=tr(...label);
      b.onclick=()=>{if(id!==region){choose(id);$('Part').value='0';}};
      $('Areas').append(b);
    }
    section(false);remembered.set('tokyo','cargo');mode='fixed';choose('tokyo');show(false);
    $('PrimaryBay').focus({preventScroll:true});
  }
  function goal(title){
    const part=byId('westPart');
    const next=source.value==='nansei'&&Object.keys(nanseiStarts)[nanseiIndex(part.value)+1];
    const button=$('NextPort');
    button.hidden=!next||next==='204';
    if(!button.hidden){
      title=tr(...nanseiStarts[part.value]);
      button.textContent=tr('次の区間へ　','Next leg · ')+tr(...nanseiStarts[next]);
      button.onclick=()=>{
        close();
        part.value=next;
        part.dispatchEvent(new Event('change',{bubbles:true}));
      };
    }else button.onclick=null;
    set('Arrived','目的地に到達しました','Destination reached');
    $('GoalTitle').textContent=title;
    set('Continue','このまま操船する','Continue sailing');
    set('Home','スタート画面に戻る','Return to start');
    show(true);
  }
  $('Language').onclick=()=>{
    const state={bonus,region,mode,ship:$('Ship').value,part:$('Part').value,route:$('Route').value};
    byId('language').click();
    home();
    section(state.bonus);remembered.set(state.region,state.route);
    choose(state.region);
    $('Ship').value=state.ship;routes(state.ship);$('Part').value=state.part;
    $('Ship').value=state.ship;nightClock();
    conditions(state.mode);
    loadSelection();
    $('Language').focus({preventScroll:true});
  };
  $('Ship').onchange=()=>{
    if(coasterPart()&&!vesselSpecs[$('Ship').value]?.coastal499)$('Part').value='0';
    if(region==='tokyo')routes($('Ship').value);
    conditions(mode);check();
  };
  $('Route').onchange=()=>{remembered.set(region,$('Route').value);parts();conditions(mode);loadSelection();};
  $('Part').onchange=()=>{
    nightClock();
    if(coasterPart()&&!vesselSpecs[$('Ship').value]?.coastal499)$('Ship').value='coastal499';
    conditions(mode);check();
  };
  $('GroupSpeed').onchange=()=>conditions(mode);
  const linkedTime=next=>{timeEdited=true;if(next==='capture')dateEdited=true;$('Weather').value='auto';conditions(next);check();};
  $('Weather').onchange=()=>{conditions(mode);check();};
  for(const [key,h] of [['Fixed',8],['Noon',12],['Dusk',16],['Night',20]])$(key).onclick=()=>{$('Hour').value=h;$('Minute').value=0;linkedTime('fixed');};
  for(const id of ['Date','Hour','Minute'])$(id).oninput=()=>{
    if(id==='Date')dateEdited=true;else timeEdited=true;
    conditions('fixed');check();
  };
  $('Simulated').onchange=()=>{
    choices[trafficGroup($('Route').value)]=$('Simulated').checked;
    conditions(mode);
  };
  $('Capture').onclick=()=>linkedTime('capture');
  function depart(){
    if(check())return;
    source.value=$('Route').value;
    if(region!=='tokyo')byId('westShip').value=$('Ship').value;
    byId('westPart').value=$('Part').value;
    close();start(mode==='capture'?'capture':'morning',instant(),$('Current').checked,$('Weather').value,simulated());
  }
  const choice=$('Chart');
  $('Form').onsubmit=e=>{
    e.preventDefault();
    if(!dialog.open||dialog.classList.contains('launchAtGoal')||choice.open)return;
    if(areaState==='error'){conditions(mode);loadSelection();return;}
    if(areaState==='loading'||check())return;
    if(prepareDeparture())depart();
    else choice.showModal();
  };
  $('Back').onclick=()=>choice.close();
  $('OnChart').onclick=()=>{
    if(!choice.open)return;
    choice.close();
    depart();
  };
  $('Continue').onclick=()=>{close();continueSailing();};
  $('Home').onclick=home;
  $('Observe').onclick=()=>{close();observe();};
  $('World').onclick=()=>{close();observe(true);};
  dialog.oncancel=e=>e.preventDefault();
  return {home,goal,simulatedFor,isOpen:()=>dialog.open};
}
