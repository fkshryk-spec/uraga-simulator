import {portRound} from './pier-parts.js';
import * as T from 'three';
import {inBisanArea,bisanOverlays} from './bisan-rules.js';

// Diagrammatic exercise towers only. Their positions are sourced, their
// dimensions, display scale, orientation and light cadence are illustrative.
export function addBisanSignals(fixed,guidance,line){
  const {stations,inner,lines,axes}=bisanOverlays(null);
  if(!inner)return ()=>{};
  guidance.add(line(inner,0xff6c5b,false,true));
  for(const axis of axes)guidance.add(line(axis,0x6de5fc,true));
  for(const l of lines){
    const guide=line(l.points,({limit:0xffd46f,cross:0xf86da7,report:0xb3b0ff})[l.kind],true);
    guide.material.transparent=true;guide.material.opacity=.66;
    guidance.add(guide);
  }
  const group=new T.Group();
  group.visible=false;
  fixed.add(group);
  const pole=portRound(T,'Post',.8,1.7,30);
  const steel=new T.MeshLambertMaterial({color:0xd3dadd});
  const glyphs=new Map();
  function glyph(letter){
    if(glyphs.has(letter))return glyphs.get(letter);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#08131c';ctx.fillRect(0,0,128,128);
    ctx.strokeStyle='#adb8b7';ctx.lineWidth=5;ctx.strokeRect(2,2,124,124);
    ctx.fillStyle='#fff78d';ctx.textAlign='center';ctx.font='bold 111px sans-serif';
    ctx.fillText(letter,64,104);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const material=new T.SpriteMaterial({map,toneMapped:false,fog:true});
    glyphs.set(letter,material);return material;
  }
  const towers=stations.map(({x,z})=>{
    const mast=new T.Mesh(pole,steel),face=new T.Sprite(glyph(''));
    mast.position.set(x,15,z);face.position.set(x,31,z);
    group.add(mast,face);
    return {mast,face};
  });
  return (sim,camera,ground)=>{
    group.visible=inBisanArea(sim.own);
    if(!group.visible)return;
    const displays=bisanOverlays(sim).stations;
    towers.forEach(({mast,face},i)=>{
      const {x,z,display}=displays[i];
      const distance=Math.hypot(x-camera.position.x,z-camera.position.z);
      face.visible=mast.visible=distance<8500;
      if(!face.visible)return;
      const y=Math.max(0,ground(x,z));
      mast.position.y=y+15;
      const size=Math.max(10,Math.min(54,distance*.014));
      face.scale.set(size,size,1);
      face.position.y=y+28+.5*size;
      face.material=glyph(display);
    });
  };
}
