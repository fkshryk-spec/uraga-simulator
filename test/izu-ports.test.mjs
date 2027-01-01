import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {izuSites,izuPreferred,izuFits} from '../src/izu-ports.js';
import {startWest} from '../src/western.js';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {landingAt,updateLines,releaseLines} from '../src/coastal-berth.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {advanceFrame} from '../src/simulation.js';

test('Miike · preserve the GSI inland water polygon and surrounding quay',()=>{
  const site=izuSites.find(s=>s.key==='miike');
  const {coast,west}=startWest(ships,'izuRun','izu118','archive',site.part);
  // Samples inside the enclosed basin, on its southern rim and out at sea.
  for(const [lat,dry] of [[34.07975,false],[34.079575,true],[34.0793,false]]){
    const p=west.route.chart.toLocal(139.56607,lat);
    assert.equal(coast.inland(p.x,p.z),dry,String(lat));
    assert.equal(coast.ground({...p,heading:0,spec:{length:3,beam:1}}),dry);
  }
});
const places=atlasCatalogue().filter(p=>p.izu);
for(const port of izuSites){
  const key=izuPreferred(port),start=n=>startWest(ships,'izuRun',key,'archive',port.part+n);
  test(port.en+' inbound · coastline every 3 m, start and resume',()=>{
    const s=start(0),path=s.west.path,b=s.own;
    assert.equal(fits(places.find(p=>p.part===port.part),key),'');
    assert.equal(izuFits(port,ships.izu118),port.key!=='aoga');
    assert.ok(!s.coast.ground(b)&&!s.coast.outside(b),'initial position');
    advanceFrame(s,.05,1);
    assert.ok(!s.over&&s.time>0);
    const replay=start(0);restore(replay,snapshot(s));
    assert.equal(replay.west.route.izu.site.key,port.key);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],dx=path[i].x-a.x,dz=path[i].z-a.z;
      const n=Math.ceil(Math.hypot(dx,dz)/3);
      for(let j=0;j<=n;j++){
        const v={x:a.x+dx*j/n,z:a.z+dz*j/n,heading:Math.atan2(dx,-dz),spec:b.spec};
        assert.ok(!s.coast.outside(v)&&!s.coast.ground(v),'blocked '+i+' at '+j+'/'+n);
      }
    }
  });
  test(port.en+' quay · landing face, make fast and release',()=>{
    const s=start(20);
    assert.ok(!s.coast.ground(s.own),'alongside');
    assert.equal(s.west.arrived,false);
    s.groundSpeed=0;s.berthFace=landingAt(s);
    assert.equal(s.berthFace?.edge.key,'izu-'+port.key);
    updateLines(s);s.time+=2;updateLines(s);
    assert.equal(s.mooring?.edge.key,'izu-'+port.key);
    releaseLines(s);assert.ok(!s.mooring);
  });
}
