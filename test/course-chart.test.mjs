import test from 'node:test';
import assert from 'node:assert/strict';
import {centre,zone} from '../src/zones.js';
import {bayMarks} from '../src/bay-aids.js';
import {courseGuide,courseText} from '../src/passage.js';
import {courseLabels} from '../src/course-chart.js';

function draw(sim,options={}){
  const ink=[],ctx={
    save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},setLineDash(){},roundRect(){},fill(){},
    measureText(){return {width:36}},fillText(text,x,y){ink.push({text,x,y,color:this.fillStyle})}
  };
  courseLabels(ctx,sim,courseGuide(sim),{w:280,h:190,x:p=>p.x,y:p=>p.z,marks:[],occupied:[],...options});
  return ink;
}

test('Uraga chart follows the instrument leg both ways, keeping clear of ships and buoy symbols',()=>{
  for(const mode of ['north','south']){
    const path=mode==='north'?centre:centre.slice().reverse();
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,k=390/Math.hypot(dx,dz);
      const own={x:(a.x+b.x)/2-dz*k,z:(a.z+b.z)/2+dx*k};
      const x=p=>148+(p.x-own.x)*190/16100,y=p=>97+(p.z-own.z)*190/16100;
      const sim={mode,own,zone:zone(own),traffic:[]};
      const first=draw(sim,{x,y,marks:bayMarks})[0];
      assert.equal(first?.text,courseText(courseGuide(sim).current));
      assert.equal(first.color,'#8ff3e1');
      for(const p of [own,...bayMarks]){
        const r=p===own?14:5;
        assert.ok(Math.abs(x(p)-first.x)>=22+r||Math.abs(y(p)-first.y)>=9+r);
      }
    }
  }
});

test('clipped course labels move around traffic and omit free sailing and gaps in the route',()=>{
  const path=[{x:112,z:9000},{x:112,z:-9000}];
  const sim={own:{x:150,z:100},traffic:[],west:{path}};
  const [before]=draw(sim);
  assert.equal(before.text,'000.0°');
  sim.traffic.push({active:true,x:before.x,z:before.y});
  const [after]=draw(sim);
  assert.ok(Math.abs(before.x-after.x)>=29||Math.abs(before.y-after.y)>=16);
  assert.deepEqual(draw(sim,{sections:[]}),[]);
  assert.deepEqual(draw({...sim,freeSailing:true}),[]);
});
