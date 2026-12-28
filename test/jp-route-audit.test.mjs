import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {project} from '../src/coordinates.js';
import {jpRouteAudit,jpReporting} from '../src/jp-route-audit.js';
import {channelInfo} from '../src/jp-route-status.js';
import {signalById} from '../src/route-signal-table.js';
import {selfIntent} from '../src/route-signal-plan.js';
import {startWest,westInfo} from '../src/western.js';
import {bisanInfo} from '../src/bisan-rules.js';
import {bisanGeometry} from '../src/bisan-geometry.js';

test('施行規則4・9条　法定11航路のうち対水上限は7航路。逆潮の下限は別扱い',()=>{
  const capped=['uraga','nakanose','irago','bisanEast','bisanNorth','bisanSouth','mizushima'];
  const ids=Object.keys(jpRouteAudit);
  assert.equal(ids.length,11);
  assert.deepEqual(ids.filter(k=>jpRouteAudit[k].speed?.max===12),capped);
  for(const id of ['akashi','ukoEast','ukoWest','kurushima']){
    assert.match(jpRouteAudit[id].extra,/上限表に記載なし/);
    assert.equal(jpRouteAudit[id].speed?.max,undefined);
  }
  assert.match(jpRouteAudit.kurushima.speed.note,/潮流速＋4 kt/);
  for(const route of Object.values(jpRouteAudit)){
    for(const item of [route.vts,route.size,route.signal,route.report,route.speed].filter(Boolean))
      assert.match(item.url,/^https:\/\/laws\.e-gov\.go\.jp\/law\//);
  }
});

test('200 m巨大船と長さによる事前通報を混同しない。水島の短い船には別の期限',()=>{
  for(const key of Object.keys(jpRouteAudit)){
    const length=key==='irago'?130:key==='mizushima'?70:160;
    assert.equal(jpReporting(key,length-1),'');
    assert.match(jpReporting(key,length),length===70?/3時間前/:/前日正午/);
    assert.doesNotMatch(jpReporting(key,199),/巨大船/);
    assert.match(jpReporting(key,200),/巨大船.*前日正午/);
  }
  assert.match(jpReporting('mizushima',160),/前日正午/);
  assert.equal(jpReporting('unknown',330),'');
});

test('施行規則 別表第二の43項を昼夜確認。来島の追越し信号は指定区間で抑制',()=>{
  // e-Gov 348M50000800009, 別表第二. The letters here encode complete whistle groups.
  const flags='1NS 2NS 2NP 2N 1P 1NS 2NS 2NP 2N 2P 2S 2S 2P 2S 2S 1C 1C 1P 1P 1S 1P 1P 1S 1S 1P 1C 2P 1C 1CS 1S 1S 1S 1P 1P 1P 1P 1P 1C 1C 1C 1C 1C 1C'.split(' ');
  const signatures='R RS RP R L XR XS XP X P S S P S S X X L L R L L R R L X P X XR R R R L L L L L X X X X X X'.split(' ');
  const sounds={R:'--.-',L:'--..-',S:'---.',P:'---..',X:'----'};
  for(let i=0;i<43;i++){
    const row=signalById.get(String(i+1));
    assert.equal(row.flags,flags[i]);
    assert.deepEqual(row.sounds,Array.from(signatures[i],s=>sounds[s]));
  }
  const overtaking=(lon,lat)=>selfIntent({own:{...project(lon,lat),spec:ships.container}}).canOvertake;
  assert.equal(overtaking(132.9843,34.1183),false);
  assert.equal(overtaking(132.941,34.159),true);
});

test('明石は右側・上限なし。伊良湖はできる限り右側・横断時は12kt判定から外れる',()=>{
  for(const mode of ['akashi','irago']){
    const sim=startWest(ships,mode,'container','archive',1);
    const state=channelInfo(sim);
    assert.equal(state.wrong,false);
    assert.equal(state.limit,mode==='irago'?12:null);
    assert.match(westInfo(sim,j=>j).cue,/右側/);
    sim.own.heading+=Math.PI;
    assert.equal(channelInfo(sim).wrong,true);
    sim.own.heading-=Math.PI/2;
    assert.equal(channelInfo(sim).crossing,true);
    assert.equal(channelInfo(sim).limit,null);
  }
});

test('伊良湖は行き会って衝突のおそれがある非巨大船に対してのみ巨大船避航を案内',()=>{
  const sim=startWest(ships,'irago','ferry144','archive',1);
  const b=sim.own;
  const [[lon,lat],[x,y]]=sim.west.route.chart.tss.separation[0];
  const a=project(lon,lat),z=project(x,y);
  const angle=Math.atan2(z.x-a.x,a.z-z.z);
  const along=(f,d)=>({x:a.x+(z.x-a.x)*f+Math.cos(angle)*d,z:a.z+(z.z-a.z)*f+Math.sin(angle)*d});
  Object.assign(b,along(.25,100),{heading:angle});
  sim.dx=Math.sin(angle)*5;sim.dz=-Math.cos(angle)*5;
  const other={...along(.6,-100),active:true,spec:ships.container,speed:5,dx:-sim.dx,dz:-sim.dz};
  sim.traffic=[other];
  assert.equal(channelInfo(sim).giant,true);
  other.spec=ships.ferry144;assert.equal(channelInfo(sim).giant,false);
  other.spec=ships.container;b.spec=ships.container;assert.equal(channelInfo(sim).giant,false);
  b.spec=ships.ferry144;
  Object.assign(other,along(.05,-100));
  assert.equal(channelInfo(sim).giant,false);
});

test('宇高で備讃東航路の巨大船と接近する場合の避航案内',()=>{
  const lane=bisanGeometry().byId.ukoEast;
  const [a,b]=lane.axis,heading=Math.atan2(b.x-a.x,a.z-b.z);
  const other={...project(134.010,34.427),active:true,heading:-1.8,speed:6,spec:ships.container,dx:-6,dz:1.3};
  const own={...project(133.988,34.407),heading,speed:6,spec:ships.container};
  const sim={own,traffic:[other],time:0,west:{},dx:(other.x-own.x)/345+other.dx,dz:(other.z-own.z)/345+other.dz};
  assert.equal(bisanInfo(sim).routeId,'ukoEast');
  assert.match(bisanInfo(sim).warning,/備讃東の巨大船/);
  other.spec=ships.ferry144;
  assert.doesNotMatch(bisanInfo(sim).warning,/備讃東の巨大船/);
});

