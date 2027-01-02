import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as flush} from 'node:timers/promises';
import {ambientState,createAmbience} from '../src/ambience.js';
import {updateBridgeMix} from '../src/bridge-mix.js';
import {soundOptions} from '../src/bridge-sound.js';
import {createBoat,setCruise} from '../src/dynamics.js';
import ships from '../data/ships.json' with {type:'json'};

// Exercise the real audio graph routing with silent Web Audio stand-ins.
// No remote requests, decoders, actual recordings or audio devices needed.
function fixture(t,request){
  const requests=[],voices=[],oscillators=[];
  function param(){
    return {value:0,setTargetAtTime(value){this.value=value;},cancelScheduledValues(){}};
  }
  function node(){
    return {context:ctx,gain:param(),frequency:param(),detune:param(),Q:param(),playbackRate:param(),
      setPeriodicWave(){},connect(dest){this.output=dest;return dest;},disconnect(){},
      start(){if(this.buffer?.name)voices.push(this);},stop(){this.stopped=true;}};
  }
  const ctx={currentTime:0,createGain:node,createBiquadFilter:node,createBufferSource:node,
    createOscillator(){const v=node();oscillators.push(v);return v;},createPeriodicWave(){},
    createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)};},
    async decodeAudioData(name){if(name==='bad')throw Error('unsupported');return {name,duration:8};}};
  ctx.destination=node();
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.ok(/^\.\/audio\/foil-(hull|flight|landing)\.mp3$/.test(url));
    const key=url.split('-').at(-1).split('.')[0];
    requests.push(key);
    return request?request(key,opts):{ok:true,arrayBuffer:async()=>key};
  });
  const prefs=settings=>updateBridgeMix(soundOptions(settings));
  prefs();const mix=createAmbience(ctx);
  const frame=(knots,level=.22,hull=ships.jetfoil30)=>{
    const own=setCruise(createBoat(hull),knots);
    mix.update(ambientState({own}),level);
    ctx.currentTime+=.1;
  };
  t.after(()=>{mix.stop();prefs();});
  return {frame,mix,requests,voices,prefs,oscillators,by:key=>voices.filter(v=>v.buffer.name===key)};
}

test('recordings need an underway jetfoil, nonzero volume and both propulsion layers',async t=>{
  const {frame,requests,prefs,voices}=fixture(t);
  frame(10,.22,ships.ferry145);frame(0);frame(-3);frame(35,0);
  for(const option of [{enabled:false},{ambient:false},{volume:0},{foilJet:false},{foilTurbine:false}]){
    prefs(option);frame(35);
  }
  assert.deepEqual(requests,[]);assert.deepEqual(voices,[]);
  prefs();frame(12);await flush();frame(12);
  assert.deepEqual(requests,['hull']);assert.equal(voices.length,1);
  const hull=voices[0];
  assert.ok(hull.loop);
  const presence=hull.output.output;
  assert.ok(hull.output.gain.value>.40&&hull.output.gain.value<=.91);
  assert.equal(presence.type,'highshelf');
  assert.equal(presence.frequency.value,320);
  assert.equal(presence.gain.value,5);
  assert.equal(presence.output.gain.value,.22);
  assert.equal(presence.output.output.gain.value,.32);
  prefs({foilJet:false});frame(12);assert.ok(hull.stopped);
  prefs();frame(12);assert.equal(requests.length,1);
  prefs({foilTurbine:false});frame(12);assert.ok(voices[1].stopped);
});

test('lift crossfades at normal pitch and an armed descent triggers only one landing',async t=>{
  const {frame,requests,by,mix}=fixture(t);
  frame(20);await flush();frame(20);
  assert.deepEqual(requests,['hull','flight']);
  const hull=by('hull')[0],flight=by('flight')[0];
  assert.ok(hull.output.gain.value>0&&flight.output.gain.value>0);
  frame(40);await flush();frame(40);
  assert.equal(hull.output.gain.value,0);
  assert.ok(flight.output.gain.value>.65&&flight.output.gain.value<=.88);
  assert.equal(by('landing').length,0);
  frame(19);frame(20);frame(18);frame(10);
  assert.equal(flight.output.gain.value,0);
  assert.equal(by('landing').length,1);
  const hit=by('landing')[0];
  assert.equal(hit.loop,false);assert.equal(hit.output.gain.value,.5);
  hit.onended();frame(21);frame(18);assert.equal(by('landing').length,1);
  frame(35);frame(10);assert.equal(by('landing').length,2);
  mix.stop();assert.ok(hull.stopped&&flight.stopped&&by('landing')[1].stopped);
});

test('network refusal, missing file and invalid MP3 each preserve the synthetic sound without retries',async t=>{
  const {frame,requests,voices,oscillators}=fixture(t,key=>{
    if(key==='hull')throw Error('offline');
    if(key==='flight')return {ok:false};
    return {ok:true,arrayBuffer:async()=>'bad'};
  });
  frame(10);frame(40);await flush();
  for(const k of [17,40,14,42,16])frame(k);
  assert.deepEqual(requests,['hull','flight','landing']);
  assert.equal(voices.length,0);
  assert.ok(oscillators.some(v=>v.frequency.value>490&&!v.stopped));
});

test('a late landing is dropped without suppressing the current hull audio',async t=>{
  const hold=Promise.withResolvers();let signal;
  const {frame,mix,voices,by}=fixture(t,async(key,opts)=>{
    signal=opts.signal;await hold.promise;return {ok:true,arrayBuffer:async()=>key};
  });
  frame(35);frame(14);hold.resolve();await flush();frame(14);
  assert.equal(by('landing').length,0);
  assert.equal(voices.length,1);
  mix.stop();assert.ok(signal.aborted);frame(35);
  assert.equal(voices.length,1);
});

test('muting during download prevents playback even if the response arrives after stop',async t=>{
  const hold=Promise.withResolvers();let signal;
  const {frame,mix,voices}=fixture(t,async(key,opts)=>{
    signal=opts.signal;await hold.promise;return {ok:true,arrayBuffer:async()=>key};
  });
  frame(35);mix.stop();assert.ok(signal.aborted);
  hold.resolve();await flush();frame(35);assert.deepEqual(voices,[]);
});
