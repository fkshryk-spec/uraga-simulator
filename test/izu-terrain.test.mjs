import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {rimTiles} from '../src/izu-rim.js';
import {startWest} from '../src/western.js';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {westLand}=await import('../src/west-land.js');
const {waterfront}=await import('../src/foreign-scene.js');
hook.deregister();

test('the three Izu visual DEM patches retain their extents and missing data',()=>{
  const report=rimTiles.map(([site,west,north,east,south,w,h])=>{
    assert.ok(west<east&&north>south);
    assert.ok(h.every(v=>Number.isInteger(v)&&v>=-1));
    return [site,w,h.length/w,h.filter(v=>v>=0).length,Math.max(...h)];
  });
  assert.deepEqual(report,[['miike',56,38,2128,770],['miike',40,56,1326,33],['mikura',48,54,2156,303]]);
});

test('pier equipment, sloping protection and reef centres stay specific to each port',()=>{
  const sim=startWest(ships,'izuRun',undefined,'archive',0);
  const chart=sim.west.route.chart;
  const land=westLand(new T.Scene(),sim.west.geography);
  const group=new T.Group(),update=waterfront(chart,group,land,sim.coast,null,'izuRun');
  const inclined=m=>m.instanceMatrix.array.some((v,i)=>i%16===9&&Math.abs(v)>.1);
  try{
    for(const key of ['motomachi','miike','mikura']){
      const port=chart.ports.find(p=>p.key===key),eye=chart.toLocal(port.lon,port.lat);
      land({position:{...eye,y:20}},sim.own,true,false);
      update(eye,false,null,eye);
      const site=group.getObjectByName('izu-'+key);
      const terminal=site.getObjectByName('terminal');
      assert.ok(terminal?.count,key);
      if(key==='motomachi')assert.ok(inclined(terminal));
      else {
        assert.ok(inclined(site.getObjectByName('wave-guard')),key);
        for(const name of ['armour-units','revetment-panels']){
          const panels=site.getObjectByName(name);
          assert.ok(panels?.count,key+' '+name);
          assert.ok(panels.instanceMatrix.array.every(Number.isFinite));
        }
      }
      const rock=site.getObjectByName('kurama-ne');
      if(key==='miike'){
        assert.ok(rock?.count>100);
        const walk=site.getObjectByName('covered-walk');
        assert.ok(walk?.count>=30);
        assert.ok(walk.instanceMatrix.array.every(Number.isFinite));
        const tops=terminal.parent.children.filter(m=>m.isMesh&&!m.isInstancedMesh);
        assert.ok(tops.some(m=>m.position.y>12),'Miike roof cap');
        assert.ok(tops.some(m=>m.position.y>10&&m.position.y<12),'Miike lantern');
        rock.updateWorldMatrix(true,false);
        const matrix=new T.Matrix4(),v=new T.Vector3();
        for(let i=0;i<rock.count;i++){
          rock.getMatrixAt(i,matrix);
          v.setFromMatrixPosition(matrix).applyMatrix4(rock.matrixWorld);
          assert.ok(sim.coast.inland(v.x,v.z),'rock centre must stay on charted land');
        }
      }else assert.equal(rock,undefined);
      const cluster=group.getObjectByName('shore-neighborhood');
      const n=cluster.getObjectByName('shore-Canopy').count;
      assert.ok(n>0&&n<=2124,key);
      update(eye,true,null,eye);
      assert.equal(cluster.visible,false,key);
    }
  }finally{
    update.dispose();
    land.dispose();
  }
});
