// Local metres on the transom. Letter size, pitch and height above water are
// visual estimates from stern photographs, not measurements or a decal scaled
// with length overall. Rake is aft displacement per metre of vertical rise.
const layouts={
  escort133:{count:3,size:.485,pitch:.965,y:3.78,z0:66.375,rake:0,colour:0xa7b1b7,draw:paint133},
  escort248:{count:3,size:.55,pitch:1.05,y:9.12,z0:122.4,rake:0,colour:0xa8b2b8,draw:paint248},
  escort161:{count:4,size:.65,pitch:1.42,y:3.53,z0:78.2,rake:2.3/5.8,colour:0x9ba6ad,draw:paint161},
  escort:{count:4,size:.65,pitch:1.28,y:3.39,z0:72.7,rake:2.8/5.58,colour:0xa3aeb4}
};

export function sternLayout(kind,name){
  const spec=layouts[kind];
  if(!spec||(!spec.draw&&!name))return null;
  const {count,pitch,y,z0,rake}=spec;
  const width=count*pitch;
  return {...spec,width,height:width/4,z:z0+y*rake+.032,angle:Math.atan(rake)};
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

function paint133(stroke){
  stroke(0,[[.46,.02],[.35,.41,.31,.68],[.26,.99,.62,.93],[1.03,.87,.78,.51]]);
  stroke(0,[[.13,.19],[.31,.28,.66,.24]]);
  stroke(0,[[.11,.48],[.31,.6,.6,.54]]);
  stroke(1,[[.35,.04],[.27,.52,.05,.91]]);
  stroke(1,[[.03,.36],[.37,.28,.48,.31],[.64,.35,.52,.77],[.47,.97,.27,.84]]);
  stroke(1,[[.67,.27],[.86,.43,.91,.66]]);
  stroke(1,[[.68,.074],[.79,.21]]);
  stroke(1,[[.82,.013],[.935,.156]]);
  stroke(2,[[.13,.14],[.51,.11],[.31,.77,.185,.79],[.055,.817,.06,.649],
    [.082,.47,.29,.465],[.675,.435,.969,.705]]);
  stroke(2,[[.78,.29],[.791,.789,.51,.947]]);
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
