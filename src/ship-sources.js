import archive from '../data/ship-sources.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};

export const sourceLedger = archive;
export function modelFigures(id, en=false){
  const s=ships[id];
  if(!s)return '';
  const parts=[(en?'Model':'演習設定')+'  '+s.length+' × '+s.beam+' m'];
  if(s.coastal499)parts.push(s.gt+' GT'+(s.teu?' · '+s.teu+' TEU':''));
  if(id==='izu118')parts.push(s.gt+' GT',en?'Capacity · 38 containers':'コンテナ積載38個');
  if(id==='ferry73'||id==='cargoFerry121')parts.push(s.gt+' GT',en?s.passengerCapacity+' passengers':'旅客定員'+s.passengerCapacity+'名');
  if(s.draft)parts.push((en?'Draft ':'喫水 ')+s.draft+' m');
  if(id==='cape290')parts.push(s.holdCount+(en?' holds':'船倉')+' · '+s.deadweightTons.toLocaleString('en-US')+' DWT');
  if(id==='bunker95'||id==='roro'||id==='cable')parts.push(s.gt.toLocaleString('en-US')+' GT');
  if(id==='pctc')parts.push(s.gt.toLocaleString('en-US')+' GT',s.ceu.toLocaleString('en-US')+' CEU');
  if(id==='container400')parts.push(s.gt.toLocaleString('en-US')+' GT',s.deadweightTons.toLocaleString('en-US')+' DWT',s.capacityTEU.toLocaleString('en-US')+' TEU');
  parts.push((en?'Cap ':'上限 ')+s.maxKnots+' kt');
  if(id==='lng')parts.push((en?'Moss tanks × ':'モス型球形タンク × ')+s.tankCount+' · '+s.cargoCapacityM3.toLocaleString('en-US')+' m³');
  return parts.join('　·　');
}

// The vessel lookup in the credits never changes the active ship or route.
export function showVesselSources(root, spec, en){
  const lang=en?1:0;
  const node=(parent,tag,text)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    parent.append(el);
    return el;
  };
  root.replaceChildren();
  const heading=node(root,'label',en?'Vessel specifications and sources':'船舶の諸元と出典');
  heading.htmlFor='sourceVessel';
  node(heading,'small',(en?'Compiled ':'記録日 ')+archive.recorded);
  node(root,'p',archive.notice[lang]);
  const lengths=node(root,'a',en?'Overall lengths and estimates':'全長表示と推定の範囲');
  lengths.href='./ship-lengths.html';lengths.target='_blank';lengths.rel='noopener noreferrer';
  const select=node(root,'select');
  select.id='sourceVessel';
  for(const [id,item] of Object.entries(archive.vessels)){
    const period=(ships[id]?.carrierPeriod||ships[id]?.periodExtra);
    select.add(new Option(item.name[lang]+(period?' · '+period:''),id));
    if(ships[id] && (ships[id]===spec || (period?id===spec?.appearance:ships[id].name===spec?.name)))select.value=id;
  }
  const body=node(root,'div');
  body.setAttribute('aria-live','polite');
  function draw(){
    body.replaceChildren();
    const id=select.value,item=archive.vessels[id];
    // A source summary already reports the display length, which can differ
    // from the rounded length of the simulation model.
    const figs=item.refs.some(r=>r.url)&&modelFigures(id,en);
    if(figs)node(body,'strong',figs);
    node(body,'p',item.note[lang]);
    const list=node(body,'ul');
    for(const ref of item.refs){
      const li=node(list,'li');
      if(!ref.url){
        node(li,'strong',ref.title[lang]);
        node(li,'span',ref.scope[lang]);
        continue;
      }
      const a=node(li,'a',ref.title[lang]);
      a.href=ref.url;
      a.target='_blank';
      a.rel='noopener noreferrer';
      node(li,'span',ref.scope[lang]);
    }
  }
  select.onchange=draw;
  draw();
}
