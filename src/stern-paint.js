import {matteEnamel} from './paint.js';

// Local metres on the transom. Letter size, pitch and height above water are
// visual estimates from stern photographs, not measurements or a decal scaled
// with length overall. Rake is aft displacement per metre of vertical rise.
const layouts={
  escort133:{count:3,size:.485,pitch:.965,y:3.78,z0:66.375,rake:0,colour:0xa7b1b7,draw:paint133},
  escort197:{count:4,size:.51,pitch:.92,y:9.12,z0:122.4*197/248,rake:0,colour:0xa8b2b8,draw:paint197},
  escort248:{count:3,size:.55,pitch:1.05,y:9.12,z0:122.4,rake:0,colour:0xa8b2b8,draw:paint248},
  escort161:{count:4,size:.65,pitch:1.42,y:3.53,z0:78.2,rake:2.3/5.8,colour:0x9ba6ad,draw:paint161},
  escort:{count:4,size:.65,pitch:1.28,y:3.39,z0:72.7,rake:2.8/5.58,colour:0xa3aeb4}
};

export function sternLayout(kind,name){
  const spec=layouts[kind];
  if(!spec||(!spec.draw&&!name))return null;
  const {count,pitch,y,z0,rake}=spec;
  const width=count*pitch;
  const draw=spec.draw??(typeof name==='function'?name:undefined);
  return {...spec,draw,width,height:width/4,z:z0+y*rake+.032,angle:Math.atan(rake)};
}

// Keep pigment separate from coverage so mipmaps cannot darken the edges.
// All three renderers use the green channel as a linear opacity mask.
export function paintStern(ctx,{width,height,size,pitch,count,draw},name){
  const {width:w,height:h}=ctx.canvas;
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  ctx.setTransform(w/width,0,0,h/height,w/2,h/2);
  ctx.fillStyle=ctx.strokeStyle='#fff';
  ctx.lineCap=ctx.lineJoin='round';
  const centre=i=>(i-(count-1)/2)*pitch;
  if(!draw){
    ctx.font='bold 144px "Yu Gothic", "Meiryo", sans-serif';
    ctx.textBaseline='middle';ctx.textAlign='center';
    const scale=size/144;
    ctx.scale(scale,scale);
    [...name].forEach((letter,i)=>ctx.fillText(letter,centre(i)/scale,5));
    return;
  }
  draw((i,points)=>{
    ctx.save();
    ctx.translate(centre(i),0);ctx.scale(size,size);ctx.translate(-.5,-.5);
    ctx.lineWidth=.143;
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const p of points.slice(1)){
      if(p.length===2)ctx.lineTo(...p);
      else ctx.quadraticCurveTo(...p);
    }
    ctx.stroke();ctx.restore();
  });
}

function paint197(stroke){
  stroke(0,[[.08,.25],[.23,.24,.39,.15],[.06,.65,.32,.85],[.83,1.23,.74,.14],[.8,.36,.98,.5]]);
  stroke(1,[[.21,.4],[.16,.61,.23,.71],[.36,.31,.67,.42],[1.03,.52,.76,.75],[.53,.93,.37,.59]]);
  stroke(1,[[.53,.24],[.68,.82,.42,.96]]);
  stroke(2,[[.31,.09],[.49,.16,.7,.17]]);
  stroke(2,[[.16,.44],[.38,.34,.57,.34],[.85,.37,.72,.68],[.65,.83,.34,.95]]);
  stroke(3,[[.36,.12],[.32,.51,.09,.87]]);
  stroke(3,[[.06,.4],[.59,.21,.55,.49],[.53,1.07,.29,.87]]);
  stroke(3,[[.7,.35],[.82,.45,.9,.72]]);
  stroke(3,[[.68,.09],[.75,.21]]);
  stroke(3,[[.82,.04],[.9,.16]]);
}

function paint133(stroke){
  stroke(0,[[.46,.02],[.35,.41,.31,.68],[.26,.99,.62,.93],[1.03,.87,.78,.51]]);
  stroke(0,[[.13,.19],[.31,.28,.66,.24]]);
  stroke(0,[[.11,.48],[.31,.6,.6,.54]]);
  second(stroke);
  stroke(1,[[.68,.074],[.79,.21]]);
  stroke(1,[[.82,.013],[.935,.156]]);
  last(stroke,2);
}
function second(stroke){
  stroke(1,[[.35,.04],[.27,.52,.05,.91]]);
  stroke(1,[[.03,.36],[.37,.28,.48,.31],[.64,.35,.52,.77],[.47,.97,.27,.84]]);
  stroke(1,[[.67,.27],[.86,.43,.91,.66]]);
}
function last(stroke,i){
  stroke(i,[[.13,.14],[.51,.11],[.31,.77,.185,.79],[.055,.817,.06,.649],
    [.082,.47,.29,.465],[.675,.435,.969,.705]]);
  stroke(i,[[.78,.29],[.791,.789,.51,.947]]);
}
// Restore the former four glyphs as strokes, without a name in the
// vessel registry, object identifiers, accessibility labels or UI.
function paint151(stroke){
  stroke(0,[[.05,.25],[.27,.28,.56,.17]]);
  stroke(0,[[.35,.04],[.29,.53,.09,.93]]);
  stroke(0,[[.49,.406],[.68,.36,.91,.39]]);
  stroke(0,[[.47,.674],[.31,.966,.93,.87]]);
  second(stroke);
  stroke(2,[[.065,.242],[.233,.289,.53,.19]]);
  stroke(2,[[.336,.057],[.28,.355,.08,.597]]);
  stroke(2,[[.675,.18],[.81,.205,.937,.329]]);
  stroke(2,[[.62,.4],[.632,.512,.661,.73],[.723,.967,.436,.919],
    [.195,.866,.348,.728],[.537,.584,.932,.889]]);
  last(stroke,3);
}

function paint248(stroke){
  stroke(0,[[.088,.16],[.066,.75,.29,.858],[.34,.9,.436,.645]]);
  stroke(0,[[.651,.208],[.87,.38,.921,.746]]);
  stroke(1,[[.023,.287],[.39,.214,.912,.225]]);
  stroke(1,[[.554,.03],[.58,.37,.552,.536],[.51,.701,.367,.62],[.233,.52,.363,.423],
    [.523,.334,.563,.54],[.625,.835,.308,.973]]);
  stroke(1,[[.742,.056],[.807,.16]]);
  stroke(1,[[.865,.014],[.937,.122]]);
  stroke(2,[[.478,.02],[.37,.41,.325,.677],[.28,.983,.634,.927],[1.03,.874,.787,.507]]);
  stroke(2,[[.14,.191],[.319,.279,.671,.242]]);
  stroke(2,[[.115,.481],[.31,.597,.611,.535]]);
}

function paint161(draw){
  const stroke=(index,...points)=>draw(index,points);
  function twoArcs(i){
    stroke(i,[.19,.23],[.47,.285,.76,.225],[.65,.28,.55,.36]);
    stroke(i,[.2,.59],[.075,.844,.46,.844],[.659,.86,.84,.804]);
  }
  twoArcs(0);
  stroke(1,[.485,.101],[.329,.41,.092,.861],[.411,.344,.464,.609],
    [.5,.721,.481,.766],[.528,.953,.744,.79],[.842,.7,.909,.555]);
  twoArcs(2);
  stroke(2,[.766,.074],[.81,.11,.844,.171]);
  stroke(2,[.887,.036],[.93,.078,.962,.123]);
  stroke(3,[.31,.094],[.478,.16,.682,.177]);
  stroke(3,[.164,.443],[.378,.337,.578,.34],[.851,.369,.723,.675],[.657,.829,.341,.954]);
}

const paintCache=new Map(),attached=new WeakSet();
// Only the selected vessel receives this layer. An unknown contact with
// the same outline is not evidence of ship identity.
export function fitSternPaint(T,body,spec){
  if(spec.model!=='escort'||attached.has(body)||typeof document==='undefined')return;
  const kind=spec.appearance??spec.model;
  if(!Object.hasOwn(layouts,kind)||!body.children[0])return;
  let layer=paintCache.get(kind);
  if(!layer){
    const layout=sternLayout(kind,paint151);
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=256;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    paintStern(ctx,layout);
    const map=new T.CanvasTexture(canvas);map.anisotropy=8;
    const material=matteEnamel(new T.MeshPhongMaterial({
      alphaMap:map,color:layout.colour,transparent:true,depthWrite:false
    }));
    layer={layout,material,geometry:new T.PlaneGeometry(layout.width,layout.height)};
    paintCache.set(kind,layer);
  }
  const {layout,geometry,material}=layer;
  const mark=new T.Mesh(geometry,material);
  mark.userData.lettering=true;
  mark.rotation.x=layout.angle;
  mark.position.set(0,layout.y,layout.z).multiply(body.children[0].scale);
  mark.scale.copy(body.children[0].scale);
  body.add(mark);
  attached.add(body);
}
