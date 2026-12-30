import {loadPolarWeather} from './polar-weather.js';
import {skyText} from './weather.js';
import {openStation} from './harbour-guide.js';
import {treatyArea} from './antarctic-info.js';
import {unproject} from './coordinates.js';
import {iceControlAvailable} from './manual-ice.js';
import {KNOT} from './units.js';

export function preparePolar(sim,sky,redraw){
  const s=sim.syowa;
  if(!s)return;
  s.stationForecast=sky==='auto';
  loadPolarWeather(sim).then(()=>{applyStationForecast(sim);redraw();});
  applyStationForecast(sim);
}
export function applyStationForecast(sim){
  const s=sim.syowa;
  if(!s?.stationForecast||!s.weatherNow||!s.leg||s.remaining>140000)return;
  const w=s.weatherNow;
  if(sim.feed.weather?.stationDate===w.date)return;
  sim.feed.weatherMissing=false;
  sim.feed.weather={stationDate:w.date,time:Date.parse(w.date),wind:w.windSpeed,from:w.windDirection,
    cloud:w.cloudCover,code:w.weatherCode,interval:w.interval,precipitation:w.precipitation,visibility:w.visibility,wave:0};
}

export function polarLines(s,pilot,en=false){
  const tr=(a,b)=>en?b:a;
  const phase={
    port:tr(s.crewAboard?'フリーマントル停泊中 · 乗船済み':'フリーマントル · 乗船待ち','Fremantle stop'),
    sea:tr(s.leg?'南大洋へ':'フリーマントルへ',s.leg?'Southern Ocean':'To Fremantle'),
    iceberg:tr('氷山海域','Icebergs'),ice:tr('流氷域','Pack ice'),
    arrival:tr('昭和基地沖まで ','Syowa ')+Math.round(s.remaining)+' m',
    moored:tr('昭和基地沖 · 送油ホース ','Syowa · Hose ')+Math.round(100*s.hose)+'%',
    ramming:({back:tr('後退','Astern'),charge:tr('助走','Run-up'),crush:tr('乗り上げ・砕氷','Breaking ice')})[s.ramState]
  };
  const danger=s.warning==='slam'?tr('向かい波で船底に衝撃 · 減速','Slamming · slow down'):
    s.warning?tr('氷の衝撃 · 減速','Ice impact · slow down'):'';
  const title=danger||[s.moored?'':pilot?tr('自動','Auto'):tr('手動','Manual'),s.manualRam&&s.phase==='ice'&&s.ramCount<s.ramTotal?tr('定着氷','Fast ice'):phase[s.phase],
    s.ramState&&(!s.manualRam||s.ramState==='crush')?Math.round(s.ramProgress*100)+'%':''].filter(Boolean).join('　');
  const second=[s.blizzard?tr('吹雪 ','Blizzard ')+Math.round(s.windMS)+' m/s':'',
    s.thickness>0?tr('推定氷厚 ','Est. ice ')+s.thickness.toFixed(2)+' m':'',
    s.manualRam?tr('ラミング ','Rams ')+s.ramCount+tr('回',''):s.thickness>0?s.ramTotal===0?tr('ラミングなし','No ramming'):tr('ラミング ','Rams ')+s.ramCount+' / '+s.ramTotal+(!s.recorded?tr('（推定）',' (est.)'):''):
    tr('航路・操船性能は推定','Estimated track and handling')].filter(Boolean).join('　');
  const w=s.weatherNow;
  const area=x=>en?(x/1e6).toFixed(2)+'M km²':(x/1e4).toLocaleString('ja-JP')+'万 km²';
  return [title,second,
    w?tr('昭和基地の予報　','Syowa forecast · ')+skyText(w.weatherCode,tr)+' '+w.temperature.toFixed(1)+' °C　'+
      w.windDirection+'° '+w.windSpeed.toFixed(1)+' m/s':tr('昭和基地　予報欠測 · 天候は推定','Syowa · No forecast, weather estimated'),
    w?[s.weatherSource==='forecast'?tr('予報','Forecast'):tr('保存予報・推定','Saved estimate'),
      w.date.slice(0,16).replace('T',' ')+' UTC'].join('　'):'',
    s.iceExtent!=null?tr('南極の海氷域 ','Antarctic extent ')+area(s.iceExtent)+' · '+s.iceDate:tr('海氷域欠測 · 推定表示','Extent unavailable · simulated'),
    s.iceMonthlyArea!=null?tr('氷面積の月平均 ','Mean ice area ')+area(s.iceMonthlyArea)+' · '+s.iceMonth:'',
    tr('建物の位置・向きはOSM、高さ・外観は推定','OSM footprints, estimated heights and appearance'),
    (s.stationForecast&&s.leg&&s.remaining<=140000&&w?tr('予報を反映','Forecast applied'):tr('予報は参考表示','Forecast for reference'))+
      tr(' · 流氷の分布は推定',' · Estimated ice pattern')];
}
export function ramGuide(s,en=false){
  const m=s.manualRam;
  const tr=(ja,eng)=>en?eng:ja;
  const result=(back,speed,distance)=>tr('後退 ','Astern ')+Math.round(back)+' m · '+
    tr('突入 ','Impact ')+speed.toFixed(1)+' kt · '+tr('進出 ','Gain ')+distance.toFixed(1)+' m';
  if(!m){
    const a=s.autoRam;
    if(!a)return tr('自動 · 200〜300m後退して助走','Auto · back off 200–300 m');
    if(s.ramState==='crush')return result(a.setback,a.impact/KNOT,Math.max(0,s.at-a.start));
    return s.ramState==='back'?
      tr('後退 ','Astern ')+Math.round(a.start-s.at)+' / '+a.setback+' m':
      tr('最大出力 · 氷まで ','Full ahead · ice in ')+Math.round(a.start-s.at)+' m';
  }
  const summary=m.lastRun>0?result(m.lastRun,m.impact,m.last)+' · ':'';
  if(s.ramCount>=s.ramTotal)return summary+tr('厚い氷を通過 · 航行を再開','Heavy ice cleared · resume passage');
  if(m.bite)return result(m.lastRun,m.impact,m.bite.reach*s.ramProgress);
  if(m.result==='angle')return tr('後進し、船首を氷に向ける','Back off and face the ice');
  if(m.result==='short')return summary+tr('助走不足 · 後進してやり直す','Short run · back off and try again');
  if(m.result==='broken')return summary+tr('再び後進','Back off again');
  if(s.ramState==='charge')return tr('後退 ','Astern ')+Math.round(m.run)+' m · '+tr('氷まで ','Ice ahead ')+Math.round(m.gap)+' m';
  if(m.gap>1)return tr('後退 ','Setback ')+Math.round(m.gap)+' m · '+
      (m.gap<200?tr('目安 200〜300 m','aim for 200–300 m'):tr('前進で助走','order ahead'));
  return tr('200〜300m後退 · 機関を後進へ','Back off 200–300 m · order astern');
}
export function polarDate(epoch,time,en=false){
  return (en?'Reconstruction · ':'再現　')+new Date(epoch+time*1000).toISOString().slice(0,10)+' UTC';
}
export function createPolarPanel(toggleRam){
  const box=document.createElement('aside');
  box.id='polarPanel';box.hidden=true;
  box.innerHTML='<strong></strong><span></span><details><summary></summary><section></section><footer><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · <a href="https://nsidc.org/data/g02135/versions/4" target="_blank" rel="noopener">NSIDC</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></footer></details>';
  const station=document.createElement('button'),zone=document.createElement('small');
  const date=document.createElement('time');date.id='polarDate';box.prepend(date);
  station.id='stationGuide';station.type='button';station.onclick=()=>openStation(station);
  zone.id='treatyZone';zone.hidden=true;
  const bar=document.createElement('div');bar.append(zone,station);box.append(bar);
  const mode=document.createElement('button'),guide=document.createElement('p');
  mode.id='ramMode';mode.type='button';guide.id='ramGuide';
  mode.onclick=()=>{mode.blur();toggleRam();};
  box.append(guide,mode);
  document.body.append(box);
  const nodes=box.querySelectorAll('strong,span,summary,section');
  return (sim,en,hide)=>{
    const s=sim.syowa;
    box.hidden=!s||hide;
    if(box.hidden)return;
    const caption=polarDate(sim.epoch,sim.time,en);
    if(date.textContent!==caption)date.textContent=caption;
    mode.hidden=!iceControlAvailable(s);
    if(mode.hidden)guide.hidden=true;
    if(!mode.hidden){
      mode.disabled=!!sim.anchor||s.ramState==='crush'||!!s.manualRam&&sim.west.nav.off>1852;
      const text=s.manualRam?(en?'Resume auto ramming':'自動ラミングへ'):(en?'Manual ramming':'手動ラミングへ');
      if(mode.textContent!==text)mode.textContent=text;
      const line=sim.anchor?(en?'Weigh anchor':'抜錨してから切替'):
        s.manualRam&&sim.west.nav.off>1852?(en?'Return to track':'参考線に戻ってから切替'):ramGuide(s,en);
      if(guide.textContent!==line)guide.textContent=line;
      guide.hidden=!line;
    }
    zone.hidden=!treatyArea(unproject(sim.own).lat);
    const label=en?'Syowa Station ›':'昭和基地 ›',region=en?'Antarctic Treaty area':'南極条約地域';
    if(station.textContent!==label)station.textContent=label;
    if(zone.textContent!==region)zone.textContent=region;
    const [a,b,c,...rest]=polarLines(s,sim.ocean.pilot,en);
    box.classList.toggle('alert',!!s.warning);
    const lines=[a,b,c,rest.filter(Boolean).join('\n')];
    nodes.forEach((el,i)=>{if(el.textContent!==lines[i])el.textContent=lines[i];});
  };
}
