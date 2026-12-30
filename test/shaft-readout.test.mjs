import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {dockingGear,dockingStep,dockingOrder,setDocking} from '../src/docking-drive.js';
import {shaftReadout} from '../src/shaft-readout.js';
import {createBoat} from '../src/dynamics.js';
import {configure199} from '../src/ferry199-drive.js';

const fleet=[...Object.values(ships),configure199(ships.ferry199,'electric')];
const spin=(b,seconds)=>{for(let i=0;i<seconds*60;i++)dockingStep(b,1/60);};

test('Twin controls · all parallel shafts have separate reversible orders and a differential moment',()=>{
  for(const p of fleet){
    const kind=dockingGear(p)?.kind,id=p.appearance??p.model;
    if(p.twinShaft&&kind!=='pod')assert.ok(kind==='twin'||kind==='electric',id);
    if(kind!=='twin'&&kind!=='electric')continue;
    for(const sign of [1,-1]){
      const b=createBoat(p),s={own:b};
      assert.ok(setDocking(s,true));
      assert.ok(dockingOrder(s,{port:sign*.62}));
      assert.equal(b.docking.order.starboard,0);
      assert.ok(dockingOrder(s,{starboard:-sign*.62}));
      assert.equal(b.docking.order.port,sign*.62);
      assert.equal(shaftReadout(b,'port').thrust,0);
      spin(b,30);
      const l=shaftReadout(b,'port'),r=shaftReadout(b,'starboard');
      assert.ok(sign*l.thrust>0&&Math.abs(l.thrust+r.thrust)<1e-8,id);
      assert.ok(sign*b.heading>0&&Math.hypot(b.x,b.z)<.1,id);
      assert.ok(dockingOrder(s,{port:0}));
      assert.equal(b.docking.order.starboard,-sign*.62);
    }
  }
});

test('Shaft instruments · signed thrust follows actual pitch or revolutions, never the lever',()=>{
  for(const p of [ships.ferry73,ships.ferry144,ships.ferry199,ships.cruise230,ships.ferry224]){
    const b=createBoat(p),s={own:b};
    assert.ok(setDocking(s,true));
    const key=b.docking.kind==='pod'?'pod':'starboard';
    assert.ok(dockingOrder(s,{[key]:-.8}));
    spin(b,1);
    const a=shaftReadout(b,key);
    assert.equal(a.order,-.8);
    assert.ok(a.thrust<0&&Math.abs(a.thrust)<.64);
    if(b.docking.pitch==='CPP'){
      assert.ok(a.pitch<0&&a.rpm>0);
      assert.equal(a.thrust,-a.pitch*a.pitch);
    }else{
      assert.equal(a.pitch,null);
      assert.ok(a.rpm<0);
    }
    assert.ok(dockingOrder(s,{[key]:0}));
    assert.equal(shaftReadout(b,key).thrust,a.thrust);
    spin(b,2);
    assert.ok(Math.abs(shaftReadout(b,key).thrust)<Math.abs(a.thrust));
  }
});
