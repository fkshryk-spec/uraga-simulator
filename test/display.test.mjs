import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

// Exercise the display controller without a GPU. The canvases supply the
// renderer and chart, including loss, restoration and throwing draw calls.
const stub='data:text/javascript,'+encodeURIComponent(
  'export const makeView=(canvas,...args)=>canvas.mount(...args),makeChart=canvas=>canvas;');
const hooks=registerHooks({resolve(id,context,next){
  return ['./view.js','./instruments.js'].includes(id)?{url:stub,shortCircuit:true}:next(id,context);
}});
const {createDisplay}=await import('../src/display.js');
hooks.deregister();

function setup(t,initError,chartContinues){
  const state={now:0,mounts:[],backends:[],surfaces:[],disposed:[],frames:[],maps:[],held:0,refreshed:0,initError};
  const modal={open:false,showModal(){assert.equal(this.open,false);this.open=true;},close(){this.open=false;}};
  function canvas(){
    const el=new EventTarget();
    el.cloneNode=canvas;
    el.replaceWith=next=>nodes.scene=next;
    el.mount=(_terrain,_coast,low,backend)=>{
      state.mounts.push(low);
      state.backends.push(backend);
      state.surfaces.push(el);
      const failure=typeof state.initError==='function'?state.initError(backend):state.initError;
      if(failure)throw failure;
      return state.renderer={
        backend,reduced:low,lost:false,isLost(){return this.lost;},
        draw(...args){state.frames.push(args);if(state.badFrames-->0)throw Error('frame fault');},
        recover(native=false){this.reduced=!native;},upgrade(){return false;},
        resize(){},dispose(){state.disposed.push(backend);}
      };
    };
    return el;
  }
  const nodes=state.nodes={
    scene:canvas(),graphicsPanel:modal,graphicsStatus:{style:{}},labels:{replaceChildren(){}},
    chartBackup:{draw(...args){state.maps.push(args);}},retryView:{},recoverSea:{},chartOnly:{}
  };
  state.badFrames=0;
  const saved=globalThis.document;
  globalThis.document={getElementById:id=>nodes[id],documentElement:{lang:'ja'},
    body:{classList:{toggle(){},contains:key=>key==='launchSetup'&&state.preview}}};
  t.after(()=>{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;});
  t.mock.method(performance,'now',()=>state.now);
  t.mock.timers.enable({apis:['setTimeout']});
  t.mock.method(console,'warn',()=>{});
  t.mock.method(console,'error',()=>{});
  t.mock.method(console,'debug',()=>{});
  state.view=createDisplay({}, {},()=>state.held++,()=>state.refreshed++,chartContinues);
  const eventType=name=>(state.renderer.backend==='canvas'?'':'webgl')+'context'+name;
  state.lose=()=>{
    state.renderer.lost=true;
    const event=new Event(eventType('lost'),{cancelable:true});
    nodes.scene.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  };
  state.restore=()=>{
    state.renderer.lost=false;
    nodes.scene.dispatchEvent(new Event(eventType('restored')));
  };
  return state;
}

test('a running full chart forwards every flight tick without drawing a 3D frame or pausing the voyage',t=>{
  const s=setup(t),sim={time:0},ticks=[];
  s.renderer.stepAir=v=>{assert.equal(v,sim);ticks.push(v.time);};
  s.view.draw(sim);
  for(let i=1;i<=5;i++){sim.time=i;s.view.stepAir(sim);}
  assert.deepEqual(ticks,[1,2,3,4,5]);
  assert.equal(s.frames.length,1);
  assert.equal(s.held,0);
});

test('a chart remains usable without 3D and rebinds flight ticks to the restored renderer',t=>{
  const s=setup(t),sim={time:0};
  s.view.draw(sim);
  s.renderer.stepAir=()=>assert.fail('lost renderer must not run');
  s.lose();
  s.nodes.chartOnly.onclick();
  assert.equal(s.view.chartMode,true);
  s.view.stepAir(sim);
  s.view.retry();
  let resumed;
  s.renderer.stepAir=v=>{resumed=v;};
  s.view.stepAir(sim);
  assert.equal(resumed,sim);
});

test('an aircraft display fault on the chart uses visible recovery instead of stopping the frame loop',t=>{
  const s=setup(t),sim={time:9};
  s.view.draw(sim);
  s.renderer.stepAir=()=>{throw Error('chart flight fault');};
  assert.doesNotThrow(()=>s.view.stepAir(sim));
  assert.equal(s.nodes.graphicsPanel.open,true);
  assert.equal(s.held,1);
  assert.match(s.nodes.graphicsStatus.textContent,/chart flight fault/);
  assert.doesNotThrow(()=>s.view.stepAir(sim));
  assert.equal(s.held,1);
});

function title(t){
  const s=setup(t),frames=[];
  s.preview=true;
  Object.assign(s.nodes.scene,{clientWidth:1536,clientHeight:864});
  t.mock.getter(globalThis,'navigator',()=>({hardwareConcurrency:8,deviceMemory:8}));
  globalThis.requestAnimationFrame=fn=>frames.push(fn);
  t.after(()=>{delete globalThis.requestAnimationFrame;});
  const sizes=[];
  s.renderer.resize=ratio=>sizes.push(ratio);
  const tick=()=>{s.now+=16;frames.shift()(0);};
  return {s,tick,sizes};
}
test('the first title frame appears at native size and departure immediately restores it',t=>{
  const {s,tick,sizes}=title(t),frame={cover:true};
  s.view.draw(frame);
  tick();
  assert.equal(s.frames.length,1);
  assert.deepEqual(sizes,[]);
  tick();
  assert.deepEqual(s.frames,[[frame],[frame]]);
  assert.deepEqual(sizes,[2]);
  s.preview=false;
  s.view.draw({time:1});
  s.view.draw({time:2});
  assert.deepEqual(sizes,[2,undefined]);
});
test('a pending title improvement cannot paint over an early departure or AIS viewer',t=>{
  const {s,tick,sizes}=title(t);
  s.view.draw({cover:true});
  tick();
  s.preview=false;
  tick();
  assert.deepEqual(sizes,[]);
  assert.equal(s.frames.length,1);
});
test('an over-budget launch buffer falls back to the normal preview without pausing',t=>{
  const {s,tick,sizes}=title(t);
  s.view.draw({cover:true});
  s.badFrames=1;
  tick();tick();
  assert.deepEqual(sizes,[2,undefined]);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.held,0);
});

test('sailing changes mirror first and only reallocates the canvas on the next visible frame',t=>{
  const s=setup(t),sizes=[];
  s.renderer.resize=(ratio,level,mirrorOnly)=>sizes.push([level,mirrorOnly]);
  for(let i=0;i<40;i++)s.view.frameTime(.05);
  assert.deepEqual(sizes,[]);
  s.view.draw({time:2});
  assert.deepEqual(sizes,[[1,true]]);
  for(let i=0;i<40;i++)s.view.frameTime(.05);
  s.view.draw({time:4});
  assert.deepEqual(sizes.at(-1),[2,false]);
  s.view.setQuality('high');
  s.view.draw({time:5});
  assert.deepEqual(sizes.at(-1),[0,false]);
  s.view.setQuality('light');
  s.view.draw({time:6});
  assert.deepEqual(sizes.at(-1),[3,false]);
  s.renderer.reduced=true;
  s.view.draw({time:7});
  assert.deepEqual(sizes.at(-1),[0,false]);
  assert.equal(s.held,0);
});

test('the still title and viewer do not inherit sailing quality overrides',t=>{
  const {s,tick,sizes}=title(t);
  s.view.setQuality('light');
  s.view.draw({cover:true});
  tick();tick();
  assert.deepEqual(sizes,[2]);
  s.view.releaseCover();
  assert.deepEqual(sizes,[2,undefined]);
  const levels=[];
  s.renderer.resize=(ratio,level)=>levels.push(level);
  s.preview=false;
  s.view.draw({time:3});
  s.preview=true;
  s.view.draw({cover:true});
  assert.deepEqual(levels,[3,0]);
});

test('a transient frame error retries the same state without stopping or replacing the canvas',t=>{
  const s=setup(t),sim={time:2570};
  s.badFrames=1;
  s.view.draw(sim,false,10,false);
  assert.equal(s.frames.length,2);
  assert.equal(s.frames[1][0],sim);
  assert.ok(s.renderer.reduced);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.deepEqual(s.mounts,[false]);
});

test('a lightweight departure upgrades using the latest frame and preserves input',t=>{
  const s=setup(t,Error('unavailable'));
  s.preview=true;
  s.view.draw({time:0},false,0,false);
  s.initError=null;
  assert.equal(s.view.prepareDeparture(),true);
  s.preview=false;
  const old=s.nodes.scene,sim={time:35,log:[0]};
  old.onwheel=()=>{};
  const upgrade=t.mock.method(s.renderer,'upgrade',next=>next);
  t.mock.timers.tick(3499);
  assert.equal(upgrade.mock.callCount(),0);
  s.view.draw(sim,true,35,false);
  t.mock.timers.tick(1);
  assert.equal(upgrade.mock.callCount(),1);
  const [next,frame]=upgrade.mock.calls[0].arguments;
  assert.equal(frame[0],sim);
  assert.deepEqual(frame,[sim,true,35,false]);
  assert.notEqual(next,old);
  assert.equal(s.nodes.scene,next);
  assert.equal(next.onwheel,old.onwheel);
  old.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(s.view.chartMode,false);
  assert.equal(s.held,0);
});

test('quality retries wait for a visible tab and back off without interrupting the voyage',t=>{
  const s=setup(t),canvas=s.nodes.scene;
  s.badFrames=1;
  s.view.draw({time:10},false,10,false);
  const upgrade=t.mock.method(s.renderer,'upgrade',()=>{throw Error('GPU busy');});
  document.hidden=true;
  t.mock.timers.tick(3500);
  assert.equal(upgrade.mock.callCount(),0);
  document.hidden=false;
  t.mock.timers.tick(3500);
  assert.equal(upgrade.mock.callCount(),1);
  t.mock.timers.tick(13999);
  assert.equal(upgrade.mock.callCount(),1);
  t.mock.timers.tick(1);
  assert.equal(upgrade.mock.callCount(),2);
  assert.equal(s.nodes.scene,canvas);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
  s.lose();
  s.nodes.chartOnly.onclick();
  t.mock.timers.tick(120000);
  assert.equal(upgrade.mock.callCount(),2);
});

test('isolated context losses remain recoverable on a long voyage, without stale timers',t=>{
  const s=setup(t),sim={time:2570};
  s.view.draw(sim,true,70,false);
  for(let i=0;i<4;i++){
    s.now+=60000;
    s.lose();
    assert.equal(s.view.chartMode,true);
    assert.match(s.nodes.graphicsStatus.textContent,/WebGL 2/);
    s.restore();
    assert.equal(s.renderer.reduced,false);
    assert.equal(s.view.chartMode,false);
    assert.equal(s.frames.at(-1)[0],sim);
    assert.equal(s.nodes.graphicsPanel.open,false);
    t.mock.timers.tick(4000);
  }
  assert.equal(s.held,4);
  assert.deepEqual(s.mounts,[false]);
});

test('a delayed rebuild retains voyage and pointer input, ignoring old context events',t=>{
  const s=setup(t),sim={time:2570},old=s.nodes.scene;
  old.onwheel=()=>{};
  s.view.draw(sim,false,32,false);
  s.lose();
  t.mock.timers.tick(3600);
  assert.equal(s.nodes.scene.onwheel,old.onwheel);
  assert.equal(s.held,1);
  assert.equal(s.frames.at(-1)[0],sim);
  assert.deepEqual(s.mounts,[false,true]);
  old.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(s.view.chartMode,false);
});

test('a burst of losses stops automatic canvas replacement but accepts a late native restore',t=>{
  const s=setup(t);
  s.view.draw({time:2570},false,30,false);
  for(let i=0;i<2;i++){s.lose();s.restore();}
  s.lose();
  t.mock.timers.tick(4000);
  assert.equal(s.view.chartMode,true);
  assert.deepEqual(s.mounts,[false]);
  s.restore();
  assert.equal(s.view.chartMode,false);
  assert.equal(s.nodes.graphicsPanel.open,false);
});

test('choosing chart mode cancels automatic retries until explicitly requested',t=>{
  const s=setup(t),sim={time:2570},preview={time:0};
  s.view.draw(sim,false,30,false);
  s.lose();
  s.nodes.chartOnly.onclick();
  s.restore();
  t.mock.timers.tick(4000);
  s.view.draw(preview,false,0,true,true);
  assert.equal(s.view.chartMode,true);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.deepEqual(s.maps.at(-1),[preview,true]);
  s.view.retry();
  assert.equal(s.frames.at(-1)[0],preview);
  assert.deepEqual(s.mounts,[false,true]);
  assert.equal(s.view.chartMode,false);
});

test('repeated draw and initialization failures keep the first cause and allow a later retry',t=>{
  const s=setup(t);
  s.badFrames=2;
  s.view.draw({time:1},false,0,false);
  assert.match(s.nodes.graphicsStatus.textContent,/frame fault/);
  s.initError=Error('GPU unavailable');
  t.mock.timers.tick(3600);
  assert.equal(s.nodes.graphicsPanel.open,true);
  assert.match(s.nodes.graphicsStatus.textContent,/frame fault[\s\S]+GPU unavailable/);
  s.initError=null;
  s.nodes.retryView.onclick();
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.view.chartMode,false);
});

test('a healthy cover hands the same 3D renderer to the voyage',t=>{
  const s=setup(t),canvas=s.nodes.scene;
  s.preview=true;
  s.view.draw({time:0},false,0,false);
  assert.equal(s.view.prepareDeparture(),true);
  assert.equal(s.nodes.scene,canvas);
  assert.deepEqual(s.mounts,[false]);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
});

test('an unavailable preview waits silently until departure, then tests a lightweight frame',async t=>{
  const s=setup(t,Error('WebGL2 unavailable'));
  s.preview=true;
  const preview={time:0};
  s.view.draw(preview,false,0,false);
  await Promise.resolve();
  t.mock.timers.tick(10000);
  assert.deepEqual(s.mounts,[false]);
  assert.equal(s.maps.length,0);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
  s.initError=null;
  assert.equal(s.view.prepareDeparture(),true);
  t.mock.timers.tick(3600);
  assert.deepEqual(s.mounts,[false,true]);
  assert.equal(s.frames.at(-1)[0],preview);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.held,0);
});

test('losing WebGL on the cover never opens the voyage dialog or starts a timer',t=>{
  const s=setup(t);
  s.preview=true;
  s.view.draw({time:0},false,0,false);
  s.lose();
  s.restore();
  t.mock.timers.tick(8000);
  assert.deepEqual(s.mounts,[false]);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.view.prepareDeparture(),true);
  assert.deepEqual(s.mounts,[false,true]);
});

const allAttempts=['webgl2','webgl2','webgl1','canvas'];
const noWebGL=backend=>backend==='canvas'?null:Object.assign(Error('WebGL disabled'),{code:'WEBGL_DISABLED'});

test('WebGL 1 starts on its own canvas when both WebGL 2 mounts fail',t=>{
  const s=setup(t,backend=>backend==='webgl2'?Error('WebGL 2 unavailable'):null);
  const preview={time:0};
  s.preview=true;
  s.view.draw(preview,false,0,false);
  assert.equal(s.view.prepareDeparture(),true);
  assert.deepEqual(s.backends,['webgl2','webgl2','webgl1']);
  assert.equal(new Set(s.surfaces).size,3);
  assert.equal(s.renderer.backend,'webgl1');
  assert.equal(s.frames.at(-1)[0],preview);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.held,0);
});

test('disabled WebGL still starts the voyage on canvas without an intervening chart dialog',t=>{
  const s=setup(t,noWebGL),sim={time:17};
  s.preview=true;
  s.view.draw({time:0},false,0,false);
  assert.equal(s.view.prepareDeparture(),true);
  s.preview=false;
  s.view.draw(sim,true,17,false);
  t.mock.timers.tick(8000);
  assert.deepEqual(s.backends,allAttempts);
  assert.equal(new Set(s.surfaces).size,4);
  assert.equal(s.renderer.backend,'canvas');
  assert.equal(s.frames.at(-1)[0],sim);
  assert.equal(s.maps.length,0);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.held,0);
});

test('a first-frame WebGL 1 fault disposes that renderer and retries the same frame on canvas',t=>{
  const s=setup(t,backend=>backend==='webgl2'?Error('WebGL 2 unavailable'):null);
  const preview={time:0};
  s.preview=true;
  s.view.draw(preview,false,0,false);
  s.badFrames=1;
  assert.equal(s.view.prepareDeparture(),true);
  assert.deepEqual(s.backends,allAttempts);
  assert.deepEqual(s.disposed,['webgl1']);
  assert.equal(s.renderer.backend,'canvas');
  assert.equal(s.frames.length,2);
  assert.equal(s.frames[0][0],preview);
  assert.equal(s.frames[1][0],preview);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.nodes.graphicsPanel.open,false);
});

test('retrying from canvas restores WebGL with the current vessel, clock, log and camera',t=>{
  const s=setup(t,noWebGL);
  s.preview=true;
  s.view.draw({time:0},false,0,false);
  assert.equal(s.view.prepareDeparture(),true);
  s.preview=false;
  const sim={time:173,own:{heading:2.5},log:[0,60,120]};
  s.view.draw(sim,true,173,false);
  s.lose();
  assert.equal(s.held,1);
  assert.equal(s.nodes.graphicsPanel.open,true);
  s.initError=null;
  s.nodes.retryView.onclick();
  t.mock.timers.tick(8000);
  assert.deepEqual(s.backends,[...allAttempts,'webgl2']);
  assert.deepEqual(s.disposed,['canvas']);
  assert.equal(s.renderer.backend,'webgl2');
  assert.equal(s.frames.at(-1)[0],sim);
  assert.deepEqual(s.frames.at(-1),[{time:173,own:{heading:2.5},log:[0,60,120]},true,173,false]);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.nodes.graphicsPanel.open,false);
});

test('only failure of every first frame offers the chart without an automatic loop',t=>{
  const s=setup(t);
  s.preview=true;
  s.badFrames=4;
  s.view.draw({time:0},false,0,false);
  assert.equal(s.frames.length,1);
  assert.equal(s.view.prepareDeparture(),false);
  assert.equal(s.view.chartMode,true);
  assert.equal(s.nodes.graphicsPanel.open,false);
  s.preview=false;
  s.view.draw({time:20},false,20,false);
  t.mock.timers.tick(8000);
  assert.deepEqual(s.mounts,[false,true,true,true]);
  assert.deepEqual(s.backends,allAttempts);
  assert.deepEqual(s.disposed,allAttempts);
  assert.equal(s.maps.at(-1)[0].time,20);
  assert.equal(s.held,0);
});

test('failure to initialize all renderers does not loop and preserves chart navigation on retry',async t=>{
  const blocked=Object.assign(Error('WebGL disabled'),{code:'WEBGL_DISABLED'});
  const s=setup(t,blocked),sim={time:0,log:[0]};
  s.preview=true;
  s.view.draw(sim,false,0,false);
  await Promise.resolve();
  t.mock.timers.tick(8000);
  assert.deepEqual(s.mounts,[false]);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.view.prepareDeparture(),false);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.held,0);
  s.preview=false;
  t.mock.timers.tick(8000);
  assert.deepEqual(s.mounts,[false,true,true,true]);
  assert.deepEqual(s.backends,allAttempts);
  sim.time=120;sim.log.push(60,120);
  s.view.draw(sim,false,120,false);
  s.nodes.recoverSea.onclick();
  assert.equal(s.view.chartMode,true);
  assert.match(s.nodes.graphicsStatus.textContent,/ブラウザー側.*無効/);
  assert.match(s.nodes.graphicsStatus.textContent,/海域図/);
  s.nodes.chartOnly.onclick();
  sim.time=180;sim.log.push(180);
  s.view.draw(sim,false,180,false);
  assert.equal(s.maps.at(-1)[0],sim);
  s.initError=null;
  s.nodes.recoverSea.onclick();
  assert.equal(s.view.chartMode,false);
  assert.equal(s.frames.at(-1)[0],sim);
  assert.deepEqual(s.frames.at(-1)[0].log,[0,60,120,180]);
});

test('pending city work redraws a still view but never drives chart mode',t=>{
  const s=setup(t);
  s.renderer.streaming=true;
  assert.equal(s.view.streaming,true);
  s.lose();
  assert.equal(s.view.streaming,false);
  s.restore();
  s.renderer.streaming=false;
  assert.equal(s.view.streaming,false);
});
test('a live full chart survives graphics loss without automatic hold or modal, restores natively',t=>{
  let notice=0;
  const s=setup(t,null,()=>++notice);
  s.view.draw({},false,0,false);s.lose();
  t.mock.timers.tick(4000);
  assert.equal(notice,1);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.equal(s.view.chartMode,true);
  s.restore();
  assert.equal(s.view.chartMode,false);
  assert.equal(s.refreshed,1);
});

test('failed backup canvas still offers recovery with position held',t=>{
  const s=setup(t);
  s.nodes.chartBackup.draw=()=>{throw Error('canvas allocation');};
  s.view.draw({},false,0,false);s.lose();
  assert.equal(s.held,1);
  assert.ok(s.nodes.graphicsPanel.open);
});
