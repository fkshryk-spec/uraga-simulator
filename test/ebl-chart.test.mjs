import test from 'node:test';
import assert from 'node:assert/strict';
import {distancePreference,setDistancePreference} from '../src/distance.js';
import {plotRows,plotInks,plotDashes,bearingTo,bearingText,chartPoint,screenPoint,aimMarker,setMarkers,trackMarkers,clearMarkers,
  hasMarkers,routeMarkers,markerRows,drawMarkers} from '../src/ebl-chart.js';

const near=(actual,expected,epsilon=1e-9)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' != '+expected);
const RAD=Math.PI/180;
// The small chart: 50 m per pixel, own ship drawn at (130,100).
const frame={w:260,h:200,m:.02,ox:130,oy:100,x:1000,z:2000};
// The full chart: 20 m per pixel about its centre, which is not own ship.
const chart={w:1200,h:800,m:.05,ox:600,oy:400,x:5000,z:-3000,full:true,inks:plotInks.day,halo:'#ffffffec'};
const own={x:1000,z:2000,heading:200*RAD};
const from=(dx,dz,p=own)=>({x:p.x+dx,z:p.z+dz});
function recorder(){
  const calls=[];
  const ctx=new Proxy({measureText:text=>({width:text.length*5})},{
    get:(real,key)=>real[key]??((...args)=>{calls.push([key,...args]);}),
    set:(real,key,value)=>{calls.push([key,value]);return true;}
  });
  return {ctx,calls,all:name=>calls.filter(c=>c[0]===name).map(c=>c.slice(1))};
}

test('true bearings read clockwise from north with x east and z south, in every quadrant and across north',()=>{
  const o={x:0,z:0};
  for(const [x,z,deg] of [[0,-1,0],[1,-1,45],[1,0,90],[1,1,135],[0,1,180],[-1,1,225],[-1,0,270],[-1,-1,315]])
    near(bearingTo(o,{x,z}),deg);
  near(bearingTo({x:50,z:-20},{x:50,z:-70}),0);
  near(bearingTo(o,{x:-1,z:-1000}),360-Math.atan(.001)/RAD);
  near(bearingTo(o,{x:1,z:-1000}),Math.atan(.001)/RAD);
  assert.equal(bearingText(45),'045.0°T');
  assert.equal(bearingText(7.25),'007.3°T');
  assert.equal(bearingText(bearingTo(o,{x:-2,z:-1000})),'359.9°T');
  assert.equal(bearingText(359.96),'000.0°T');
  assert.equal(bearingText(-90),'270.0°T');
});
test('a frame converts chart pixels to the world and back',()=>{
  assert.deepEqual(chartPoint(frame,130,100),{x:1000,z:2000});
  assert.deepEqual(chartPoint(frame,150,60),{x:2000,z:0});
  assert.deepEqual(screenPoint(frame,{x:2000,z:0}),[150,60]);
  for(const [x,y] of [[0,0],[260,200],[17.5,183.25],[-40,512]]){
    const [u,v]=screenPoint(frame,chartPoint(frame,x,y));
    near(u,x);near(v,y);
  }
  const zoomed={...frame,m:.32,ox:137.8,oy:102.4};
  const p={x:1234.5,z:1987.25},[u,v]=screenPoint(zoomed,p),q=chartPoint(zoomed,u,v);
  near(q.x,p.x);near(q.z,p.z);
});
test('a marker from own ship passes through the picked point',()=>{
  const markers={};
  setMarkers(markers,'EBL1',null,from(1000,-1000),own,frame);
  setMarkers(markers,'VRM2',null,from(-3000,4000),own,frame);
  assert.deepEqual(Object.keys(markers),['EBL1','VRM2']);
  assert.equal(markers.EBL1.origin,null);
  near(markers.EBL1.bearing,45);near(markers.VRM2.range,5000);
});
test('a new marker on top of its origin falls back to the heading and a fifth of the chart height',()=>{
  // 150 m is three pixels at this scale, 250 m is five.
  const close=aimMarker(own,from(150,0),own,frame);
  near(close.bearing,200);near(close.range,2000);
  const clear=aimMarker(own,from(250,0),own,frame);
  near(clear.bearing,90);near(clear.range,250);
  near(aimMarker(own,own,{...own,heading:-10*RAD},{...frame,h:85,m:.005}).bearing,350);
  near(aimMarker(own,own,own,{...frame,h:85,m:.005}).range,3400);
  // So does a free origin picked on own ship, which it would first pass through.
  const markers={},origin=from(100,-100);
  setMarkers(markers,'VRM/EBL1',origin,own,own,frame);
  near(markers.EBL1.bearing,200);near(markers.VRM1.range,2000);
});
test('a free marker follows the pointer in to its origin, where the range is zero and the bearing holds',()=>{
  const markers={},origin=from(2000,1000);
  setMarkers(markers,'VRM/EBL2',origin,own,own,frame);
  setMarkers(markers,'EBL1',null,from(0,-900),own,frame);
  const fixed=structuredClone(markers.EBL1);
  trackMarkers(markers,'VRM/EBL2',from(0,-500,origin));
  near(markers.EBL2.bearing,0);near(markers.VRM2.range,500);
  // One pixel away is still a bearing and a range, not the fallback.
  trackMarkers(markers,'VRM/EBL2',from(50,0,origin));
  near(markers.EBL2.bearing,90);near(markers.VRM2.range,50);
  trackMarkers(markers,'VRM/EBL2',origin);
  near(markers.EBL2.bearing,90);
  assert.equal(markers.VRM2.range,0);
  assert.equal(markerRows(markers).at(-1).text,'VRM2 0 m ◇');
  assert.ok(markers.EBL2.origin===origin&&markers.VRM2.origin===origin);
  assert.deepEqual(markers.EBL1,fixed);
  trackMarkers(markers,'VRM2',from(-300,400,origin));
  near(markers.VRM2.range,500);near(markers.EBL2.bearing,90);
});
test('own-ship markers ride with the ship, a free origin stays on the chart',()=>{
  const markers={},origin=from(2000,1000);
  setMarkers(markers,'VRM/EBL1',null,from(3000,0),own,frame);
  setMarkers(markers,'VRM/EBL2',origin,from(-500,0,origin),own,frame);
  const before=structuredClone(markers);
  const moved={x:1500,z:1500,heading:0},later={...frame,x:moved.x,z:moved.z};
  const first=recorder(),second=recorder();
  drawMarkers(first.ctx,frame,markers,own);
  drawMarkers(second.ctx,later,markers,moved);
  assert.deepEqual(markers,before);
  assert.deepEqual(markers.EBL2.origin,{x:3000,z:3000});
  // The first set stays on the ship symbol with the same radius and bearing.
  for(const run of [first,second]){
    assert.deepEqual(run.all('arc')[0].slice(0,3),[130,100,60]);
    assert.deepEqual(run.all('moveTo')[0],[143,100]);
  }
  // The second set is fixed to the ground: the ship went 500 m east and
  // 500 m north, so its origin slid 10 px left and 10 px down.
  assert.deepEqual(first.all('arc')[1].slice(0,3),[170,120,10]);
  assert.deepEqual(second.all('arc')[1].slice(0,3),[160,130,10]);
  assert.deepEqual(first.all('moveTo')[1],[170,120]);
  assert.deepEqual(second.all('moveTo')[1],[160,130]);
});
test('a VRM is a circle of range × scale about its origin, an EBL a line along its bearing to beyond the chart edge',()=>{
  const markers={},{ctx,all}=recorder();
  setMarkers(markers,'VRM1',null,from(0,-3000),own,frame);
  setMarkers(markers,'EBL1',null,from(1000,-1000),own,frame);
  setMarkers(markers,'EBL2',from(2000,1000),from(1000,1000),own,frame);
  drawMarkers(ctx,frame,markers,own);
  assert.deepEqual(all('arc'),[[130,100,60,0,Math.PI*2]]);
  // Own-ship lines start clear of the ship symbol, free ones on their origin.
  const [[ax,ay],[bx,by]]=all('moveTo'),[[cx,cy],[dx,dy]]=all('lineTo');
  near(Math.hypot(ax-130,ay-100),13);
  near(Math.atan2(cx-ax,ay-cy)/RAD,45);
  assert.ok(cy<0&&cx>130&&cx<260);
  assert.deepEqual([bx,by],[170,120]);
  near(dy,120);assert.ok(dx<0);
  // Each set has its own colour and dash, over a dark halo. The free origin
  // then gets its diamond in the ink of its set.
  const dashes=all('setLineDash').map(([d])=>d.join());
  assert.deepEqual(dashes,['7,4','7,4','7,3,2,3','']);
  const inks=all('strokeStyle').map(([c])=>c);
  assert.deepEqual(inks,['#031e36','#ff9be0','#031e36','#ff9be0','#031e36','#aab4ff','#aab4ff']);
  assert.deepEqual(all('lineWidth').map(([v])=>v),[3.4,1.5,3.4,1.5,3.4,1.5,1.5]);
});
test('the full chart draws about its centre, in the inks of its palette, with heavier strokes',()=>{
  const ship={x:6000,z:-2000,heading:0},markers={},{ctx,all}=recorder();
  // Own ship is 1 km east and 1 km south of the chart centre: 50 px each way.
  assert.deepEqual(screenPoint(chart,ship),[650,450]);
  assert.deepEqual(chartPoint(chart,650,450),{x:6000,z:-2000});
  setMarkers(markers,'VRM/EBL1',null,{x:6000,z:-4000},ship,chart);
  setMarkers(markers,'VRM/EBL2',{x:3000,z:-3000},{x:4000,z:-3000},ship,chart);
  drawMarkers(ctx,chart,markers,ship);
  // North from own ship, clear of its larger symbol, and a 2 km ring around it.
  assert.deepEqual(all('moveTo')[0],[650,432]);
  near(all('lineTo')[0][0],650);assert.ok(all('lineTo')[0][1]<0);
  assert.deepEqual(all('arc')[0].slice(0,3),[650,450,100]);
  // East from a fixed origin 2 km west of the centre, with its 1 km ring and a larger diamond.
  assert.deepEqual(all('moveTo')[1],[500,400]);
  assert.deepEqual(all('arc')[1].slice(0,3),[500,400,50]);
  assert.deepEqual(all('moveTo')[2],[500,394]);
  assert.deepEqual(all('strokeStyle').map(([c])=>c).slice(0,4),['#ffffffec',plotInks.day[0],'#ffffffec',plotInks.day[0]]);
  assert.ok(all('strokeStyle').some(([c])=>c===plotInks.day[1]));
  assert.deepEqual(all('fillStyle').map(([c])=>c),['#ffffffec','#ffffffec']);
  assert.deepEqual(all('lineWidth').map(([v])=>v).slice(0,4),[4,2,4,2]);
  // Every palette and the small chart tell the two sets apart, by ink and by dash.
  assert.deepEqual(Object.keys(plotInks),['mini','day','dusk','night']);
  for(const pair of Object.values(plotInks))assert.ok(pair.length===2&&pair[0]!==pair[1]&&pair.every(c=>/^#[0-9a-f]{6}$/.test(c)));
  assert.notDeepEqual(plotDashes[0],plotDashes[1]);
});
test('a ring is stroked only where some of it can be on the chart, its origin is marked wherever that is on the chart',()=>{
  // Rings stroked, then diamonds drawn.
  const drawn=(origin,range)=>{
    const {ctx,all}=recorder();
    drawMarkers(ctx,chart,{VRM1:{origin,bearing:0,range}},own);
    return [all('arc').length,all('moveTo').length];
  };
  const centre={x:5000,z:-3000},off={x:5000+20000,z:-3000};
  assert.deepEqual(drawn(centre,1000),[1,1]);
  // The corners are 721 px from the centre: a ring of 14.6 km passes outside them all.
  assert.deepEqual(drawn(centre,14000),[1,1]);
  assert.deepEqual(drawn(centre,14700),[0,1]);
  // An origin 400 px beyond the right edge: 7 km falls short of the chart, 9 km crosses it.
  assert.deepEqual(drawn(off,7000),[0,0]);
  assert.deepEqual(drawn(off,9000),[1,0]);
  assert.deepEqual(drawn(off,50000),[0,0]);
  // A diamond left alone still has the ink and the width of its set.
  const {ctx,all}=recorder();
  drawMarkers(ctx,chart,{VRM2:{origin:centre,bearing:0,range:14700}},own);
  assert.deepEqual([all('strokeStyle'),all('lineWidth'),all('fillStyle')],[[[plotInks.day[1]]],[[2]],[['#ffffffec']]]);
  assert.deepEqual(all('moveTo'),[[600,394]]);
});
test('a line that misses the chart, or an empty plot, draws nothing',()=>{
  const markers={},away=from(20000,0),{ctx,calls,all}=recorder();
  drawMarkers(ctx,frame,markers,own);
  assert.equal(calls.length,0);
  setMarkers(markers,'EBL1',away,from(1000,0,away),own,frame);
  drawMarkers(ctx,frame,markers,own);
  assert.equal(all('moveTo').length,0);
  // It is still in the readout.
  assert.deepEqual(markerRows(markers).map(r=>r.text),['EBL1 090.0°T ◇']);
  // Pointing back at the chart, only the part on it is stroked.
  setMarkers(markers,'EBL1',away,own,own,frame);
  const back=recorder();
  drawMarkers(back.ctx,frame,markers,own);
  const [[x]]=back.all('moveTo'),[[u]]=back.all('lineTo');
  near(x,269);near(u,-9);
});
test('the combined row sets and clears both markers of its number',()=>{
  const markers={},origin=from(-800,600);
  assert.deepEqual(Object.keys(plotRows),['EBL1','EBL2','VRM1','VRM2','VRM/EBL1','VRM/EBL2']);
  setMarkers(markers,'VRM/EBL2',origin,own,own,frame);
  assert.deepEqual(Object.keys(markers),['EBL2','VRM2']);
  near(markers.EBL2.bearing,bearingTo(origin,own));near(markers.VRM2.range,1000);
  assert.ok(markers.EBL2.origin===origin&&markers.VRM2.origin===origin);
  setMarkers(markers,'EBL1',null,from(0,-900),own,frame);
  assert.ok(hasMarkers(markers,'VRM/EBL2')&&hasMarkers(markers,'VRM2')&&hasMarkers(markers,'EBL1'));
  assert.ok(hasMarkers(markers,'VRM/EBL1')&&!hasMarkers(markers,'VRM1'));
  clearMarkers(markers,'VRM2');
  assert.ok(hasMarkers(markers,'VRM/EBL2')&&!hasMarkers(markers,'VRM2'));
  clearMarkers(markers,'VRM/EBL2');
  assert.deepEqual(Object.keys(markers),['EBL1']);
  setMarkers(markers,'VRM/EBL2',null,from(500,500),own,frame);
  clearMarkers(markers);
  assert.deepEqual(markers,{});
  assert.equal(hasMarkers(markers),false);
});
test('readout rows follow the distance unit and flag a free origin',()=>{
  const unit=distancePreference(),markers={},origin=from(4000,0),large={...frame,m:.2};
  try{
    setMarkers(markers,'VRM/EBL2',origin,from(-100,0,origin),own,large);
    setMarkers(markers,'VRM/EBL1',null,from(1636.96,-1636.96),own,large);
    const texts=()=>markerRows(markers).map(r=>r.text);
    setDistancePreference('nm');
    assert.deepEqual(texts(),['EBL1 045.0°T','VRM1 1.25 NM','EBL2 270.0°T ◇','VRM2 100 m ◇']);
    setDistancePreference('yd');
    assert.deepEqual(texts(),['EBL1 045.0°T','VRM1 2,532 yd','EBL2 270.0°T ◇','VRM2 109 yd ◇']);
    setDistancePreference('m');
    assert.deepEqual(texts(),['EBL1 045.0°T','VRM1 2,315 m','EBL2 270.0°T ◇','VRM2 100 m ◇']);
    clearMarkers(markers,'EBL1');
    assert.deepEqual(markerRows(markers).map(r=>r.name),['VRM1','EBL2','VRM2']);
  }finally{setDistancePreference(unit);}
});
test('another route starts with a clean plot, the same route keeps its markers',()=>{
  const markers={};
  let route=routeMarkers(markers,undefined,'cargo');
  setMarkers(markers,'VRM/EBL1',null,from(700,-200),own,frame);
  route=routeMarkers(markers,route,'cargo');
  assert.equal(route,'cargo');
  assert.deepEqual(Object.keys(markers),['EBL1','VRM1']);
  route=routeMarkers(markers,route,'kanmon');
  assert.equal(route,'kanmon');
  assert.deepEqual(markers,{});
});
