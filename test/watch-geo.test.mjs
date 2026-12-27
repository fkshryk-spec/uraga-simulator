import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mercator,camera,dx,trackPoints,motion} from '../src/watch-geo.js';

test('world view picks a ship across the date line even when rotated and tilted',()=>{
  const view=camera({...mercator(179.99,31),zoom:12,bearing:42,tilt:60},1024,600);
  const ship=mercator(-179.99,30.999);
  const [x,y]=view.project(ship.x,ship.y);
  assert.ok(x>0&&x<1024&&y>0&&y<600);
  const ground=view.ground(x,y);
  assert.ok(Math.abs(dx(ground.x-ship.x))+Math.abs(ground.y-ship.y)<1e-12);
});
test('no extrapolation while moored, anchored, aground or without a course',()=>{
  const ship={origin:mercator(30,30),lat:30,observed:true,reportedCog:90,cog:90,sog:4};
  assert.ok(motion(ship,100).x>ship.origin.x);
  for(const navStatus of [1,5,6])assert.equal(motion({...ship,navStatus},60),ship.origin);
  assert.equal(motion({...ship,reportedCog:null},60),ship.origin);
});
test('track fragments are separated at missing credits or explicit breaks',()=>{
  const seen=Date.UTC(2001,0,1),id=1;
  const detail={properties:{mmsi:id,source:['ok','ok','unknown','ok','ok'],breaks:[4],
    times:[4,3,2,1,0].map(n=>new Date(seen-n*20000).toISOString())},
    geometry:{type:'LineString',coordinates:[0,1,2,3,4].map(i=>[30+i*.001,30])}};
  const list=trackPoints(detail,{id,seen},key=>key==='ok');
  assert.deepEqual(list.map(p=>p.start),[true,false,true,true]);
});
