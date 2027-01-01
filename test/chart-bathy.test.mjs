import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {depthAt,gridDepth} from '../src/depth.js';
import {chartDepthAt,drawChartBathymetry} from '../src/chart-bathy.js';

const colors={deep:'deep',medium:'medium',shallow:'shallow',shoal:'shoal',
  ink:'ink',muted:'muted',contour:'normal',safety:'safety'};
const pos=project(-82.35,23.15);
const tile={lon0:-82.36,lat0:23.14,dlon:.01,dlat:.01,width:3,height:3,
  values:[2,18,35,2,18,35,2,18,35]};
const havana={west:{route:{chart:{key:'cuba'}}}};
function frame({x:cx,z:cz}=pos,m=.1,extra=tile){
  const w=640,h=400;
  return {w,h,cx,cz,m,x:p=>(p.x-cx)*m+w/2,y:p=>(p.z-cz)*m+h/2,
    colors,contour:10,depths:true,numbers:true,occupied:[],extra};
}
function context(){
  return {fills:[],lines:[],texts:[],save(){},restore(){},closePath(){},setLineDash(){},
    beginPath(){this.path=[]},moveTo(x,y){this.path.push([x,y])},lineTo(x,y){this.path.push([x,y])},
    rect(...args){this.path.push(args)},
    fill(){if(this.path.length)this.fills.push(this.fillStyle)},
    stroke(){this.lines.push({color:this.strokeStyle,width:this.lineWidth,path:this.path})},
    fillText(label,x,y){this.texts.push({label,x,y})}};
}

test('Tokyo chart uses the unadjusted terrain grid and never the widened fairway or draft floor',()=>{
  for(const [lon,lat] of [[139.77,35.22],[139.65,35.40]]){
    const d=chartDepthAt({draft:25},project(lon,lat));
    assert.ok(d>0);
    assert.ok(Math.abs(gridDepth({lon,lat})-d)<1e-7);
  }
  const p={lon:139.816,lat:35.17};
  assert.ok(depthAt(p)>0);
  assert.equal(chartDepthAt({},project(p.lon,p.lat)),null);
  assert.equal(chartDepthAt({coast:{inland:()=>true}},project(139.77,35.22)),null);
});

test('regional grid supports both latitude orders and rejects missing or mixed coastal cells',()=>{
  const p=project(-82.355,23.145),q={...tile,values:[2,18,35,2,38,35,2,18,35]};
  const reverse={...q,lat0:23.16,dlat:-.01};
  for(const g of [q,reverse])assert.ok(Math.abs(chartDepthAt(havana,p,{grids:[g]})-15)<1e-7);
  assert.equal(chartDepthAt(havana,p,{...q,mixed:[0]}),null);
  assert.equal(chartDepthAt(havana,p,{...q,values:[null,...q.values.slice(1)]}),null);
  assert.equal(chartDepthAt(havana,p,null),null);
  assert.equal(chartDepthAt(havana,project(-82.37,23.15),tile),null);
  const ctx=context();
  drawChartBathymetry(ctx,havana,frame(pos,.1,{...q,mixed:[0,1,3,4]}));
  assert.deepEqual([ctx.fills,ctx.lines,ctx.texts],[[],[],[]]);
});

test('multiple depth bands share the correct, always visible, heavy safety contour',()=>{
  const f=frame(),ctx=context();
  drawChartBathymetry(ctx,havana,f);
  assert.deepEqual(ctx.fills,['deep','medium','shallow','shoal']);
  const [regular,heavy]=ctx.lines;
  assert.equal(heavy.color,'safety');
  assert.ok(regular.width<heavy.width);
  for(const [x] of heavy.path)assert.ok(Math.abs(x-f.x(project(-82.355,23.15)))<1e-6);
  const reduced=context();
  drawChartBathymetry(reduced,havana,{...f,depths:false,numbers:false,contour:5});
  assert.deepEqual([reduced.texts,reduced.fills],[[],[]]);
  assert.deepEqual(reduced.lines.map(l=>l.color),['safety']);
  assert.ok(reduced.lines[0].path[0][0]<heavy.path[0][0]);
});

test('sounding labels use original cell centres, thin at smaller scales and reserve space',()=>{
  const f=frame(),ctx=context(),small=context();
  f.occupied.push({x:f.w/2,y:f.h/2,r:16});
  drawChartBathymetry(ctx,havana,f);
  assert.ok(ctx.texts.length>0);
  for(const {label,x,y} of ctx.texts){
    assert.ok(tile.values.includes(Number(label)));
    assert.ok(Math.hypot(x-f.w/2,y-f.h/2)>16);
  }
  assert.equal(f.occupied.length,ctx.texts.length+1);
  drawChartBathymetry(small,havana,frame(pos,.01));
  assert.ok(small.texts.length<ctx.texts.length);
});

test('a moving chart reuses its shaded layer and redraws it for changed settings',()=>{
  const ctx=context(),buffer=context(),f=frame();
  let renders=0;
  buffer.scale=()=>renders++;
  ctx.getTransform=()=>({a:1});
  ctx.drawImage=()=>{};
  ctx.canvas={ownerDocument:{createElement:()=>({getContext:()=>buffer})}};
  drawChartBathymetry(ctx,havana,f);
  drawChartBathymetry(ctx,havana,frame({...pos,x:pos.x+20}));
  assert.equal(renders,1);
  drawChartBathymetry(ctx,havana,{...f,contour:20});
  assert.equal(renders,2);
});
