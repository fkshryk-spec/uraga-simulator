import {savedWeather} from './preset.js';
import {morningWeather} from './morning.js';
import {fetchWeather,skyText,seaConditions} from './weather.js';
import {fetchAIS,latestAIS} from './ais.js';
import {unproject} from './coordinates.js';
import {readTraffic,setWater} from './simulation.js';
import {getCurrent,captureCurrent} from './current.js';
import {fixedEpoch,dateFmt,timeFmt} from './coordinates.js';
import {KNOT} from './dynamics.js';
import {prepareVoyages} from './voyage.js';

const date=ms=>dateFmt.format(ms).slice(5).replace('-','/');
const stamp=ms=>date(ms)+' '+timeFmt.format(ms);
const oldest=s=>Math.min(...s.features.filter(f=>f.properties.kind==='vessel').map(f=>Date.parse(f.properties.seen)).filter(Number.isFinite));
export const minutes=(now,then)=>Math.max(0,Math.floor((now-then)/60000));

// Keep the source capture intact for a replay at a different starting point.
// Retain non-vessel aids and genuine history gaps, but never list an excluded
// ship as an unplaced vessel or as a missing report in the AIS inspector.
function initialReports(source,traffic,requestedIds){
  const placed=new Set(traffic.map(t=>String(t.id)));
  const omitted=new Set();
  const features=source.features.filter(f=>{
    if(f.properties.kind!=='vessel'||placed.has(String(f.id)))return true;
    omitted.add(String(f.id));
    return false;
  });
  const snapshot={...source,features};
  return {snapshot,latest:latestAIS(snapshot),first:oldest(snapshot),
    requestedIds:requestedIds?.filter(id=>!omitted.has(String(id))),requestCount:requestedIds?.length};
}

export function useSample(sim,sample,failed=false,epoch=fixedEpoch){
  sim.feed={real:false,...initialReports(sample,sim.traffic),failed};
  sim.feed.weather=epoch===fixedEpoch?morningWeather(sim.own):savedWeather(sim.own,epoch);
  setWater(sim,epoch,getCurrent);
}

export async function captureConditions(origin,aisCapture,wx){
  const [ais,water,weather]=await Promise.all([
    aisCapture??fetchAIS(origin),unproject(origin).lon<136?null:captureCurrent().catch(()=>getCurrent),wx??fetchWeather(origin).catch(()=>null)
  ]);
  return Object.freeze({...ais,water,weather});
}

// Replay always materializes new ship states, never references from a previous run.
export function applyCapture(sim,record){
  const {snapshot,fetched,weather,water}=record;
  // fetchAIS has already checked for an empty/invalid source. A valid snapshot
  // entirely inside the clearance circle must yield zero ships, not a fallback.
  sim.traffic=readTraffic(snapshot,sim.ships,sim.own,true);
  const reports=initialReports(snapshot,sim.traffic,record.requestedIds);
  const epoch=record.target??fetched;
  const maxDelta=record.morning&&sim.traffic.length?
    Math.max(Math.abs(reports.first-epoch),Math.abs(reports.latest-epoch))/1000:null;
  sim.feed={real:!record.morning,morning:!!record.morning,fetched,...reports,
    target:record.target,failures:record.failures,maxDelta,
    weather:!sim.west&&record.morning&&epoch===fixedEpoch?morningWeather(sim.own):weather};
  setWater(sim,epoch-sim.time*1000,sim.west?.water??((_,x,z)=>water(epoch,x,z)));
  prepareVoyages(sim);
}

const deg=v=>String(Math.round(v)%360).padStart(3,'0')+'°';
export function renderFeeds(sim,t,tr,now,busy,defaultWind=8){
  const f=sim.feed, w=f.weather;
  const epoch=sim.epoch+sim.time*1000;
  const min=minutes(f.fetched??now,f.latest),max=minutes(f.fetched??now,f.first);
  t('clockJST',busy?'—':(f.morning?dateFmt.format(epoch).slice(0,4)+'/':'')+stamp(epoch));
  t('aisStatus',busy&&sim.historyDelay>0?tr('履歴照会まで ','Request in ')+sim.historyDelay+tr(' 秒 · API制限','s · API limit'):busy?tr('AIS・気象・表層流を取得中…','Loading AIS and forecasts…'):
    f.morning?tr('履歴AIS · ','Tracks · ')+sim.traffic.length+tr('隻 / 照会',' / ')+f.requestCount+tr('隻',' ships')+(f.failures?tr(' · 一部失敗',' · partial'):''):
    f.failed==='morning'?tr('履歴取得失敗 · 添付例で代用','History failed · file fallback'):
    f.failed?tr('取得失敗 · 実時間ではありません','Offline · Not real time'):
    f.real?tr('AIS 取得 ','AIS fetched ')+timeFmt.format(f.fetched)+' JST · '+sim.traffic.length+tr('隻',' ships'):
    tr('保存AIS · ','Saved AIS · ')+timeFmt.format(sim.epoch).slice(0,5)+tr('と時刻差あり',' time mismatch'));
  document.getElementById('aisStatus').classList.toggle('stale',!busy&&!f.real&&(!f.morning||!sim.traffic.length));
  t('aisAge',busy?'':f.morning?tr('取得 ','Fetched ')+stamp(f.fetched)+' JST':!f.latest?'':(f.real?tr('最新報告 ','Newest '):tr('添付・最新 ','File · latest '))+stamp(f.latest)+' JST');
  t('aisDelay',busy?'':!sim.traffic.length?tr('初期配置の対象船なし','No initial traffic'):f.morning?timeFmt.format(f.target).slice(0,5)+tr('との差 最大 ',' offset ≤ ')+f.maxDelta+tr('秒 · 一部のみ','s · partial'):f.real?tr('取得時の遅れ ','Age at capture ')+min+'–'+max+tr(' 分 · 更新なし',' min · frozen'):
    tr('取得時刻不明 · 最新報告は','Fetch unknown · latest ')+min.toLocaleString('en-US')+tr('分前',' min ago'));
  const c=sim.current;
  const dir=c?.direction==null?'—':deg(c.direction);
  t('projectionNote',busy?'':sim.mode==='encounter'&&!f.real&&!f.morning?tr('大型コンテナ船・巡視船は模擬船','Simulated container ship / JCG'):tr('航路追従・避航は推算','Simulated tracks'));
  t('currentStatus',busy?'':c?(c.live?tr('表層流予報 ','Forecast '):tr('表層流・保存予報 ','Saved forecast '))+dir+'  '+(c.speed/KNOT).toFixed(2)+' kt':
    tr('表層流　予報範囲外・未適用','Current unavailable · not applied'));
  document.getElementById('currentStatus').title=!busy&&c?c.source+' · '+stamp(c.time)+' JST · '+c.station.lat.toFixed(4)+'°N '+c.station.lon.toFixed(4)+'°E':'';
  const kind=w?.preset?(f.weatherMissing?tr('気象欠測・代用','Fallback'):tr('設定','Preset')):w?tr('気象推算 ','Model ')+timeFmt.format(w.time).slice(0,5):'';
  t('weatherStatus',busy?'':w?kind+' · '+(w.preset==='rough'?tr('荒天','Rough'):skyText(w.code,tr))+
    (w.temperature==null?'':' '+w.temperature.toFixed(1)+'°C')+' · '+(w.from==null?'':deg(w.from)+' ')+w.wind.toFixed(1)+' m/s':
    (f.real||f.morning?tr('気象取得不可 · ','No weather · '):'')+tr('設定風速 ','Preset wind ')+defaultWind+' m/s');
  const wx=document.getElementById('weatherStatus');
  const extra=document.getElementById('seaState');
  if(extra){
    const {wave,visibility,mmh,rain}=seaConditions(w);
    const precip=mmh!=null?mmh.toFixed(1)+' mm/h':rain?tr('雨量推定','Rain est.'):tr('降水量不明','Rain n/a');
    extra.textContent=busy||!w?'':tr('視程 ','Vis ')+Math.round(visibility/.9144).toLocaleString('en-US')+' yd · '+precip+' · '+(w.wave==null?tr('推定波 ','Est. '):tr('波 ','Wave '))+wave.toFixed(1)+' m';
    extra.title=w?(mmh!=null?tr('降水量は時間換算。','Rate equivalent. ')+(w.preset?'':(w.hourlyRain?'Open-Meteo hourly · ':'')+w.precipitation+' mm / '+w.interval/60+' min. '):tr('降水量は未取得。','Precipitation unavailable. '))+
      tr('画面の視程下限は547 yd。','Minimum display visibility 547 yd. ')+(w.waveTime?'Open-Meteo Marine · '+stamp(w.waveTime)+' JST':w.preset?tr('波高は設定値。','Preset wave height.'):tr('波高は風速から推定。','Wave height estimated from wind.')):'';
  }
  if(wx)wx.title=w?(w.preset?tr('設定値 · ','Preset · '):'Open-Meteo · ')+stamp(w.time)+' JST · '+w.lat.toFixed(4)+'°N '+w.lon.toFixed(4)+'°E'+
    tr(' · 風向は吹いてくる方位',' · wind from')+(w.cloud==null?'':tr(' · 雲量 ',' · Cloud ')+w.cloud+'%')+
    (w.visibility==null?'':tr(' · 視程 ',' · Visibility ')+Math.round(w.visibility/.9144).toLocaleString('en-US')+' yd'):'';
}
