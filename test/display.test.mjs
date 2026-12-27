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

function setup(t,initError){
  const state={now:0,mounts:[],frames:[],maps:[],held:0,refreshed:0,initError};
  const modal={open:false,showModal(){assert.equal(this.open,false);this.open=true;},close(){this.open=false;}};
  function canvas(){
    const el=new EventTarget();
    el.cloneNode=canvas;
    el.replaceWith=next=>nodes.scene=next;
    el.mount=(_terrain,_coast,low)=>{
      state.mounts.push(low);
      if(state.initError)throw state.initError;
      return state.renderer={
        lost:false,isLost(){return this.lost;},
        draw(...args){state.frames.push(args);if(state.badFrames-->0)throw Error('frame fault');},
        recover(){state.reduced=true;},resize(){},dispose(){}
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
  state.view=createDisplay({}, {},()=>state.held++,()=>state.refreshed++);
  state.lose=()=>{
    state.renderer.lost=true;
    const event=new Event('webglcontextlost',{cancelable:true});
    nodes.scene.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  };
  state.restore=()=>{
    state.renderer.lost=false;
    nodes.scene.dispatchEvent(new Event('webglcontextrestored'));
  };
  return state;
}

test('a transient frame error retries the same state without stopping or replacing the canvas',t=>{
  const s=setup(t),sim={time:2570};
  s.badFrames=1;
  s.view.draw(sim,false,10,false);
  assert.equal(s.frames.length,2);
  assert.equal(s.frames[1][0],sim);
  assert.ok(s.reduced);
  assert.equal(s.view.chartMode,false);
  assert.equal(s.held,0);
  assert.equal(s.nodes.graphicsPanel.open,false);
  assert.deepEqual(s.mounts,[false]);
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

test('a broken preview and a broken lightweight frame offer the chart without an automatic loop',t=>{
  const s=setup(t);
  s.preview=true;
  s.badFrames=2;
  s.view.draw({time:0},false,0,false);
  assert.equal(s.frames.length,1);
  assert.equal(s.view.prepareDeparture(),false);
  assert.equal(s.view.chartMode,true);
  assert.equal(s.nodes.graphicsPanel.open,false);
  s.preview=false;
  s.view.draw({time:20},false,20,false);
  t.mock.timers.tick(8000);
  assert.deepEqual(s.mounts,[false,true]);
  assert.equal(s.maps.at(-1)[0].time,20);
  assert.equal(s.held,0);
});

test('a browser-disabled renderer does not loop and preserves chart navigation on retry',async t=>{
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
  assert.deepEqual(s.mounts,[false,true]);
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
