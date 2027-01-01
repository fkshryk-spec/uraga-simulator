import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {routeSignalTable,signalById} from '../src/route-signal-table.js';
import {selfIntent,contactIntent,teachingArea} from '../src/route-signal-plan.js';
import {availableSounds,signalPlayer} from '../src/route-signals.js';
import {paintFlag,paintHoist} from '../src/route-flag-paint.js';
import {drawRouteFlags,signalWidth} from '../src/route-flags.js';

const ship=(lon,lat,gt=100)=>({...project(lon,lat),spec:{gt,model:'cargo',beam:32},active:true});
const s={own:ship(133.93,34.412),mode:'mizushima'};
const canvas={getContext:()=>new Proxy({},{get:()=>()=>{}})};

test('H旗は掲揚側が白、反対側が赤の等幅。旗幅は船型で決まり、巨大船でも一定寸法以内',()=>{
  const pixels=new Array(128);
  paintFlag({save(){},translate(){},scale(){},restore(){},
    fillRect(x,y,w,h){
      assert.equal(y,0);assert.equal(h,1);
      pixels.fill(this.fillStyle,x*128,(x+w)*128);
    }},'H');
  assert.deepEqual(pixels,[...Array(64).fill('#fff'),...Array(64).fill('#ed1935')]);
  const widths=[[10,3.1],[79,18],[144,23],[224.5,26],[364,51]].map(([length,beam])=>signalWidth({length,beam}));
  assert(widths[0]<=.35&&widths[2]<1&&widths.at(-1)<=1.5);
  assert(widths.every((width,i)=>width>0&&(!i||width>widths[i-1])));
});

test('施行規則別表第二43項、港則法の水島10・関門34・京浜40・千葉7・那覇4種類',()=>{
  assert.equal(signalById.size,138);
  const counts={};
  for(const d of routeSignalTable){
    counts[d.area]=(counts[d.area]||0)+1;
    assert.match(d.flags,/^[12][A-Z]{1,2}$/);
    paintHoist(canvas,d.flags);
    if(!isNaN(+d.id))assert.ok(d.sounds.length);
    else assert.equal(d.sounds.length,0);
  }
  assert.deepEqual(counts,{tokyo:10,irago:3,akashi:4,bisan:22,kurushima:4,mizushima:10,kanmon:34,chibaPort:7,tokyoPort:11,kawasakiPort:14,yokohamaPort:15,nahaPort:4});
  assert.deepEqual(routeSignalTable.slice(17,39).map(s=>s.flags),
    '1P 1P 1S 1P 1P 1S 1S 1P 1C 2P 1C 1CS 1S 1S 1S 1P 1P 1P 1P 1P 1C 1C'.split(' '));
  assert.deepEqual(signalById.get('29').sounds,['----','--.-']);
  assert.deepEqual(signalById.get('2').sounds,['--.-','---.']);
  assert.deepEqual(signalById.get('3').sounds,['--.-','---..']);
  assert.deepEqual(signalById.get('27').sounds,['---..']);
});
test('選択した進路に追随し、昼と夜、通過船、100 GT境界を区別',()=>{
  assert.equal(selfIntent(s).row.id,'31');
  const selected={...s,routeSignalSelection:{area:'bisan',id:'18'}};
  assert.equal(selfIntent(selected).row.flags,'1P');
  assert.deepEqual(availableSounds(selfIntent(selected),1).map(o=>o.pattern),['-.','-..']);
  assert.deepEqual(availableSounds(selfIntent(selected),0).map(o=>o.pattern),['--..-','-.','-..']);
  assert.equal(selfIntent({...s,own:ship(133.93,34.412,99)}).row,null);
  assert.equal(selfIntent({...s,mode:'bisan'}).row,null);
  assert.equal(selfIntent({...selected,own:ship(139.78,35.23),mode:'yokosuka'}).row.id,'5');
  const k=selfIntent({own:ship(130.96,33.96),mode:'kanmon'});
  assert.equal(k.row.flags,'1WM');assert.deepEqual(availableSounds(k,0),[]);
  const t=selfIntent({own:ship(133.71,34.46),mode:'tamashima'});
  assert.equal(t.row.flags,'2TS');assert.deepEqual(availableSounds(t,0),[]);
});
test('AIS・架空交通の航行予定を使う。ほかの海域・錨泊・不明の行先には代用しない',()=>{
  const a={...ship(133.83,34.383),voyage:{id:'mizushima',source:'ais',edges:[{id:'mizuw-mizuin'}]}};
  assert.equal(contactIntent(a).flags,'1S');
  const b={...a,voyage:{id:'mizushima',source:'exercise',edges:[{id:'mizue-mizuin'}]}};
  assert.equal(contactIntent(b).flags,'1P');
  assert.equal(contactIntent({...a,navStatus:1}),null);
  assert.equal(contactIntent({...a,voyage:{}}),null);
  assert.equal(contactIntent({...a,routeHeld:true}),null);
  assert.equal(contactIntent({...a,...ship(103.8,1.2)}),null);
  assert.equal(teachingArea({lon:-74,lat:40.6}),null);
  assert.equal(contactIntent({...ship(139.78,35.22),voyage:{id:'yokosuka',edges:[{id:'yos'}]}}).flags,'1P');
  assert.equal(contactIntent({...ship(130.95,33.96),voyage:{id:'shimonoseki'}}).flags,'2S');
});
test('汽笛の実時間と中断を検証',()=>{
  const times=[],parts=[],status=[],tasks=[];
  const player=signalPlayer((_,d)=>{parts.push(d);return true;},()=>times.push('stop'),
    (fn,delay)=>{tasks.push(fn);times.push(delay);return fn;},fn=>tasks.splice(tasks.indexOf(fn),1));
  player.start(s.own,'--.-',n=>status.push(n));
  while(tasks.length)tasks.shift()();
  assert.deepEqual(parts,[4.2,4.2,1,4.2]);
  assert.deepEqual(times,[5200,5200,2000,4200]);
  assert.deepEqual(status,[1,2,3,4,null]);
  player.start(s.own,'-..',()=>{});player.cancel();
  assert.equal(tasks.length,0);assert.equal(times.at(-1),'stop');
});
test('3Dの旗は自船と他船に取り付け、日没で降ろし、翌日と進路変更を反映',async()=>{
  const T=await import('../vendor/three.module.min.js');
  const body=()=>{
    const g=new T.Group();g.userData.beam=32;g.add(new T.Mesh(new T.BoxGeometry()));return g;
  };
  const own=body(),cpu=body(),groups=new Map([['own-cargo',own],['cpu',cpu]]);
  const ship2={...s.own,id:'cpu',voyage:{id:'mizushima',edges:[{id:'mizue-mizuin'}]}};
  const sim={...s,traffic:[ship2],time:0};
  const before=globalThis.document;
  try{
    globalThis.document={createElement:()=>canvas};
    drawRouteFlags(T,sim,groups,1,false);
    assert.equal(own.getObjectByName('routeHoist'),undefined);
    sim.showIntentFlag=true;
    drawRouteFlags(T,sim,groups,1,false);
    assert.equal(own.getObjectByName('routeHoist').userData.flags,'1S');
    assert.equal(cpu.getObjectByName('routeHoist').userData.flags,'1P');
    const ownSignal=own.getObjectByName('routeHoist'),otherSignal=cpu.getObjectByName('routeHoist');
    assert.equal(ownSignal.scale.x,otherSignal.scale.x);
    const width=ownSignal.scale.x;
    sim.pilotStation={};
    for(let t=0;t<8;t+=.25){
      sim.time=t;
      ship2.x=sim.own.x+t*20;
      drawRouteFlags(T,sim,groups,1,false);
      const pilot=own.getObjectByName('pilotHoist'),h=pilot.children[2];
      assert.equal(pilot.userData.flags,'H');
      assert.equal(pilot.scale.x,width);
      const rgb=h.geometry.attributes.color;
      assert(h.material.vertexColors&&rgb.count===12);
      for(let i=0;i<rgb.count;i++){
        assert(i<6?h.geometry.attributes.position.getX(i)<=0:h.geometry.attributes.position.getX(i)>=0);
        assert(i<6?rgb.getY(i)===1:rgb.getX(i)>.7&&rgb.getY(i)<.05);
      }
      assert.equal(otherSignal.scale.x,width);
      assert(Math.abs(Math.sin(h.rotation.y))>.75);
      assert(h.position.y-h.scale.y/2>ownSignal.children[2].position.y+ownSignal.children[2].scale.y/2);
    }
    drawRouteFlags(T,sim,groups,0,false);
    assert(own.getObjectByName('pilotHoist').visible);
    assert(own.getObjectByName('pilotHoist').children[2].material.color.r<.1);
    sim.pilotStation=null;
    drawRouteFlags(T,sim,groups,0,false);
    assert(!own.getObjectByName('pilotHoist').visible);
    assert.equal(own.getObjectByName('routeHoist').visible,false);
    assert.equal(cpu.getObjectByName('routeHoist').visible,false);
    sim.routeSignalSelection={area:'bisan',id:'29'};
    drawRouteFlags(T,sim,groups,1,false);
    assert.equal(own.getObjectByName('routeHoist').userData.flags,'1CS');
    assert.equal(own.children.length,3);
  }finally{
    if(before)globalThis.document=before;else delete globalThis.document;
  }
});

