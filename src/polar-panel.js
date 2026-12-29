import {loadPolarWeather} from './polar-weather.js';
import {skyText} from './weather.js';
import {openStation} from './harbour-guide.js';
import {treatyArea} from './antarctic-info.js';
import {unproject} from './coordinates.js';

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
  const title=danger||[s.moored?'':pilot?tr('自動','Auto'):tr('手動','Manual'),phase[s.phase],
    s.ramState?Math.round(s.ramProgress*100)+'%':''].filter(Boolean).join('　');
  const second=[s.blizzard?tr('吹雪 ','Blizzard ')+Math.round(s.windMS)+' m/s':'',
    s.thickness>0?tr('推定氷厚 ','Est. ice ')+s.thickness.toFixed(2)+' m':'',
    s.thickness>0?s.ramTotal===0?tr('ラミングなし','No ramming'):tr('ラミング ','Rams ')+s.ramCount+' / '+s.ramTotal+(!s.recorded?tr('（推定）',' (est.)'):''):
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
export function createPolarPanel(){
  const box=document.createElement('aside');
  box.id='polarPanel';box.hidden=true;
  box.innerHTML='<strong></strong><span></span><details><summary></summary><section></section><footer><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · <a href="https://nsidc.org/data/g02135/versions/4" target="_blank" rel="noopener">NSIDC</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></footer></details>';
  const station=document.createElement('button'),zone=document.createElement('small');
  station.id='stationGuide';station.type='button';station.onclick=()=>openStation(station);
  zone.id='treatyZone';zone.hidden=true;
  const bar=document.createElement('div');bar.append(zone,station);box.append(bar);
  document.body.append(box);
  const nodes=box.querySelectorAll('strong,span,summary,section');
  return (sim,en,hide)=>{
    const s=sim.syowa;
    box.hidden=!s||hide;
    if(box.hidden)return;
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
