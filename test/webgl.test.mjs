import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openRenderer,releaseRenderer,renderRatio,tryFullRenderer,coverRatio,sailingBuffers,sailingQuality} from '../src/webgl.js';

test('sailing quality lowers reflection resolution before the main canvas, then restores slowly',()=>{
  const q=sailingQuality();
  const seconds=(s,fps)=>{for(let i=0;i<s*fps;i++)q.sample(1/fps);};
  seconds(12,30);
  assert.equal(q.level,0);
  seconds(1,20);seconds(1,60);seconds(1,20);
  assert.equal(q.level,0);
  seconds(1,20);
  assert.equal(q.level,1);
  const native=sailingBuffers(1920,1080,2,0),first=sailingBuffers(1920,1080,2,q.level);
  assert.equal(native.ratio,first.ratio);
  assert.ok(native.mirror>first.mirror);
  seconds(2,25);
  assert.equal(q.level,2);
  assert.ok(sailingBuffers(1920,1080,2,q.level).ratio<2);
  seconds(4,25);
  assert.equal(q.level,3);
  assert.equal(sailingBuffers(1920,1080,2,q.level).ratio,1.5);
  seconds(7,60);seconds(1,45);seconds(7,60);
  assert.equal(q.level,3);
  seconds(1,60);
  assert.equal(q.level,2);
  seconds(16,60);
  assert.equal(q.level,0);
});
test('manual modes ignore load and automatic mode starts at full quality',()=>{
  const q=sailingQuality();
  q.set('high');
  for(let i=0;i<100;i++)q.sample(.1);
  assert.equal(q.level,0);
  q.set('light');
  for(let i=0;i<2400;i++)q.sample(1/60);
  assert.equal(q.level,3);
  q.set('auto');
  assert.equal(q.level,0);
  for(let i=0;i<90;i++)q.sample(2);
  assert.equal(q.level,0);
});

test('title supersampling respects the pixel budget and never lowers native resolution',()=>{
  assert.equal(coverRatio(1536,864,1,{},16),2);
  assert.equal(coverRatio(390,844,3,{},16),3);
  assert.equal(coverRatio(3840,2160,1.25,{},16),1.25);
  for(const [w,h,budget,ms] of [[1920,1080,6000000,16],[1920,1080,3000000,50],[3080,400,6000000,16]]){
    const scale=coverRatio(w,h,1,{},ms);
    assert.ok(scale>1&&scale*w<=4096&&scale*h<=4096&&scale*scale*w*h<=budget+1);
  }
});
test('limited devices and slow frame callbacks retain the normal launch buffer',()=>{
  for(const [device,ms] of [[{hardwareConcurrency:4},15],[{deviceMemory:2},18],[{},90]]){
    assert.equal(coverRatio(1280,720,1,device,ms),1);
  }
});

test('only the temporary reduced view caps the pixel budget at one megapixel',()=>{
  assert.equal(renderRatio(3840,2160,1.25),1.25);
  assert.equal(renderRatio(1920,1080,3),2);
  assert.equal(renderRatio(800,600,2,true),1);
  assert.equal(renderRatio(2000,2000,2,true),.5);
});

test('full quality requests an antialiased WebGL 2 context and passes it directly to the renderer',t=>{
  const gl={},canvas={width:3840,height:2160,getContext:t.mock.fn(()=>gl)};
  class Renderer{constructor(options){Object.assign(this,options);}}
  const renderer=tryFullRenderer(canvas,Renderer);
  assert.equal(canvas.width*canvas.height,1);
  assert.equal(canvas.getContext.mock.callCount(),1);
  const [type,params]=canvas.getContext.mock.calls[0].arguments;
  assert.equal(type,'webgl2');
  assert.equal(params.antialias,true);
  assert.equal(params.powerPreference,'high-performance');
  assert.equal(renderer.context,gl);
  assert.equal(renderer.canvas,canvas);
  assert.equal(renderer.antialias,true);
});

test('an unavailable full context is optional and a failed upgrade releases its allocation',t=>{
  const release=t.mock.fn(),canvas={getContext:()=>null};
  class Renderer{constructor(){throw Error('upgrade failed');}}
  assert.equal(tryFullRenderer(canvas,Renderer),null);
  canvas.getContext=()=>({isContextLost:()=>false,getExtension:()=>({loseContext:release})});
  assert.throws(()=>tryFullRenderer(canvas,Renderer),/upgrade failed/);
  assert.equal(release.mock.callCount(),1);
});

test('creation diagnostics distinguish browser disablement from allocation failure',()=>{
  const canvas=new EventTarget();
  let status='Could not create a WebGL context, GL_VENDOR = Disabled, GL_RENDERER = Disabled, ErrorMessage = BindToCurrentSequence failed';
  class Renderer{
    constructor(options){
      const event=Object.assign(new Event('webglcontextcreationerror'),{statusMessage:status});
      options.canvas.dispatchEvent(event);
      throw Error('Error creating WebGL context.');
    }
  }
  assert.throws(()=>openRenderer(canvas,Renderer,false),{code:'WEBGL_DISABLED'});
  status='Allocation failed';
  assert.throws(()=>openRenderer(canvas,Renderer,true),e=>!e.code&&e.message.includes('Error creating'));
});
test('a lightweight retry starts on a tiny canvas with no MSAA or forced high-performance GPU',()=>{
  const canvas=Object.assign(new EventTarget(),{width:3840,height:2160});
  class Renderer{constructor(options){Object.assign(this,options);}}
  const renderer=openRenderer(canvas,Renderer,true);
  assert.equal(renderer.canvas,canvas);
  assert.equal(canvas.width*canvas.height,1);
  assert.equal(renderer.antialias,false);
  assert.equal(renderer.powerPreference,'default');
});
test('a renderer cleanup error cannot retain a healthy context or lose an already-lost one twice',()=>{
  const steps=[];
  const gl={isContextLost:()=>steps.includes('release'),getExtension:()=>({loseContext:()=>steps.push('release')})};
  const renderer={getContext:()=>gl,dispose(){steps.push('dispose');throw Error('cleanup fault');}};
  assert.throws(()=>releaseRenderer(renderer));
  assert.throws(()=>releaseRenderer(renderer));
  assert.deepEqual(steps,['dispose','release','dispose']);
});
