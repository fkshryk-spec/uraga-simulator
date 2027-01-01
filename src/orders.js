import {KNOT,stepBoat,fastHelm,setPivot,isMerchant,merchantGear,rudderRange} from './dynamics.js';
// 一段の機関指示と実速力を区別する。機関の応答は dynamics.js で計算する。
const civil=['極微速','微速','半速','全速'],en=['Dead slow','Slow','Half','Full'];
const escort=['微速','半速','原速','強速','一戦','二戦','三戦','四戦'];
// Red/black orders are relative to the selected telegraph order, never cumulative.
export const TRIMS=Object.freeze([-30,-25,-20,-15,-10,-5,0,5,10,15,20,25,30]);
export function trimmedSpeed(spec,base,trim){
  if(!TRIMS.includes(trim)||(!base && trim!==0))return null;
  const magnitude=Math.abs(base)+trim/10;
  const limit=base<0?spec.reverseKnots:spec.maxKnots;
  if(magnitude<0 || magnitude>limit)return null;
  return Math.sign(base)*magnitude;
}
export const escortAngles=(knots=0)=>Math.abs(knots)>=20?[-20,-10,0,10,20]:[-30,-15,0,15,30];
// IMO A.918(22) A2/1. A separate 30° button is a simulator addition.
export function wheelOrder(angle){
  if(angle===0)return 'Midships';
  const a=Math.abs(angle),side=angle<0?'Port':'Starboard';
  if(a===35)return 'Hard-a-'+side.toLowerCase();
  if(a===30)return side+' 30°';
  const n={5:'five',10:'ten',15:'fifteen',20:'twenty',25:'twenty-five'}[a];
  return side+' '+(n??a+'°');
}
export function orders(p,knots=0){
  const navy=p.model==='escort', cargo=isMerchant(p);
  const ahead=p.telegraph?.ahead??(navy?[6,9,12,15,18,21,24,27,30]:cargo?[3,6,12,p.maxKnots]:[3,6,9,12,18,25,35]);
  const astern=p.telegraph?.astern??(navy?[6,9,12,15]:cargo?[2,4,6,p.reverseKnots]:[3,6,10]);
  const describe=(v,i,sign)=>{
    const display=p.telegraph?.speedDisplay;
    if(display==='numeric'||(display==='numericExceptTop'&&(sign<0||i<ahead.length-1))){
      return {v:v*sign,ja:v+' kt',en:v+' kt',speedOnly:true};
    }
    if(sign>0&&navy&&i===ahead.length-1)return {v,ja:'最大戦速',en:'Flank'};
    if(sign>0&&p.appearance==='kurofune'&&i>=3)return {v,ja:i===3?'航海速力':'前進一杯',en:i===3?'Cruise':'All ahead full'};
    if(p.guardType&&sign>0&&i>=4)return {v,ja:i===4?'模擬巡航':'設定上限',en:i===4?'Sim cruise':'Cap'};
    if(merchantGear(p)){
      if((p.appearance==='liner1912'||p.appearance==='icebreaker'||p.serviceKnots)&&sign>0&&i>=4)return {v,ja:i===4?'航海速力':'最大速力',en:i===4?'Cruise':'Max'};
      const ja=sign>0?['極微速力','微速力','半速力','港内全速力','航海全速力']:['極微速力','微速力','半速力','全速力'];
      return {v:v*sign,ja:ja[i],en:i===4?'Nav. full':en[i]};
    }
    return {v:v*sign,ja:navy?escort[i]:cargo?civil[i]:v+' kt',en:cargo?en[i]:v+' kt'};
  };
  const angles=navy?escortAngles(knots):merchantGear(p)||p.mainRudder?
    [-35,-30,-25,-20,-15,-10,-5,0,5,10,15,20,25,30,35].filter(a=>Math.abs(a)<=rudderRange(p)):
    [-30,-20,-15,-10,-5,0,5,10,15,20,30];
  return {navy,cargo,angles,
    ahead:ahead.map((v,i)=>describe(v,i,1)),astern:astern.map((v,i)=>describe(v,i,-1))};
}
export function commandSpeed(b,knots){
  if(b.pivot)setPivot(b,0);
  const max=knots<0?b.spec.reverseKnots:b.spec.maxKnots;
  b.throttle=Math.sign(knots)*Math.min(1,Math.abs(knots)/max);
}
export function commandPivot(b,direction){
  if(!setPivot(b,direction))return false;
  if(direction){
    b.steady=b.counter=null;
    b.helm=b.rudder=0;
  }
  return true;
}
export function indicated(b){if(b.spec.steam||b.spec.appearance==='destroyer118b')return Math.round(b.throttle*(b.throttle<0?b.spec.reverseKnots:b.spec.maxKnots)*100)/100;return Math.round(b.throttle*(b.throttle<0?b.spec.reverseKnots:b.spec.maxKnots)*10)/10;}
export function trialPower(p,kt){
  if(!p.steadyIhp||kt<0)return null;
  for(let i=1;i<p.steadyIhp.length;i++){
    const [a,u]=p.steadyIhp[i-1],[d,v]=p.steadyIhp[i];
    if(kt<=d)return Math.round(u+(v-u)*(kt-a)/(d-a));
  }
  return null;
}
export function engineResponse(b,en=false){
  if(!b.throttle&&!b.pivot&&Math.abs(b.speed)>KNOT&&(
    b.spec.appearance==='ferry145'&&b.mainPitch===0||
    b.spec.appearance==='ferry144'&&b.portPitch===0&&b.starboardPitch===0))
    return en?'CPP 0 · weak helm':'翼角0・舵効低下';
  if(b.steamWait>0)return (en?'Order delay ':'伝令待ち ')+Math.ceil(b.steamWait)+(en?' s':' 秒');
  if(b.spec.steam&&b.throttle*b.spec.maxKnots>b.spec.steam.naturalKt)return (en?'Forced ':'強圧通風 ')+Math.round(b.draught*100)+'%';
  const left=b.spec.shiftDelay-b.neutralTime;
  if(b.shaft&&Math.sign(b.throttle)===-b.shaft&&left>0)
    return (en?'Reversing ':'反転待ち ')+Math.ceil(left)+(en?' s':' 秒');
  const hp=trialPower(b.spec,b.speed/KNOT);
  if(hp&&b.throttle>0)return (en?'Est. ':'定速換算 ')+hp+' ihp';
  const pct=Math.round(100*b.thrust);
  if(!pct&&!b.throttle)return Math.abs(b.speed)>=.05*KNOT?(en?'Coasting':'惰力航行'):(en?'Stopped':'停止中');
  return (en?'Thrust ':'推力 ')+(pct>0?'+':'')+pct+'%';
}
export function commandHelm(b,angle){
  const fine=b.spec.coastal499&&Number.isInteger(angle)&&Math.abs(angle)<=rudderRange(b.spec);
  if(!fine&&!orders(b.spec,b.speed/KNOT).angles.includes(angle))return;
  b.steady=null;
  const old=b.helm||0;
  b.helm=angle;
  b.counter=null;
  const assisted=b.spec.model==='escort'||isMerchant(b.spec);
  if(!angle && old && assisted && Math.abs(b.yawRate)>.00005 && Math.abs(b.speed)>.05*KNOT){
    const sign=Math.sign(b.yawRate);
    b.rudder=-sign*Math.sign(b.speed)*(Math.abs(old)===15?7:Math.abs(old)/2);
    b.counter={sign,shaft:Math.sign(b.speed),order:Math.abs(old)};
  } else b.rudder=angle;
}

// Project the ship's rate of turn at the instant the blade would reach
// midships if we ordered it there now. This uses the same flow lag,
// position feedback, propulsion and yaw dynamics as the actual boat.
function yawAfterReturn(b){
  const trial={...b, rudder:0};
  for(let i=0;i<60*20 && (trial.actualRudder || trial.rudderVelocity);i++){
    stepBoat(trial,1/60);
  }
  return trial.yawRate*b.counter.sign;
}

export function settleHelm(b){
  if(!b.counter){
    if(b.helm && b.spec.model==='escort'){
      const size=Math.abs(b.helm);
      const target=fastHelm(b.spec,b.speed)?(size<=15?10:20):(size===30?30:15);
      b.helm=b.rudder=Math.sign(b.helm)*target;
    }
    return;
  }
  const {sign,shaft}=b.counter;
  if(b.speed*shaft<=.05*KNOT){
    b.rudder=0;
    b.counter=null;
    return;
  }
  if(b.rudder){
    if(fastHelm(b.spec,b.speed)){
      const cap=b.counter.order<=15?5:10;
      b.rudder=-sign*shaft*Math.min(Math.abs(b.rudder),cap);
    }
    if(b.actualRudder*shaft*sign<=0){
      const projected=yawAfterReturn(b);
      // One step of anticipation avoids a small swing through zero.
      const margin=Math.max(0,(b.counter.last??projected)-projected);
      if(projected<=margin)b.rudder=0;
      b.counter.last=projected;
    }
  }
  if(!b.rudder && !b.actualRudder && Math.abs(b.yawRate)<1e-5){
    b.yawRate=0;
    b.counter=null;
  }
}
