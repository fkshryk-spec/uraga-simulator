import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sizedPlot } from '../src/harbor-plots.js';

const parcel = {
  row: [12,100,-300,-80,-36,80,-36,80,36,-80,36],
  area:2880,height:12,seed:.5,base:2
};

test('Quay hall retains its original centre, long axis and ground datum', () => {
  const h=sizedPlot(parcel);
  assert.deepEqual([h.x,h.z,h.base,h.name],[100,-300,2,'WarehouseGable']);
  assert.ok(h.width<=80&&h.depth<=36&&h.width>79&&h.depth>35);
  assert.ok(Math.abs(Math.sin(h.angle))<1e-9);
  const rotated=sizedPlot({...parcel,row:[12,100,-300,-36,-80,36,-80,36,80,-36,80]});
  assert.ok(Math.abs(Math.cos(rotated.angle))<1e-9);
  assert.deepEqual([rotated.width,rotated.depth],[h.width,h.depth]);
});

test('Irregular, narrow and degenerate plots keep the original mesh', () => {
  assert.equal(sizedPlot({...parcel,area:1440,row:[12,0,0,-80,-36,80,-36,80,36]}),null);
  assert.equal(sizedPlot({...parcel,area:800,row:[12,0,0,-80,-10,80,-10,80,10,-80,10]}),null);
  assert.equal(sizedPlot({...parcel,area:0,row:[12,0,0,2,2,2,2,2,2]}),null);
});

test('Small offices are not classified as halls after terrain elevation', () => {
  const h=sizedPlot({...parcel,row:[16,0,0,-50,-20,50,-20,50,20,-50,20],area:1000,height:18.9});
  assert.equal(h.name,'PortOffice');
  assert.equal(sizedPlot({...parcel,height:20.9,row:[18,...parcel.row.slice(1)]}).name,'WarehouseGable');
});
