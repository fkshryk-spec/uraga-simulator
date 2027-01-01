import {reportFor} from './traffic-labels.js';
import {predictCPA} from './cpa.js';
import {contactBearing,timeToCPA} from './bridge-readout.js';
import {formatDistance} from './distance.js';
import {shipLabel} from './ship-label.js';

const degrees=180/Math.PI;
// Only the fixed 20× binoculars are restricted. The wing lookout and 7×
// handheld binoculars are available on every player vessel.
export const canUseWing=p=>p?.model==='escort'&&[undefined,'escort','escort197','escort248','escort150','escort161','escort133','escort190'].includes(p.appearance);
export const opticFov=(normal,zoom)=>2*degrees*Math.atan(Math.tan(normal/(2*degrees))/zoom);
export const milPixel=(mil,focal)=>focal*Math.tan(mil/1000);
export function rangeByMil(height,ticks){
  return height>0&&ticks>0&&Number.isFinite(ticks)&&Number.isFinite(height/ticks*1000)?height/ticks*1000:null;
}
export const TICK=5,MAJOR=10;
export const tickLength=mil=>mil%MAJOR===0?8:4;
export function rangeByLength(length,heading,bearing,ticks){
  if(!Number.isFinite(heading)||!Number.isFinite(bearing)||heading<0||heading>360||bearing<0||bearing>360)return null;
  const aspect=Math.abs(Math.sin((heading-bearing)/degrees));
  return aspect<1e-6?null:rangeByMil(length*aspect,ticks);
}
function compass(canvas,az){
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,640,54);
  ctx.save();ctx.scale(2,2);
  ctx.font='12px Consolas,monospace';ctx.textAlign='center';ctx.fillStyle='#c5e6e8';
  for(let i=Math.ceil(az-19);i<=az+19;i++){
    const x=160+(i-az)*8;
    ctx.fillRect(x,0,1,i%5===0?10:5);
    if(i%5===0)ctx.fillText(String((i+360)%360).padStart(3,'0'),x,24);
  }
  ctx.fillStyle='#f6bc7c';ctx.fillRect(159,0,2,12);
  ctx.restore();
}
// One angular projection for both eyes. Only the periphery is shaded.
export function binocularField(w,h){
  const halfWidth=w*.496,ry=h*.496;
  const offset=halfWidth*(w<h ? .27 : .34),rx=halfWidth-offset;
  const centreHeight=ry*Math.sqrt(1-(offset/rx)**2);
  return {offset,rx,ry,halfWidth,centreHeight,
    contains:(x,y)=>Math.abs(x)<=w/2&&Math.abs(y)<=h/2&&
      ((Math.abs(x)-offset)/rx)**2+(y/ry)**2<=1};
}
export function reticleLimits(w,h,field,focal){
  // Keep the horizontal scale clear of the side panels, and the vertical
  // scale above the compass. Both use the same camera focal length.
  const compact=w<740||h<=530||w/h<=1.3;
  const x=Math.min(field.halfWidth-20,compact?w*.32:w/2-Math.max(190,Math.min(.17*w,246))-40);
  const y=Math.min((field.centreHeight-16)*.9,h/2-(compact?60:82));
  const ticks=px=>Math.max(0,Math.floor(1000*Math.atan(px/focal)));
  return {horizontal:ticks(x),vertical:ticks(y)};
}
function shadeEdges(c,w,h,field){
  const {offset,rx,ry}=field;
  c.save();
  c.fillStyle='rgba(3,15,24,.21)';
  c.fillRect(-w/2,-h/2,w,h);
  c.globalCompositeOperation='destination-out';
  for(const x of [-offset,offset]){
    c.save();
    c.translate(x,0);c.scale(rx,ry);
    const fade=c.createRadialGradient(0,0,.91,0,0,1.015);
    fade.addColorStop(0,'#000');
    fade.addColorStop(.55,'rgba(0,0,0,.88)');
    fade.addColorStop(1,'transparent');
    c.fillStyle=fade;c.fillRect(-1.02,-1.02,2.04,2.04);
    c.restore();
  }
  c.restore();
}
function drawGlass(canvas,fov){
  const w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d'),field=binocularField(w,h);
  const focal=h*.5/Math.tan(fov/(2*degrees));
  c.scale(scale,scale);c.translate(w/2,h/2);
  shadeEdges(c,w,h,field);
  const {horizontal,vertical}=reticleLimits(w,h,field,focal);
  c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+Math.max(10,Math.min(15,field.centreHeight*.039))+'px Consolas,monospace';
  const labels=[];
  c.beginPath();
  for(const s of [-1,1]){
    for(let i=TICK;i<=Math.max(horizontal,vertical);i+=TICK){
      const p=s*milPixel(i,focal),l=tickLength(i);
      if(i<=horizontal){
        c.moveTo(p,-l);c.lineTo(p,l);
        if(i%MAJOR===0)labels.push([i,p,19]);
      }
      if(i<=vertical){
        c.moveTo(-l,p);c.lineTo(l,p);
        if(i%MAJOR===0)labels.push([i,-22,p]);
      }
    }
    c.moveTo(3*s,0);c.lineTo(milPixel(horizontal,focal)*s,0);
    c.moveTo(0,3*s);c.lineTo(0,milPixel(vertical,focal)*s);
  }
  c.lineWidth=2.45;c.strokeStyle='rgba(241,250,249,.64)';c.stroke();
  c.lineWidth=1.25;c.strokeStyle='#0b1922';c.stroke();
  c.lineWidth=2.2;c.strokeStyle='#f1f7f4b0';c.fillStyle='#0a171d';
  for(const [n,x,y] of labels){c.strokeText(n,x,y);c.fillText(n,x,y);}
  c.beginPath();c.arc(0,0,1.24,0,Math.PI*2);c.fill();
  return {field,focal};
}
export function createOptics({view,getSim,getBow,switchBow,invalidate,tr}){
  const $=id=>document.getElementById(id);
  const ui=$('optics'),canvas=$('opticMask');
  let factor=0,saved,details=true,lastKey='',lens,lastTime=-1;
  let eyeHeight=0,bearing=0;
  $('scopeTools').onclick=()=>{
    const open=ui.classList.toggle('toolsOpen');
    $('scopeTools').setAttribute('aria-expanded',String(open));
  };
  function read(){
    const method=$('opticMethod').value,length=method==='length',dip=method==='dip';
    const n=id=>$(id).valueAsNumber;
    const result=length?rangeByLength(n('opticLength'),n('opticCourse'),$('opticBearing').value?n('opticBearing'):bearing,n('opticMils')):
      rangeByMil(dip?eyeHeight:n('opticHeight'),n('opticMils'));
    $('opticLength').parentNode.hidden=!length;
    $('opticHeight').parentNode.hidden=dip||length;
    $('opticAngles').hidden=!length;
    $('opticEye').textContent=tr('眼高 ','Eye ')+eyeHeight.toFixed(2)+' m';
    $('opticBearing').placeholder=bearing.toFixed(1);
    $('opticFormula').textContent=length?tr('全長 × |sin(船首方位 − 真方位)| × 1000 ÷ 横ミル','Length × |sin(heading − bearing)| × 1000 ÷ horizontal mil'):
      dip?tr('眼高 × 1000 ÷ 縦ミル','Eye height × 1000 ÷ vertical mil'):tr('目標の高さ × 1000 ÷ 縦ミル','Height × 1000 ÷ vertical mil');
    $('opticNote').textContent=length?tr('船首から船尾まで。方位の空欄は視野中心。正面や真後ろでは不正確です。','Bow to stern. Blank bearing uses centre of view. Unreliable end-on.'):
      dip?tr('水平線から目標の水線まで。近距離の近似です。遠くでは地球の丸みや屈折で誤差が増えます。','Horizon to waterline. Flat approximation. Curvature and refraction matter at long range.'):
      tr('高さが分かる部分の上下を読みます。距離は概算です。','Read the vertical span of a known height. Approximate range.');
    $('opticRange').textContent=result==null?'—':tr('約 ','≈ ')+result.toLocaleString('en-US',{maximumFractionDigits:1})+' m';
  }
  $('opticMethod').onchange=()=>{
    $('opticMils').value='';read();$('opticMethod').blur();
  };
  for(const id of ['opticHeight','opticMils','opticCourse','opticLength','opticBearing']){
    $(id).oninput=read;
    $(id).onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key!=='Escape')e.stopPropagation();};
  }
  function close(){
    if(!factor)return;
    factor=0;view.opticalZoom(1);ui.hidden=true;document.body.classList.remove('usingOptics');
    if(!saved.bow)switchBow(false,true);
    view.restoreSight(saved.sight);
    $('glasses').setAttribute('aria-pressed','false');
    invalidate();
  }
  function set(power=7){
    if(!view.opticalState())return;
    if(power===20&&!canUseWing(getSim().own.spec))return;
    if(!factor){
      saved={bow:getBow(),sight:view.saveSight()};
      if(!saved.bow)switchBow(true,true);
      ui.hidden=false;document.body.classList.add('usingOptics');
      $('glasses').setAttribute('aria-pressed','true');
    }
    factor=power;view.opticalZoom(power);
    $('scope20').hidden=!canUseWing(getSim().own.spec);
    for(const n of [7,20])$('scope'+n).setAttribute('aria-pressed',String(n===power));
    lastTime=-1;lastKey='';read();invalidate();
  }
  $('glasses').onclick=()=>factor?close():set();
  $('scope7').onclick=()=>set(7);$('scope20').onclick=()=>set(20);
  $('exitGlass').onclick=close;
  $('scopeLabels').onclick=()=>{
    details=!details;
    $('scopeLabels').setAttribute('aria-pressed',String(details));
    document.body.classList.toggle('hideSightLabels',!details);
    $('opticMark').hidden=true;$('opticContact').hidden=true;lastTime=-1;invalidate();
  };
  return {
    close,get active(){return factor>0;},
    key(k){
      if(k==='KeyZ'){if(factor)close();else set();return true;}
      if(!factor)return false;
      if(k==='Escape'){close();return true;}
      if(k==='Digit7'||k==='Digit2'){set(k==='Digit7'?7:20);return true;}
      return false;
    },
    update(){
      if(!factor)return;
      const sim=getSim();
      if(!getBow()||sim.ended||sim.atPark||(factor===20&&!canUseWing(sim.own.spec))){close();return;}
      const state=view.opticalState();
      if(!state){close();return;}
      const {yaw,fov,eye}=state,key=[innerWidth,innerHeight,fov,devicePixelRatio].join(':');
      if(key!==lastKey){
        lastKey=key;lens=drawGlass(canvas,fov);
        $('opticStep').textContent=tr('短 5・長 10 ミル','Short 5 · Long 10 mil');
      }
      const heading=(yaw*degrees%360+360)%360;
      $('opticHeading').textContent=(Math.round(heading*10)%3600/10).toFixed(1).padStart(5,'0')+'°';
      const nextEye=Math.round(eye.y*100)/100,nextBearing=Math.round(heading*10)%3600/10;
      if(nextBearing!==bearing||lastTime<0)compass($('opticCompass'),nextBearing);
      if(nextEye!==eyeHeight||nextBearing!==bearing){eyeHeight=nextEye;bearing=nextBearing;read();}
      if(!details||lastTime>=0&&Math.abs(lastTime-sim.time)<.12&&lastTime!==sim.time)return;
      lastTime=sim.time;
      let target=null,nearest=Infinity;
      for(const t of view.opticalContacts){
        if(!t.active)continue;
        const dx=t.x-eye.x,dz=t.z-eye.z,angle=Math.atan2(dx,-dz)-yaw;
        const range=Math.hypot(dx,dz),diff=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)));
        if(diff>Math.atan2(lens.field.halfWidth,lens.focal)+Math.atan2(t.spec.length/2,range)||diff>=nearest)continue;
        if(!view.inScope(t,lens.field))continue;
        target=t;nearest=diff;
      }
      const el=$('opticContact');el.hidden=!target;
      const mark=target?null:view.pickAid(innerWidth/2,innerHeight/2);
      $('opticMark').hidden=!mark;
      if(mark)$('opticMark').textContent=tr(mark.name,mark.en||mark.name);
      if(!target)return;
      const cp=predictCPA(sim,target,reportFor(sim,target)),az=contactBearing(sim.own,target).truth;
      $('opticName').textContent=shipLabel(target.name,target.id)||String(target.id);
      $('opticMotion').textContent=az+'   '+formatDistance(Math.hypot(target.x-sim.own.x,target.z-sim.own.z))+
        '\nCPA '+formatDistance(cp?.distance)+'   TCPA '+timeToCPA(cp?.seconds);
    }
  };
}
