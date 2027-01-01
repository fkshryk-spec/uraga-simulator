import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import frames from '../data/carrier-frames.json' with {type:'json'};
import {scoutDeck} from '../src/scout-deck.js';

test('parked display fits each historical deck and leaves a 15 m centre lane',()=>{
  for(const [id,[,,,,length,width]] of Object.entries(frames)){
    const group=scoutDeck(T,length,width);
    assert.ok(group.isGroup);
    let triangles=0;
    for(const c of group.children){
      const p=c.geometry.attributes.position;
      triangles+=p.count/3;
      assert.ok(p.array.every(Number.isFinite));
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        assert.ok(y>=0,id+' below deck');
        assert.ok(Math.abs(z)<=length*.335,id+' beyond main part of deck');
        if(c!==group.userData.crane)assert.ok(Math.abs(x)<=width/2,id+' side overhang');
        if(c.name!=='arresting-wires'){
          assert.ok(Math.abs(x)>7.5,id+' lane');
          if(x>0)assert.ok(z>0,id+' bridge');
        }
      }
      if(c.name!=='arresting-wires')for(let i=0;i<p.count;i+=3){
        // Endpoints outside the lane do not suffice if a face spans both sides.
        assert.ok(p.getX(i)*p.getX(i+1)>0&&p.getX(i)*p.getX(i+2)>0);
      }
    }
    assert.ok(triangles<8000);
    const p=group.getObjectByName('arresting-wires').geometry.attributes.position;
    const locations=new Set();
    for(let i=0;i<p.count;i++){
      const offset=(p.getZ(i)-length*.136)/3.39;
      assert.ok(Math.abs(offset-Math.round(offset))<.02);
      locations.add(Math.round(offset));
    }
    assert.deepEqual(locations,new Set([0,1,2,3,4,5,6]));
  }
});

test('preparation clears parking, support and barriers without hiding cables',()=>{
  const group=scoutDeck(T,195,23);
  const {crane,stow}=group.userData;
  const shown=()=>group.children.filter(c=>c.visible).map(c=>c.name);
  const normal=['arresting-wires','parked','ground-support','barrier'];
  assert.deepEqual(shown(),normal);
  stow();
  assert.deepEqual(shown(),['arresting-wires']);
  crane.visible=true;
  assert.deepEqual(shown(),['arresting-wires','display-crane']);
  stow(false);
  assert.deepEqual(shown(),normal);
  assert.doesNotThrow(()=>JSON.stringify(group));
});
