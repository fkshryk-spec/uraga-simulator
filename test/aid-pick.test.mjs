import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Group,PerspectiveCamera,Scene,Vector3} from '../vendor/three.module.min.js';
import {pickAid} from '../src/aid-pick.js';
import {bayMarks,timberLight} from '../src/bay-aids.js';
import {signalAt} from '../src/mark-signals.js';
import {world} from '../src/area-data.js';
import {foreignFeatures} from '../src/overseas.js';
const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(id,ctx);
}});
const {addMarks}=await import('../src/marks.js');
hook.deregister();
const rect={left:61,top:32,width:1010,height:630};
const night=Date.parse('2026-12-29T20:00:00+09:00');
const camera=new PerspectiveCamera(35,rect.width/rect.height,.1,30000);
function aim({x,z},y,range=90){
  camera.position.set(x,y+10,z+range);camera.lookAt(x,y,z);
  camera.setViewOffset(rect.width,rect.height,0,37,rect.width,rect.height);
  camera.updateMatrixWorld();
  const p=new Vector3(x,y,z).project(camera);
  return [rect.left+(1+p.x)*rect.width/2,rect.top+(1-p.y)*rect.height/2];
}
test('visible markers in nested scenes use tap coordinates including view offsets and tidal height',()=>{
  for(const m of [timberLight,bayMarks.find(m=>m.type==='buoy'),bayMarks.find(m=>m.type==='beacon')]){
    const scene=new Scene(),g=new Group();scene.add(g);
    addMarks(g,null,[m]);
    const point=aim(m,m===timberLight?6:4);
    g.userData.tideOffset=1.4;
    g.userData.updateLights(1,camera,night);scene.updateMatrixWorld();
    assert.equal(pickAid(scene,camera,rect,...point),m);
    assert.equal(pickAid(scene,camera,rect,0,0),undefined);
    g.visible=false;
    assert.equal(pickAid(scene,camera,rect,...point),undefined);
    g.visible=true;camera.rotateY(Math.PI);camera.updateMatrixWorld();
    assert.equal(pickAid(scene,camera,rect,...point),undefined);
  }
});
test('a distant night flash remains selectable without an invisible tower hitbox',()=>{
  const scene=new Scene(),point=aim(timberLight,12,7500);
  addMarks(scene,null,[timberLight]);scene.updateMatrixWorld();
  for(const seconds of [0,1,2,3,4,5,6]){
    scene.userData.updateLights(seconds,camera,night);
    assert.equal(signalAt(timberLight.light,seconds,0),seconds%3?null:'red');
    assert.equal(pickAid(scene,camera,rect,...point),seconds%3?undefined:timberLight);
  }
});
test('nearest lighthouse to Big Sight is distinct from nearest floating aid, with one position on all routes',()=>{
  const rad=Math.PI/180,lat=35.6297838*rad;
  const distance=m=>12742000*Math.asin(Math.sqrt(Math.sin((m.lat*rad-lat)/2)**2+
    Math.cos(lat)*Math.cos(m.lat*rad)*Math.sin((m.lon-139.7940769)*rad/2)**2));
  const order=[...bayMarks].sort((a,b)=>distance(a)-distance(b));
  assert.equal(order[0].type,'buoy');
  assert.equal(order.find(m=>['lighthouse','beacon'].includes(m.type)),timberLight);
  assert.equal(Math.round(distance(timberLight)),2541);
  for(const k of ['izuRun','minamitori','ogasawara']){
    const match=foreignFeatures(world[k]).marks.find(m=>m.name===timberLight.name);
    assert.equal(match.lat,timberLight.lat);assert.equal(match.lon,timberLight.lon);
  }
});
