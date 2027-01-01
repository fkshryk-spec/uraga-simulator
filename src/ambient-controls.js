import {ambientState,createAmbience} from './ambience.js';
import {signalContext} from './whistle.js';
import {fogSound} from './fog-signals.js';
import {foreignFeatures} from './overseas.js';
import {projectedMarks} from './zones.js';
import {westernMarks} from './west-marks.js';

export function setupAmbience(tr){
  const $=id=>document.getElementById(id);
  const open=$('ambienceOpen'),panel=$('ambiencePanel'),volume=$('ambienceVolume');
  const toggle=$('ambienceToggle'),enabled=$('launchSound');
  let muted=false,previous=Number(volume.value),voyage=false;
  let mix=null,ctx=null,next=0,failed=false;

  function labels(){
    const value=Number(volume.value);
    enabled.checked=!muted;
    open.classList.toggle('silent',muted);
    const title=tr('環境音','Ambient sound');
    open.title=tr('船橋の音・環境音・水先人の助言','Bridge sounds, ambience & pilot advice');
    open.setAttribute('aria-label',open.title);
    $('ambienceLabel').textContent=title;
    $('ambienceValue').textContent=value+'%';
    volume.style.setProperty('--level',value+'%');
    volume.setAttribute('aria-valuetext',value+'%');
    toggle.textContent=muted?tr('消音を解除','Unmute'):tr('消音','Mute');
    toggle.setAttribute('aria-pressed',String(muted));
    $('ambienceStatus').textContent=failed?tr('音声を再生できません','Audio unavailable'):
      tr('波・雨・風・機関音','Waves, rain, wind and engine');
  }
  function quiet(){
    try{mix?.stop();}catch{/* A closed audio device must not affect sailing. */}
    mix=null;next=0;
  }
  function close(){
    panel.hidden=true;
    open.setAttribute('aria-expanded','false');
  }
  function unlock(){
    if(!voyage||muted||document.hidden||ctx?.state==='running'&&!failed)return;
    // Share the whistle context. Only request or resume it on a gesture.
    ctx=signalContext();
    failed=!ctx;
    labels();
  }
  function mute(value){
    muted=value;
    if(muted)quiet();
    else{
      if(!Number(volume.value))volume.value=previous;
      unlock();
    }
    next=0;labels();
  }
  enabled.onchange=()=>mute(!enabled.checked);
  toggle.onclick=()=>mute(!muted);
  volume.oninput=()=>{
    if(Number(volume.value))previous=Number(volume.value);
    mute(!Number(volume.value));
  };
  open.onclick=()=>{
    if(!panel.hidden){close();return;}
    const box=open.getBoundingClientRect();
    panel.style.top=Math.round(box.bottom+9)+'px';
    panel.style.right=Math.max(8,Math.min(innerWidth-274,innerWidth-box.right-70))+'px';
    panel.hidden=false;open.setAttribute('aria-expanded','true');
    volume.focus({preventScroll:true});
  };
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden&&!panel.contains(e.target)&&!open.contains(e.target))close();
  },true);
  document.addEventListener('focusin',e=>{
    if(!panel.hidden&&!panel.contains(e.target)&&e.target!==open)close();
  });
  panel.onkeydown=e=>{
    if(e.key==='Escape'){close();open.focus();e.preventDefault();}
    // The volume slider must never issue a helm or engine order.
    e.stopPropagation();
  };
  for(const name of ['click','keydown'])document.addEventListener(name,e=>{
    if(e.isTrusted&&ctx?.state!=='running')unlock();
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();});
  window.addEventListener('pagehide',quiet);
  window.addEventListener('resize',close);
  labels();
  return {
    depart(){voyage=true;close();unlock();next=0;},
    home(){voyage=false;close();quiet();},
    close,labels,
    update(sim,running,view){
      if(!running||!voyage||muted||failed||document.hidden||ctx?.state!=='running'){
        if(mix)quiet();
        return;
      }
      if(ctx.currentTime<next)return;
      next=ctx.currentTime+.1;
      try{
        mix??=createAmbience(ctx);
        const sounds=ambientState(sim,view.defaultWind,view.windOverride);
        const w=sim.feed?.weather,chart=sim.west?.route?.chart;
        if(w&&!sim.own.spec.cutter){
          const marks=chart?foreignFeatures(chart).marks:sim.west?westernMarks:projectedMarks;
          sounds.fog=fogSound(marks,sim.own,sim.time,w.visibility,w.code);
        }
        mix.update(sounds,Number(volume.value)/100);
      }catch{
        quiet();failed=true;labels();
      }
    }
  };
}
