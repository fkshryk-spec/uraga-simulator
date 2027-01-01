import assert from 'node:assert/strict';
import test from 'node:test';
import {extraStrait,straitSources} from '../src/extra-strait.js';
import tables from '../data/extra-strait.json' with {type:'json'};

const first=Date.parse('2027-01-01T00:00:00+09:00'),start=Date.parse('2026-12-01T00:00:00+09:00');
test('JCG KAN6 · default sailing date and New Year midnight interpolate across day boundaries',()=>{
  const christmas=Date.parse('2026-12-25T00:00:00+09:00');
  for(const [name,low,negative,v,slack,high,positive,w] of [
    ['備讃瀬戸',93,'E',2.6,307,512,'W',3.2],
    ['速吸瀬戸',72,'S',4.4,266,464,'N',5.7],
    ['来島海峡',162,'N',7.8,351,550,'S',9.6]
  ]){
    const at=m=>extraStrait(name,christmas+m*60000);
    assert.equal(at(low).flow,negative);assert.equal(at(low).stationKnots,v);
    assert.equal(at(slack).stationKnots,0);
    assert.equal(at(high).flow,positive);assert.equal(at(high).stationKnots,w);
    for(const t of [start,christmas,first]){
      for(let m=0;m<1440;m++)assert(Number.isFinite(extraStrait(name,t+m*60000).stationKnots));
    }
    assert(Math.abs(extraStrait(name,first-1).stationKnots-extraStrait(name,first).stationKnots)<1e-5);
  }
});
test('JCG KAN6 · 2027 JST slacks and maxima use separate direction conventions',()=>{
  for(const [name,minute,flow,bearing,stationKnots] of [
    ['備讃瀬戸',95,'W',270,1.7],['備讃瀬戸',284,'E',90,0],['備讃瀬戸',460,'E',90,1.3],
    ['速吸瀬戸',74,'N',0,2.2],['速吸瀬戸',270,'S',180,0],['速吸瀬戸',466,'S',180,1.3],
    ['速吸瀬戸',1440+144,'N',0,2.3],
    ['来島海峡',138,'S',180,4.8],['来島海峡',343,'N',0,0],['来島海峡',527,'N',0,3.8]
  ])assert.deepEqual(extraStrait(name,first+minute*60000),{flow,bearing,stationKnots,forecast:true});
  for(const [name,series] of Object.entries(tables)){
    const days=new Set();
    assert(extraStrait(name,first).stationKnots>0);
    assert(first+series[0]*60000<start);
    for(let i=2;i<series.length;i+=2){
      const t=series[i];
      days.add(Math.floor(t/1440));
      assert.equal(extraStrait(name,first+t*60000).stationKnots,Math.abs(series[i+1])/10);
      assert(t>series[i-2]);
      const middle=extraStrait(name,Math.max(start,first+30000*(series[i-2]+t)));
      assert(middle.stationKnots<=Math.max(Math.abs(series[i+1]),Math.abs(series[i-1]))/10);
    }
    assert.equal(days.size,396);
    for(const ms of [NaN,start-1,first+series.at(-2)*60000+1])assert.equal(extraStrait(name,ms),null);
  }
});
test('JCG regional references without station tables never return fake readings',()=>{
  for(const station of ['早崎瀬戸','釣島水道','浦賀水道','伊良湖水道']){
    assert.match(straitSources[station],/kaiho\.mlit\.go\.jp/);
    assert.equal(extraStrait(station,first),null);
  }
});
