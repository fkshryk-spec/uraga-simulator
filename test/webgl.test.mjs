import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openRenderer,releaseRenderer} from '../src/webgl.js';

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
