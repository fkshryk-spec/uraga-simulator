import ships from '../data/ships.json' with {type:'json'};
import {configure199,driveChoices199} from './ferry199-drive.js';
import {createBoat, setCruise, stepBoat, rudderRange, trialHelm} from './dynamics.js';
import {commandHelm, commandSpeed, settleHelm} from './orders.js';
import {STEP} from './simulation.js';
import {shipHeight} from './ship-height.js';
import {sourceLedger} from './ship-sources.js';

// Open-water comparisons only. Run a fresh boat for each trial. No live
// helm, environment, time compression, anchor, tug or traffic is involved.
const cache=new WeakMap();
const limit=Math.ceil(3600/STEP);
function stopTrial(spec,knots){
  const b=setCruise(createBoat(spec),knots);
  commandSpeed(b,-spec.reverseKnots);
  let track=0;
  for(let i=0;i<limit;i++){
    const {x,z,speed}=b;
    stepBoat(b,STEP);
    const segment=Math.hypot(b.x-x,b.z-z);
    if(b.speed<=0){
      const part=speed/(speed-b.speed);
      return {metres:track+segment*part,seconds:(i+part)*STEP};
    }
    track+=segment;
  }
  return null;
}
function turnTrial(spec){
  // Compare each coastal model at its own service speed with full helm.
  // Existing models retain their original 12 kt / 30° trials.
  const knots=Math.min(spec.maxKnots,spec.mainRudder?.trialKnots??(spec.coastal499?spec.serviceKnots:spec.cutter?6:12));
  const b=setCruise(createBoat(spec),knots);
  const angle=spec.coastal499?rudderRange(spec):trialHelm(spec);
  commandHelm(b,angle);
  let advance,transfer;
  // At 000° the original course is along -z and starboard is +x.
  for(let i=0;i<limit;i++){
    const {heading,x,z}=b;
    stepBoat(b,STEP);
    settleHelm(b);
    if(heading<Math.PI/2 && b.heading>=Math.PI/2){
      const part=(Math.PI/2-heading)/(b.heading-heading);
      advance=-(z+part*(b.z-z));
      transfer=x+part*(b.x-x);
    }
    if(b.heading>=Math.PI){
      const part=(Math.PI-heading)/(b.heading-heading);
      return {knots,angle,advance,transfer,tactical:x+part*(b.x-x)};
    }
  }
  return null;
}
export function performanceTrials(spec){
  if(!spec?.reverseKnots)return null; // traffic-only contact
  if(!cache.has(spec)){
    // setCruise limits a 12 kt request to the ship's maximum. Never label
    // the 11.5 kt tanker as having actually run 12 kt. Use 11 kt to compare.
    const stop12=stopTrial(spec,Math.min(12,spec.maxKnots));
    const compareKnots=spec.cutter?Math.min(6,spec.maxKnots):spec.maxKnots<12?Math.floor(spec.maxKnots):12;
    cache.set(spec,{turn:turnTrial(spec),stop12,compareKnots,
      compareStop:compareKnots===12?stop12:stopTrial(spec,compareKnots),
      stopMax:spec.maxKnots<=12?stop12:stopTrial(spec,spec.maxKnots)});
  }
  return cache.get(spec);
}

function propulsor(p,tr){
  if(p.model==='pinnace')return tr('櫂14本／帆走（2本マスト・4枚帆）','14 oars or four sails on two masts');
  if(p.cutter)return tr('櫂12本／帆走','12 oars or sail');
  if((p.carrierPeriod||p.periodExtra))return p.shaftCount===4?tr('蒸気タービン4軸・推力一括','Four turbine shafts · combined thrust'):
    p.propulsion==='steam-turbine-diesel'?tr('蒸気タービン・ディーゼル2軸','Twin shafts · steam turbines and diesel'):
    tr('蒸気タービン2軸','Twin shafts · steam turbines');
  if(p.guardType)return tr(...p.driveLabel)+(p.bowJet?tr('・船首スラスター',' · bow thruster'):'');
  if(p.cadet)return (p.squareRig?tr('4檣バーク・2軸','Four-masted barque · twin '):tr('ディーゼル1軸・船首スラスター','Single shaft · bow thruster'))+' '+p.pitch;
  if(p.patrol)return tr('ディーゼル2基・可変ピッチ2軸・船首スラスター','Twin diesel CPP · bow thruster');
  if(p.mainRudder)return tr('蒸気タービン4軸・15万馬力・主舵操舵（副舵中央）','Four turbine shafts · 150,000 PS · main rudder, auxiliary amidships');
  if(p.model==='jetfoil30')return tr('ウォータージェット2基・偏向器・船首スラスター','Twin waterjets, deflectors and bow thruster');
  if(p.appearance==='container400')return tr('1軸・固定ピッチ、船首スラスター2基一括','Single FPP · paired bow thrusters, common control');
  if(p.coastal499)return p.joystick?
    tr('1軸・ベクツイン舵とバウスラスター（接岸時ジョイスティック）','Single shaft · Vectwin rudders and bow thruster (docking joystick)'):
    tr('1軸・通常舵とバウスラスター','Single shaft · conventional rudder and bow thruster');
  if(p.appearance==='lng')return tr('蒸気タービン1基・推力1系統','One steam turbine · one thrust channel');
  if(p.appearance==='izu118')return tr('主機1軸＋電動アジマス・二重反転','Diesel shaft + electric azimuth · CRP');
  if(p.appearance==='cargoFerry121')return tr('1軸・可変ピッチ','Single shaft · CPP');
  if(p.appearance==='ferry73')return tr('2軸固定ピッチ想定・バウスラスター7 tf','Twin FPP assumed · 7 tf bow thruster');
  if(p.appearance==='ferry145')return tr('1軸・船首と船尾にスラスター','One shaft · bow and stern thrusters');
  if(p.appearance==='roro')return tr('2軸・2舵想定','Twin screw and twin rudder assumed');
  if(p.appearance==='bunker95'||p.appearance==='cable')return tr('2軸・可変ピッチ','Twin CPP');
  if(p.appearance==='ferry144')return tr('等価2軸（参考船は1軸・可変ピッチ）','Twin equivalent (reference ship: single CPP)');
  if(p.appearance==='ferry199')return tr(...driveChoices199[p.propulsion199]);
  if(p.appearance==='ferry224')return tr('等価2軸（参考船は反転式ポッド併用）','Twin equivalent (reference ship: CRP pod)');
  if(p.propulsion==='direct-diesel')return tr('ディーゼル直結・推力1系統','Direct diesel · one thrust channel');
  if(p.propulsion==='outboard')return tr('船外機','Outboard');
  if(p.propulsion==='steam-sidewheel')return tr('蒸気外輪','Steam paddle wheels');
  if(p.shafts===3)return tr('3軸（推力は一括）','Three shafts · combined thrust');
  if(p.twinShaft)return p.propulsion?.includes('cpp')?tr('2軸・可変ピッチ想定','Twin CPP assumed'):tr('2軸','Twin shafts');
  if(p.appearance==='usCruiser')return tr('2軸相当・推力一括','Two shafts · combined thrust');
  if(p.appearance==='usCarrier'||p.appearance==='carrier337')return tr('4軸相当・推力一括','Four shafts · combined thrust');
  return tr('推力一括','Combined thrust');
}

// Text and labels come from the local fleet register only. The caller
// supplies its distance preference (a formatter taking metres).
export function performanceCard(ship,en=false,formatDistance=m=>Math.round(m)+' m'){
  const spec=typeof ship==='string'?ships[ship]:ship?.spec??ship;
  const id=(spec?.carrierPeriod||spec?.periodExtra)?spec.appearance:Object.keys(ships).find(k=>ships[k]===spec||ships[k].name===spec?.name);
  const p=id==='ferry199'?configure199(ships[id],spec.propulsion199):ships[id],data=performanceTrials(p);
  if(!data)return '';
  const tr=(ja,english)=>en?english:ja;
  const name=(sourceLedger.vessels[id]?.name[en?1:0]??p.name)+((p.carrierPeriod||p.periodExtra)?' · '+(p.carrierPeriod||p.periodExtra):'');
  const {turn,compareKnots,compareStop,stopMax}=data;
  const row=(label,value)=>'<tr><th scope="row">'+label+'</th><td>'+value+'</td></tr>';
  const measure=metres=>Number.isFinite(metres)?formatDistance(metres):'—';
  const stop=(speed,result)=>row(tr('停止距離・時間','Stop')+' · '+speed+' kt',
    result?measure(result.metres)+' / '+result.seconds.toFixed(1)+tr(' 秒',' s'):'—');
  const helm=rudderRange(p)+'°'+(p.model==='escort'?tr('（20 kt以上は20°）',' (20° at 20 kt or above)'):'');
  const direction=p.cutter?tr('対象外（櫂走）','Not applicable · oars'):p.model==='jetfoil30'?tr('対象外（逆噴射）','Not applicable · reverse jets'):
    tr('未反映（舵中央・静水では回頭なし）','Not modelled · no swing in still water at midships');
  const note=p.guardType?tr(...p.speedNote)+tr(' 実船の旋回・停止を保証しません。',' Handling is estimated.'):p.cadet?tr('機走での試算。帆走中は風や帆の状態で異なります。','Estimated under power. Wind and sail trim change the results.'):p.patrol?tr('操船専用。巡航14 kt、最高25 ktは公表値。船型は独自設計、旋回・停止・後進と操舵応答は推定。','Ship handling only. Published cruise 14 kt, maximum 25 kt. Original hull. Turning, stopping, astern speed and steering response are estimates.'):p.appearance==='ferry73'?tr('鳥羽・伊良湖間のカーフェリー。満載喫水3.811 m。速力は公表航海速力が上限。操船応答と船体形状は推定。','Toba–Irago car ferry. Loaded draft 3.811 m. Speed capped at service speed. Handling and hull form estimated.'):p.appearance==='bunker95'?tr('旅客船に横付けする補給船です。推進・速力・操船と補給は推定です。','Bunker vessel for alongside exercises. Estimated drive, speed, handling and transfer.'):p.appearance==='container400'?tr(
    '横24列・24,346 TEU級。喫水16.5 m（試験軽載15.4 m）、主機65,000 kW、船首スラスター3,000 kW×2、操船性能は模擬用の推定です。',
    '24 rows, 24,346 TEU class. Assumed draft 16.5 m (15.4 m light trial), 65 MW engine, two 3 MW bow thrusters and simulated manoeuvring.'):p.appearance==='pctc'?tr(
    '名古屋港から完成車を運ぶ大型船です。7,000台は基準車換算。喫水・速力・操船性能と船首スラスターは推定です。',
    'Vehicle exports from Nagoya. Capacity in standard cars. Draft, speed, handling and bow thruster are estimated.'):p.appearance==='roro'?tr(
    '車両を運ぶ貨物船です。航海速力を上限とし、停止は別の167m級RORO船、旋回・機関応答は既存船型から推定しました。',
    'Vehicle cargo ship. Speed capped at service speed. Stopping estimated from another 167 m ro-ro ship. Turning and engine response from existing models.'):p.appearance==='cable'?tr(
    '通常航行を想定し、旧資料の計画満載喫水を採用。航海速力を上限とし、操船性能は推定です。敷設作業と自動定点保持は未実装です。',
    'Underway with the brochure design draft. Speed is capped at service speed. Handling is estimated. Cable operations and dynamic positioning are not modelled.'):p.appearance==='izu118'?tr(
    'コンテナ38個、沿海区域1,343名。船首スラスター2基を一括操作し、離着岸では船尾ポッドを別操作。航海速力20 ktを上限とし、操船性能は推定。',
    '38 containers and 1,343 coastal passengers. Paired bow thrusters and independent stern azimuth in docking mode. Capped at 20 kt service speed. Handling estimated.'):p.appearance==='cargoFerry121'?tr(
    '右舷船尾に荷役用ランプがあります。航海19 kt・上限21.5 kt、旋回・停止・機関応答は模擬用の推定です。',
    'Aft starboard ramp. Cruise at 19 kt, speed limit of 21.5 kt, turning, stopping and engine response are simulation estimates.'):p.coastal499?tr(
    '国内専用の模擬船です。航海速力を上限とし、船型別の旋回・停止・機関応答は推定です。接岸補助を使わずに計測しました。',
    'Domestic simulation model. Speed is capped at service speed. Estimated turning, stopping and engine response measured without berthing assistance.'):p.appearance==='cape290'?tr(
    '夏期満載を想定し、航海速力を演習上限に採用。旋回・停止・機関応答は、ばら積み船190m級とVLCC 330m級から全長に応じて補間した推定です。プロペラの回転方向は未確認です。',
    'Summer load draft with speed capped at service speed. Handling is estimated by length interpolation between the 190 m bulker and 330 m VLCC. Propeller handedness is unverified.'):p.appearance==='lng'?tr(
    '満載時を想定し、航海速力を演習上限に採用。操船性能はタンカー180m級とVLCC 330m級の設定から全長に応じて補間した推定です。軸数と回転方向は未確認です。',
    'Loaded condition with speed capped at service speed. Handling is estimated by length interpolation between the 180 m and 330 m tanker models. Shaft count and propeller handedness are unverified.'):p.propulsion==='direct-diesel'?tr(
    '右回りの固定ピッチ単軸船では一般に後進時に船尾が左舷へ振れ、船首が右に回ります。この船型の回転方向と横力は未確認です。',
    'A single right-handed fixed-pitch propeller generally swings the stern to port and bow to starboard in reverse. Handedness and force are unverified for this model.'):'';
  return '<section class="performance-card"><h3>'+name+'</h3><p>'+
    tr('静水でのシミュレーション推定値。実航海には使用不可。','Estimates from still-water simulations. Not for navigation.')+
    '</p><table><tbody>'+
    row(tr('全長 × 幅 / 基準喫水','Length × beam / nominal draft'),p.length+' × '+p.beam+' m / '+p.draft+' m'+(p.draftEstimate?tr('（推定）',' (est.)'):'')) +
    row(tr('模型の水面上高','Model air draft'),(shipHeight(p).height??'—')+tr(' m（実船は未確認）',' m (real vessel unknown)'))+
    (id==='container400'?row(tr('総トン数 / 載貨重量','Gross tonnage / deadweight'),p.gt.toLocaleString('en-US')+' GT / '+p.deadweightTons.toLocaleString('en-US')+' DWT'):'')+
    (p.coastal499?row(tr('総トン数','Gross tonnage'),'499 GT'+(p.teu?' · '+p.teu+' TEU':'')):'')+
    (['izu118','cargoFerry121'].includes(p.appearance)?row(tr('総トン数 / 旅客定員','Gross tonnage / passengers'),p.gt+' GT / '+p.passengerCapacity+tr('名','')):'')+
    (p.appearance==='bunker95'||p.appearance==='roro'||p.appearance==='ferry73'||p.appearance==='ferry145'||p.appearance==='cable'||p.appearance==='pctc'?row(tr('総トン数','Gross tonnage'),p.gt.toLocaleString('en-US')+' GT'):'')+
    row(tr('推進方式（演習）','Propulsion model'),propulsor(p,tr))+
    row(tr('最大舵角 / 転舵速度上限','Helm limit / peak rate'),helm+' / '+p.rudderRate+tr('°/秒','°/s'))+
    row(tr('前進 / 後進上限','Ahead / astern limits'),p.maxKnots+' / '+p.reverseKnots+' kt')+
    row(tr('推力時定数 / 反転待ち','Thrust lag / reversing delay'),p.thrustLag+' / '+p.shiftDelay+tr(' 秒',' s'))+
    row(tr('進出距離 / 横距（90°）','Advance / transfer (90°)'),measure(turn?.advance)+' / '+measure(turn?.transfer))+
    row(tr('戦術旋回径（180°）','Tactical diameter (180°)'),measure(turn?.tactical))+
    stop(compareKnots,compareStop)+(p.maxKnots===compareKnots?'':stop(p.maxKnots,stopMax))+
    row(tr('後進時の横圧力','Prop walk astern'),direction)+
    '</tbody></table><p>'+(p.cutter?tr('畳帆・櫂走時の推定値。水面上高は帆装時。','Estimated under oars with sails stowed. Height includes the rig. '):'')+tr(
      '旋回は対水'+turn.knots+' ktから右舵'+turn.angle+'°。停止は舵中央で最大後進を指示し、前進速力がゼロになるまでの航跡長と時間です。',
      'Turn at '+turn.knots+' kt through water with '+turn.angle+'° starboard helm. Stops show track reach and time from full astern order at midships to zero headway.')+
    '</p>'+(p.model==='jetfoil30'?'<p>'+sourceLedger.vessels[id].note[en?1:0]+' '+tr(
      '喫水は翼を上げた状態。舵角は艇走時の偏向器と翼走時の旋回指令を表す換算値です。',
      'Draft with foils raised. Helm angles represent deflection on the hull and turn demand on the foils.')+'</p>':note?'<p>'+note+'</p>':'')+'<p>'+tr(
      '無風・無波・無流。通常航行の風圧による横流れを除外。浅水による操縦性の変化と船体沈下は未反映。資料は「出典」の「船舶の諸元と出典」に掲載。',
      'No wind, waves or current. Trials exclude wind drift. Shallow-water handling and squat are not modelled. See Sources › Vessel specifications and sources.')+
    '</p></section>';
}
