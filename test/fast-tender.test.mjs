import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {makeCoast,startSim} from '../src/simulation.js';
import {davitLabel,davitPose,launchBoat,recall,tenderStep,tenders,types} from '../src/tender.js';

test('Fast boat is a separate single-point Blender rig with matching fleet dimensions',()=>{
  const b=readFileSync(new URL('../assets/harbor/tender.glb',import.meta.url));
  const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.match(g.asset.generator,/Blender/);
  for(const m of ['ram','strap','operator','cradle','jib','falls','hook'])assert.ok(g.nodes.some(o=>o.name===m));
  const craft=g.nodes.find(o=>o.name==='rapid');
  const bounds=g.accessors[g.meshes[craft.mesh].primitives[0].attributes.POSITION];
  const [w,h,l]=bounds.max.map((x,i)=>x-bounds.min[i]);
  assert.ok(Math.abs(types.rapid[2]-l)<.05&&Math.abs(types.rapid[3]-w)<.05);
  assert.ok(h>=2.26&&h<=2.5);
});

test('Fast boat pays out and recovers at measured speed, with parent held and no concurrent painter release',()=>{
  const hulls=Object.values(ships).filter(p=>tenders(p).includes('rapid'));
  assert.ok(hulls.length>=5);
  for(const p of hulls){
    const s=startSim(ships,{features:[]},makeCoast(coast),'yoshikura');
    s.feed={weather:{wind:2}};
    s.own.spec=p;
    s.coast=null; // isolate the mechanism without claiming clearance at this berth
    assert.ok(launchBoat(s,'rapid'),p.name);
    const q=s.tender,phases=new Set(),dt=1/60;
    let descend=0,lift=0;
    for(let i=0;i<45/dt&&s.tender;i++){
      const pos=davitPose(q),label=davitLabel(q)?.[0];
      if(q.phase==='lower')phases.add(label);
      assert.ok(pos.single&&pos.tipY>pos.hookY+.4);
      if(!pos.detach)assert.ok(Math.abs(pos.hookY-pos.y-1.97)<1e-6);
      if(pos.angle>0)assert.equal(pos.lash,0);
      if(pos.detach>0)assert.equal(pos.y,0);
      if(pos.painter<1)assert.equal(pos.detach,1);
      if(pos.away>0)assert.equal(pos.painter,0);
      if(q.phase==='ride')recall(s);
      const y=q.y;tenderStep(s,dt);
      const rate=(q.y-y)/dt;
      assert.ok(Math.abs(rate)<=1);
      if(label==='降下中')descend=Math.max(descend,-rate);
      if(label==='揚収中')lift=Math.max(lift,rate);
    }
    assert.deepEqual([...phases],['格納位置','固縛解除・吊り上げ','振り出し','降下中','着水','フック外し','ペインターを放す','離脱']);
    assert.ok(descend>.89&&lift>.89);
    assert.equal(s.tender,undefined);
    assert.equal(s.time,0);
  }
});
