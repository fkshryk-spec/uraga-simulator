import {seaConditions} from './weather.js';
import {foilLift} from './jetfoil.js';
import {bridgeGain,bridgeOutput} from './bridge-mix.js';
import {KNOT} from './dynamics.js';

const clamp=(x,max=1)=>Math.min(max,Math.max(0,x));
const rad=Math.PI/180;

// Sound design estimates, not vessel measurements. The propulsion model
// applies signed squared shaft demand, then lags the actual delivered thrust.
// Recover a rotation proxy from each shaft *before* combining a split order.
import {oarSplash} from './cutter-stroke.js';
function machinery(boat){
  const p=boat.spec;
  const rotation=force=>Math.sqrt(clamp(Math.abs(force||0)));
  const load=p.twinShaft?(rotation(boat.portThrust)+rotation(boat.starboardThrust))/2:rotation(boat.thrust);
  // Approximate shaft rpm at full load and sound pulses per turn. For geared
  // turbines and CPPs this represents the propeller end, not the gas generator.
  let rated=105,pulses=8;
  if(p.propulsion==='outboard'){rated=2350;pulses=2;}
  else if(p.propulsion==='steam-sidewheel'){rated=22;pulses=16;}
  else if(p.steam){rated=124;pulses=6;}
  else if(p.model==='escort'){rated=p.length>=300?170:300;pulses=5;}
  else if(p.model==='passenger'){rated=340;pulses=4;}
  else if(p.length>=300){rated=80;pulses=9;}
  const rpm=rated*load;
  return {rpm,pulse:rpm*pulses/60,load};
}

// 2,060 rpm is the waterjet pump's nominal speed; the higher bands below
// are a synthetic compressor impression, not measured engine frequencies.
function foilMachinery(b,sea,way){
  const actual=b.docking?.kind==='jet'&&b.docking.actual;
  const demand=Math.sqrt(clamp(Math.abs(b.thrust||0)));
  const port=actual?clamp(Math.abs(actual.port||0)):demand;
  const starboard=actual?clamp(Math.abs(actual.starboard||0)):demand;
  const load=(port+starboard)/2,rpm=2060*load;
  const knots=Math.max(0,b.speed/KNOT);
  const lift=foilLift(knots),stable=clamp((knots-25)/10);
  const opening=stable*stable*(3-2*stable);
  const transition=4*lift*(1-lift);
  const wash=(.045+.19*Math.sqrt(sea/5)+.055*way)*(1-.72*lift-.10*opening);
  return {rpm,pulse:rpm/60,load,port,starboard,wash,lift,transition,foilKnots:knots,
    foilHz:hzFor(port),foilHz2:hzFor(starboard)*1.008,
    jetHz:460+850*load+600*lift+260*opening,
    jetGain:Math.sqrt(load)*(.108+.042*load+.07*transition+.035*opening),
    jetMist:.078*load*transition};
}
const hzFor=load=>490+1380*load**.82;

export function ambientState(sim,defaultWind=8,windOverride=null){
  const b=sim.own,wx=sim.feed?.weather;
  const anchor=sim.anchor?.override?sim.anchor:null;
  const forced=anchor?.wind??windOverride;
  const wind=clamp(forced??wx?.wind??defaultWind,110);
  const {wave,rain}=seaConditions(forced==null&&wx?wx:{...wx,wind,wave:undefined});
  // Bearing from which the wind blows; COG includes current, sway and sternway.
  const from=anchor?.from??wx?.from;
  const course=Number.isFinite(sim.cog)?sim.cog*rad:b.heading;
  const speed=sim.groundSpeed??(Number.isFinite(sim.sog)?sim.sog*KNOT:b.speed);
  const relative=Number.isFinite(from)?
    Math.hypot(speed+wind*Math.cos(from*rad-course),wind*Math.sin(from*rad-course)):
    Math.hypot(speed,wind);
  const sea=clamp(wave,5),way=clamp(Math.abs(b.speed)/14),wet=Math.sqrt(clamp(rain/24));
  const air=clamp(relative/30);
  // Match the visual swell wavelength in environment.js. Audio runs in
  // wall-clock seconds even at 200×; way adds a little more frequent wash.
  const period=Math.sqrt(2*Math.PI*(35+12*sea)/9.81)/(1+.35*way);
  if(b.spec.model==='jetfoil30')return {wave:sea,period,rain,wet,wind:relative,air,...foilMachinery(b,sea,way)};
  if(b.spec.cutter)return {wave:sea,period,wash:.08+.14*way+.05*sea,rain:0,wet:0,wind:0,air:0,rpm:0,pulse:1,load:0,stroke:oarSplash(b)};
  return {wave:sea,period,wash:.045+.19*Math.sqrt(sea/5)+.055*way,
    rain,wet,wind:relative,air,...machinery(b)};
}

const sounds=new WeakMap();
function noiseBuffers(ctx){
  if(sounds.has(ctx))return sounds.get(ctx);
  const rate=24000;
  const air=ctx.createBuffer(2,rate*7,rate),drops=ctx.createBuffer(2,rate*5,rate);
  let seed=37291;
  function unit(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let c=0;c<2;c++){
    const a=air.getChannelData(c),d=drops.getChannelData(c);
    for(let i=0;i<a.length;i++)a[i]=2*unit()-1;
    // Random, very short resonances under the diffuse rain bed. Wrap the
    // decays at the buffer edge so a droplet never clicks at a loop point.
    for(let j=0;j<740;j++){
      const start=Math.floor(unit()*d.length),hz=850+unit()**2*5300;
      const gain=.07+.45*unit()**3,decay=.002+.005*unit();
      for(let i=0;i<rate*decay*6;i++){
        const t=i/rate;
        d[(start+i)%d.length]+=gain*Math.min(1,t*2500)*Math.exp(-t/decay)
          *Math.sin(2*Math.PI*hz*t*(1+2*t));
      }
    }
  }
  const pair={air,drops};
  sounds.set(ctx,pair);
  return pair;
}

// Cache only successful decodes on the shared Web Audio context. A muted,
// paused or departed ship must never start playing from a late fetch.
const foilBuffers=new WeakMap();
function foilRecordings(ctx,bus){
  if(!foilBuffers.has(ctx))foilBuffers.set(ctx,new Map());
  const buffers=foilBuffers.get(ctx),requested=new Set(),loops=new Map();
  const cancel=new AbortController();
  // The floor recording is bass-heavy. Lift the mechanical and spray bands
  // for small speakers without boosting the low-frequency cabin vibration.
  const presence=ctx.createBiquadFilter();
  presence.type='highshelf';presence.frequency.value=320;presence.gain.value=5;
  presence.connect(bus);
  let airborne=false,shot=null;
  async function prepare(key){
    if(buffers.has(key)||requested.has(key))return;
    requested.add(key);
    try{
      const response=await fetch('./audio/foil-'+key+'.mp3',{signal:cancel.signal});
      if(!response.ok)return;
      const samples=await ctx.decodeAudioData(await response.arrayBuffer());
      if(!cancel.signal.aborted&&samples?.duration>0)buffers.set(key,samples);
    }catch{/* The independent synthesized layers remain available offline. */}
  }
  function play(key,loop){
    if(!buffers.has(key))return null;
    const voice=ctx.createBufferSource(),level=ctx.createGain();
    voice.buffer=buffers.get(key);voice.loop=loop;
    level.gain.value=loop?0:.5;
    voice.connect(level).connect(presence);
    voice.onended=()=>{
      voice.disconnect();level.disconnect();
      if(shot?.voice===voice)shot=null;
    };
    voice.start();
    return {voice,level:level.gain};
  }
  function bed(key,value){
    let row=loops.get(key);
    if(value>0&&!row){
      if(!buffers.has(key)){prepare(key);return false;}
      row=play(key,true);
      loops.set(key,row);
    }
    if(row&&row.value!==value){
      row.level.setTargetAtTime(value,ctx.currentTime,.22);
      row.value=value;
    }
    return !!row&&value>0;
  }
  function fade({voice,level}){
    const now=ctx.currentTime;
    level.cancelScheduledValues(now);
    level.setTargetAtTime(0,now,.009);
    voice.stop(now+.06);
  }
  function silence(){
    airborne=false;
    if(shot){fade(shot);shot=null;}
    for(const row of loops.values())fade(row);
    loops.clear();
  }
  function update(s,audible){
    // The cabin recording contains both the turbine and waterjets. If either
    // is disabled, leave only the selected synthetic layer audible.
    if(!audible){if(airborne||shot||loops.size)silence();return 0;}
    const drive=Math.sqrt(clamp(s.foilKnots/9)*s.load);
    const hull=bed('hull',.91*drive*Math.sqrt(1-s.lift));
    const flight=bed('flight',.88*drive*Math.sqrt(s.lift));
    // Preload on reaching foilborne speed. A delayed decode never replays
    // an old splash. Require full lift again before a second touchdown.
    if(s.lift>=.95){
      if(!airborne)prepare('landing');
      airborne=true;
    }else if(airborne&&s.lift<=.45){
      airborne=false;
      if(!shot)shot=play('landing',false);
    }
    // Only make room for an actually playing layer. An absent, slow or
    // undecodable file keeps its full synthesized substitute.
    return (hull?1-s.lift:0)+(flight?s.lift:0);
  }
  return {update,stop(){cancel.abort();silence();}};
}

// One stereo mix per active voyage. All envelopes and modulation are native
// audio nodes; the render loop only supplies slowly changing targets.
export function createAmbience(ctx){
  const {air,drops}=noiseBuffers(ctx),sources=[];
  const gain=value=>{const g=ctx.createGain();g.gain.value=value;return g;};
  const master=gain(0);
  function loop(buffer,rate,offset){
    const s=ctx.createBufferSource();
    s.buffer=buffer;s.loop=true;s.playbackRate.value=rate;
    sources.push(s);s.start(0,offset);
    return s;
  }
  function oscillator(hz){
    const s=ctx.createOscillator();
    s.frequency.value=hz;sources.push(s);s.start();
    return s;
  }
  function modulate(param,hz,amount){
    const lfo=oscillator(hz);
    lfo.connect(gain(amount)).connect(param);
    return lfo.frequency;
  }
  function filter(type,hz,q=.7){
    const f=ctx.createBiquadFilter();
    f.type=type;f.frequency.value=hz;f.Q.value=q;return f;
  }
  function channel(){
    const g=gain(0);g.connect(master);return g;
  }
  const sea=channel(),rain=channel(),wind=channel(),engine=channel();
  const splash=channel();
  loop(air,1.2,1.7).connect(filter('bandpass',1140,1.1)).connect(splash);
  loop(drops,.93,.15).connect(filter('lowpass',2650)).connect(splash);
  let fog=null;
  const swell=gain(.72),crest=gain(.5);
  const swellRate=modulate(swell.gain,.22,.42);
  const crestRate=modulate(crest.gain,.31,.28);
  modulate(swell.gain,.137,.19);
  modulate(crest.gain,.101,.16);
  const wash=filter('lowpass',780);
  loop(air,.82,0).connect(filter('highpass',74)).connect(wash).connect(swell).connect(sea);
  loop(air,.96,3.21).connect(filter('bandpass',1620,.78)).connect(gain(.44)).connect(crest).connect(sea);

  const gust=gain(.8),windBand=filter('bandpass',390,.86);
  modulate(gust.gain,.17,.19);modulate(gust.gain,.073,.14);
  modulate(windBand.frequency,.093,52);
  loop(air,.71,1.79).connect(windBand).connect(gust).connect(wind);
  const spray=filter('lowpass',6800);
  loop(air,1,4.7).connect(filter('highpass',1750)).connect(spray).connect(rain);
  const patter=loop(drops,.94,0);
  patter.connect(gain(1.45)).connect(rain);

  // A low irregular mechanical pulse plus broadband drive vibration. Keep
  // the moving ship's water noise separate when the engine is stopped.
  const motor=oscillator(9);
  const partials=Float32Array.from([0,.16,.22,.28,.36,.44,.38,.29,.22,.14,.1,.07,.05,.03]);
  motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length),partials));
  modulate(motor.detune,.84,4);modulate(motor.detune,3.1,2.4);
  const rumble=filter('bandpass',98,1.15);
  const vibration=gain(.86);
  modulate(vibration.gain,.66,.09);modulate(vibration.gain,1.18,.06);
  motor.connect(filter('highpass',31)).connect(filter('lowpass',380)).connect(vibration).connect(engine);
  loop(air,.58,5.25).connect(rumble).connect(gain(2.6)).connect(engine);
  // Lazy creation keeps the regular fleet's audio footprint unchanged.
  let foil,recordings;
  function startFoil(){
    const turbines=channel(),jet=channel(),mist=gain(0);
    const rotor=(phase,offset)=>{
      const whine=oscillator(490),voice=gain(0);
      modulate(whine.detune,phase,3.3);
      modulate(whine.detune,phase*5.3,1.6);
      const band=filter('bandpass',490,5.5);
      loop(air,.90+phase/10,offset).connect(band).connect(gain(2.9)).connect(voice);
      whine.connect(gain(.24)).connect(voice);
      voice.connect(turbines);
      return {whine,voice,band};
    };
    const a=rotor(.32,.55),b=rotor(.51,4.37);
    const plume=filter('bandpass',460,1.22),surge=gain(0),pulse=gain(.87);
    modulate(pulse.gain,1.48,.086);modulate(pulse.gain,.46,.092);
    loop(air,1.03,2.1).connect(plume).connect(pulse).connect(surge);
    surge.connect(jet);
    loop(air,.66,.33).connect(filter('bandpass',226,.97)).connect(gain(.84)).connect(surge);
    loop(air,1.1,4.1).connect(filter('bandpass',3270,1.27)).connect(mist).connect(jet);
    return {a,b,turbines,jet,plume,surge,mist};
  }
  master.connect(bridgeOutput(ctx,'ambient'));
  const targets=new Map();
  let closed=false;
  function update(s,level){
    if(closed)return;
    const now=ctx.currentTime;
    const target=(param,value,tau=.25)=>{
      if(targets.get(param)===value)return;
      param.setTargetAtTime(value,now,tau);
      targets.set(param,value);
    };
    target(master.gain,clamp(level),.045);
    if(s.fog&&!fog){
      const voice=oscillator(s.fog.frequency);
      voice.type='triangle';
      const level=channel();
      voice.connect(level);
      fog={voice,level};
    }
    if(fog){
      if(s.fog)target(fog.voice.frequency,s.fog.frequency,.025);
      target(fog.level.gain,.115*(s.fog?.gain??0),.04);
    }
    target(splash.gain,(s.stroke??0)*.32,.035);
    const turbine=!!s.foilHz&&bridgeGain('foilTurbine')>0;
    const jet=!!s.foilHz&&bridgeGain('foilJet')>0;
    const audible=turbine&&jet&&level>0&&bridgeGain('ambient')>0;
    if(audible&&s.foilKnots>0&&!recordings)recordings=foilRecordings(ctx,master);
    const live=recordings?.update(s,audible)??0;
    target(sea.gain,s.wash*(1-.26*live));
    target(wash.frequency,600+200*s.wave);
    target(swellRate,1/s.period);target(crestRate,1.23/s.period);
    target(wind.gain,.245*s.air**1.12*(1-.32*live));
    target(windBand.frequency,310+910*s.air);
    target(rain.gain,.15*s.wet,.075);
    target(patter.playbackRate,.68+.64*s.wet);
    target(spray.frequency,5100+3000*s.wet);
    target(engine.gain,s.foilHz?0:.138*Math.sqrt(s.load),.13);
    if(s.foilHz&&!foil)foil=startFoil();
    if(foil){
      // Ambient remains the parent bus. These switches gate sublayers,
      // never applying master volume twice.
      target(foil.turbines.gain,turbine?1-.65*live:0,turbine?.19:.04);
      target(foil.jet.gain,jet?1-.63*live:0,jet?.19:.04);
      if(s.foilHz){
        for(const [node,hz,demand]of [[foil.a,s.foilHz,s.port],[foil.b,s.foilHz2,s.starboard]]){
          target(node.whine.frequency,hz,.29);
          target(node.band.frequency,hz*1.14,.23);
          target(node.voice.gain,.058*Math.sqrt(demand),.19);
        }
        target(foil.plume.frequency,s.jetHz,.11);
        target(foil.surge.gain,s.jetGain,.13);
        target(foil.mist.gain,s.jetMist,.09);
      }
    }
    target(motor.frequency,Math.max(2,s.pulse),.12);
    target(rumble.frequency,65+Math.min(220,6*s.pulse),.15);
  }
  function stop(){
    if(closed)return;
    closed=true;
    recordings?.stop();
    const now=ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0,now,.012);
    for(const s of sources)s.stop(now+.085);
    sources[0].onended=()=>master.disconnect();
  }
  return {update,stop};
}
