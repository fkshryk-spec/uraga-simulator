import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import lengths from '../data/ship-lengths.json' with {type:'json'};
import {sourceLedger} from '../src/ship-sources.js';
import {navalChoices} from '../src/naval-picker.js';
import {launchShips} from '../src/launch.js';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {excluded,hiddenShip} from '../src/passage-rules.js';
import {sailingRegions,regions} from '../src/world.js';
import {resumeRestriction} from '../src/voyage-log.js';
import {civilianReport} from '../src/ais-coast.js';
import {dockingGear} from '../src/docking-drive.js';
import {performanceTrials} from '../src/performance-card.js';
import {ghostShape} from '../src/ghost-view.js';
import {mountFleet} from '../src/fleet-model.js';
import {profiles} from '../src/hull-sections.js';
const imports=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const [{GLTFLoader},{makeBoat}]=await Promise.all([
  import('../vendor/loaders/GLTFLoader.js'),import('../src/boats.js')
]).finally(()=>imports.deregister());
for(const [id,length,beam,draft,tons,crew] of [
  ['transport80',80,17,3,2400,30],['transport120',120,23,4,3500,40]
]){
  const spec=ships[id],large=length===120;
  const options=[{value:id,dataset:{extra:''}},{value:'container',dataset:{}}];
  test(id+' · published approximate specifications, domestic class-only selector and controls',()=>{
    const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
    assert.equal(shell.split('<option value="'+id+'"').length,3);
    assert.equal(spec.name,'輸送艦 '+length+'m級');
    assert.deepEqual([spec.length,spec.beam,spec.draft,spec.displacementTons,spec.crew,spec.maxKnots],[length,beam,draft,tons,crew,15]);
    assert.equal(lengths.main[id].length,spec.length);
    assert.equal(lengths.main[id].status,'公表概数');
    assert.ok(sourceLedger.vessels[id].refs[0].scope[0].includes('公表概数'));
    assert.ok(sourceLedger.vessels[id].refs.every(r=>!r.url));
    assert.equal(sourceLedger.vessels[id].name[0],spec.name);
    assert.equal(navalChoices([{id,...spec}])[0].path[2],'輸送艦');
    assert.equal(navalChoices([{id,...spec}],true)[0].path[2],'Transport ship');
    assert.deepEqual(launchShips(options,true,'north').map(o=>o.value),['container',id]);
    assert.deepEqual(launchShips(options,false,'north').map(o=>o.value),['container']);
    const gear=dockingGear(spec);
    assert.equal(gear.bow,large);assert.equal(gear.stern,false);
    assert.equal(spec.handlingEstimate,true);
    const {turn,stop12}=performanceTrials(spec);
    assert.ok(turn.tactical>0&&turn.advance>0&&stop12.metres>0);
  });
  test(id+' · no overseas selector, saved passage or civilian AIS fallback',()=>{
    const atlas=atlasCatalogue();
    assert.equal(fits(atlas.find(p=>p.main),id),'');
    for(const p of atlas.filter(p=>p.kind!=='view'&&(p.z!=='jp'||p.both)))assert.ok(fits(p,id),p.uid);
    const state={mode:'north',own:{spec}};
    assert.equal(civilianReport({appearance:id}),false);
    assert.equal(ghostShape(id,false),undefined);
    assert.equal(ghostShape(id,true),id);
    for(const mode of [...sailingRegions.filter(k=>!regions[k].domestic||regions[k].civilOnly),'world']){
      assert.ok(excluded(mode,id)&&hiddenShip(mode,id),mode);
      assert.ok(!launchShips(options,true,mode).some(o=>o.value===id));
      assert.ok(resumeRestriction(state,{state:{...state,mode}}),mode);
    }
  });
  test(id+' · GLB has true-scale dimensions and moving cargo/ramp survive asynchronous swap',async()=>{
    const body=makeBoat(id,length,beam);
    assert.equal(body.userData.fleetKey,id);
    assert.ok(profiles[id+'_'+length]);
    const parts=name=>body.children.filter(m=>m.name===name);
    const cargo=[...parts('cargo'),...parts('truck')];
    const ramps=parts(large?'starboard-ramp':'bow-ramp');
    assert.equal(cargo.length,large?14:10);
    assert.equal(parts('bow-door').length,large?0:2);
    assert.equal(ramps.length,large?2:1);
    body.userData.stroke({ramp:.34});
    if(!large){
      assert.ok(parts('bow-door').every(m=>Math.abs(m.rotation.y)>1.55));
      assert.ok(ramps[0].rotation.x>1.57);
    }
    body.userData.stroke({ramp:1,unloaded:1});
    const bytes=readFileSync(new URL('../assets/fleet/'+id+'.glb',import.meta.url));
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    const mesh=body.children[0];mesh.geometry=mountFleet(T,scene);
    const bound=mesh.geometry.boundingBox,size=bound.getSize(new T.Vector3());
    assert.ok(Math.abs(size.z-length)<.02&&Math.abs(size.x-beam)<.02);
    assert.ok(Math.abs(bound.min.y+draft)<.02);
    assert.equal(cargo.filter(m=>m.visible).length,0);
    const open=new T.Box3().setFromObject(body,true);
    assert.ok(large?open.max.x>18:open.min.z< -48);
    body.userData.stroke({ramp:0,unloaded:0});
    const closed=new T.Box3().setFromObject(body,true);
    assert.ok(closed.min.z>=-length/2-.05&&closed.max.x<beam/2+.05);
    assert.ok(cargo.every(m=>m.visible));
  });
}
