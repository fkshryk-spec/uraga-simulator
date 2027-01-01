import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {sadoSites,sadoFits} from '../src/sado-ports.js';
import {startWest} from '../src/western.js';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {landingAt,updateLines,releaseLines} from '../src/coastal-berth.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {advanceFrame} from '../src/simulation.js';
const places=atlasCatalogue().filter(p=>p.sado);
for(const port of sadoSites){
  const key=port.preferred,start=n=>startWest(ships,'sadoRun',key,'archive',port.part+n);
  test(port.en+' inbound · coastline every 10 m, start and resume',()=>{
    assert.ok(!start(20).coast.ground(start(20).own));
    const s=start(0),path=s.west.path,b=s.own;
    assert.equal(fits(places.find(p=>p.part===port.part),key),'');
    assert.equal(sadoFits(port,ships[key]),true);
    assert.ok(!s.coast.ground(b)&&!s.coast.outside(b),'initial position');
    advanceFrame(s,.05,1);
    assert.ok(!s.over&&s.time>0);
    const replay=start(0);restore(replay,snapshot(s));
    assert.equal(replay.west.route.sado.site.key,port.key);
    let metres=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],dx=path[i].x-a.x,dz=path[i].z-a.z;
      metres+=Math.hypot(dx,dz);
      const n=Math.ceil(Math.hypot(dx,dz)/10);
      for(let j=0;j<=n;j++){
        const v={x:a.x+dx*j/n,z:a.z+dz*j/n,heading:Math.atan2(dx,-dz),spec:b.spec};
        assert.ok(!s.coast.outside(v)&&!s.coast.ground(v),'blocked '+i+' at '+j+'/'+n);
      }
    }
    console.log(port.part,metres/1852,metres/1852*60/port.minutes);
  });
  test(port.en+' quay · landing face, make fast and release',()=>{
    const s=start(40);
    assert.ok(!s.coast.ground(s.own),'alongside');
    assert.equal(s.west.arrived,false);
    s.groundSpeed=0;s.berthFace=landingAt(s);
    assert.equal(s.berthFace?.edge.key,'sado-'+port.key);
    updateLines(s);s.time+=2;updateLines(s);
    assert.equal(s.mooring?.edge.key,'sado-'+port.key);
    releaseLines(s);assert.ok(!s.mooring);
  });
}
