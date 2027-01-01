import {seaConditions} from './weather.js';
import {bridgeOutput} from './bridge-mix.js';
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
    target(sea.gain,s.wash);
    target(wash.frequency,600+200*s.wave);
    target(swellRate,1/s.period);target(crestRate,1.23/s.period);
    target(wind.gain,.245*s.air**1.12);
    target(windBand.frequency,310+910*s.air);
    target(rain.gain,.15*s.wet,.075);
    target(patter.playbackRate,.68+.64*s.wet);
    target(spray.frequency,5100+3000*s.wet);
    target(engine.gain,.138*Math.sqrt(s.load),.13);
    target(motor.frequency,Math.max(2,s.pulse),.12);
    target(rumble.frequency,65+Math.min(220,6*s.pulse),.15);
  }
  function stop(){
    if(closed)return;
    closed=true;
    const now=ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0,now,.012);
    for(const s of sources)s.stop(now+.085);
    sources[0].onended=()=>master.disconnect();
  }
  return {update,stop};
}
