// Bridge indications in game time are sampled against the *wall* clock.
// CPA/TCPA and cross-track thresholds are game settings, not navigation advice.
import {predictCPA} from './cpa.js';
import {reportFor} from './traffic-labels.js';
import {unproject} from './coordinates.js';

function approach(sim){
  return sim.traffic?.some(t=>{
    if(t.active===false||t.reference||t.spec?.coastKey||t===sim.own)return false;
    const raw=reportFor(sim,t);
    if(t.observed&&!raw&&!t.exercise&&!t.line)return false;
    const p=predictCPA(sim,t,raw);
    return p.state==='closing'&&p.distance<=500&&p.seconds<=360;
  })||false;
}
function offTrack(sim){
  if(sim.trip?.advisory===true&&sim.trip.position?.section)return true;
  const w=sim.west;
  if(!Number.isFinite(w?.nav?.off))return false;
  if(w.wrongLane===true)return true;
  if(!w.route?.chart)return false;
  const confined=['suez','panama','chaophraya'].includes(sim.mode)||(sim.mode==='irago'&&unproject(sim.own).lat>34.95);
  return w.nav.off>(confined?120:2600);
}

// MSC.128(75) §4.1.2, standard escalation path. Do not use the accelerated
// movement clock. A held key and synthetic input must not reset the watch.
export function createWatch(input=globalThis.window){
  let vessel,elapsed=0,delay=0,stage=-1,signal,wait=0;
  const active=new Set();
  function reset(){
    elapsed=0;
    if(stage>=0){stage=-1;signal?.('watch',-1)}
  }
  function activity(e){
    if(e.isTrusted&&!e.repeat)reset();
  }
  const events=['pointerdown','keydown'];
  for(const name of events)input?.addEventListener(name,activity,true);
  function alert(code,on){
    if(!on){active.delete(code);return}
    if(!active.has(code)){active.add(code);signal(code)}
  }
  function step(sim,dtSec,isActive,options,notify){
    if(vessel!==sim?.own){
      reset();vessel=sim?.own;active.clear();wait=0;
    }
    signal=notify;
    const m=Number(options?.watchMinutes);
    const target=options?.watch?([3,6,9,12].includes(m)?m:3)*60:0;
    if(delay!==target){reset();delay=target}
    if(!vessel||!isActive)return;
    const dt=Number.isFinite(dtSec)&&dtSec>0?dtSec:0;
    if(delay){
      elapsed+=dt;
      const over=elapsed-delay+1e-8;
      const due=over>=120?3:over>=30?2:over>=15?1:over>=0?0:-1;
      if(due>stage){stage=due;signal('watch',stage)}
    }
    // Only explicit failure flags qualify. Response lag during rudder
    // travel or a shaft reversal is a normal part of the physics model.
    alert('rudder',vessel.rudderFault===true);
    alert('engine',vessel.engineFault===true);
    alert('depth',sim.shallowWarning===true);
    alert('track',offTrack(sim));
    wait-=dt;
    if(wait<=0){wait=.5;alert('cpa',approach(sim))}
  }
  step.reset=reset;
  step.dispose=()=>{
    for(const name of events)input?.removeEventListener(name,activity,true);
    reset();active.clear();vessel=signal=undefined;
  };
  return step;
}
