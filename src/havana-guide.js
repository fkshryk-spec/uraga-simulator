// The last four legs are the local harbour approach (the same legs as
// departure 24). Reuse the ship's current route, including after a resume.
const scenes=[
  [['フロリダ海峡から湾口へ','西の海沿いにマレコン海岸通りが続きます。'],
   ['From the Straits of Florida','The Malecón follows the coast west of the harbour entrance.']],
  [['湾口の二つの要塞','左舷にモロ要塞と灯台、右舷にプンタ要塞が見えます。'],
   ['The two forts','Morro Castle and its lighthouse lie to port, La Punta to starboard.']],
  [['ハバナ湾','二つの要塞の間を抜けると、狭い水路の先に湾が開けます。'],
   ['Havana Bay','Beyond the two forts, the narrow channel opens into the bay.']],
  [['旧市街と対岸の街並み','右舷に旧市街と客船ターミナル、左舷にレグラ区のカサブランカ地区。'],
   ['Across the harbour','Old Havana and the cruise terminal lie to starboard, Casablanca in Regla to port.']],
  [['東岸の港町','湾の東岸には、倉庫が4棟並ぶ一画があります。'],
   ['The eastern waterfront','A row of four warehouses lines part of the eastern shore.']]
];

export function havanaScene(sim){
  const v=sim.west;
  if(sim.mode!=='havana'||!v||v.fromCuba||sim.ended||sim.atPark)return null;
  const {path,nav}=v,first=path.length-5;
  if(!nav||nav.i<=first||nav.off>320)return null;
  // Project onto the active leg rather than using elapsed time or camera
  // coordinates. The route advances slightly before reaching each turn.
  let along=0;
  for(let i=first+1;i<=nav.i;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    if(i<nav.i)along+=len;
    else{
      const {x,z,heading}=sim.own;
      if(!len||Math.sin(heading)*dx-Math.cos(heading)*dz<len*.55)return null;
      const delta=((x-a.x)*dx+(z-a.z)*dz)/len;
      if((i===first+1&&delta<0)||(i===path.length-1&&delta>len))return null;
      along+=delta;
    }
  }
  return scenes[along<900?0:along<2050?1:along<2980?2:along<3650?3:4];
}

// Scoped to the lazy Havana scene. Keep the centre clear for alerts and
// the existing pilot, and let the display toggle hide this text as well.
const layout=`
#havanaGuide{position:fixed;z-index:2;top:clamp(88px,10.8vh,125px);left:50%;transform:translateX(-50%);
  max-width:min(39vw,545px);width:max-content;padding:6px 14px 8px;pointer-events:none;
  text-align:center;background:#062235e6;color:#fff;border:1px solid #9ddbd451;border-radius:9px;
  box-shadow:0 3px 12px #041c2f1f;font:600 clamp(13px,.92vw,16px)/1.45 var(--type);text-wrap:balance}
#havanaGuide b{color:#91f1dd;font-size:.95em}
#havanaGuide small{color:#c5dae1;font-size:.79em;margin-left:1em;white-space:nowrap}
#havanaGuide p{margin:2px 0 0}
body:is(.clean,.watching,.launching,.parked,.navChartOpen,.chartOnly) #havanaGuide,
body:has(:is(#notice,#edgeWarning,.pilotCaption,#airPick,#radioSubtitle,#ambiencePanel):not([hidden])) #havanaGuide{display:none}
body:has(.bridgeSight:not([hidden])) #havanaGuide{top:max(117px,11vh)}
@media(max-width:1120px){#havanaGuide{max-width:32vw;font-size:12px;padding:5px 8px}}
@media(max-width:850px){#havanaGuide{max-width:30vw;font-size:11px}}
@media(max-width:680px),(max-height:530px){
  #havanaGuide{top:calc(var(--panel-y,48px) + 33px);max-width:min(95vw,475px);font-size:11px;padding:3px 8px}
  body:has(.bridgeSight:not([hidden])) #havanaGuide{top:calc(var(--panel-y,48px) + 33px)}
  body:has(#training:not(.folded),#oceanData:not(.folded),#chart:not(.folded)) #havanaGuide{display:none}
}`;

export function havanaGuide({sim},document=globalThis.document){
  if(!sim?.west||sim.west.fromCuba||!document)return {update(){},dispose(){}};
  const box=document.createElement('div'),style=document.createElement('style');
  const title=document.createElement('b'),note=document.createElement('small'),text=document.createElement('p');
  box.id='havanaGuide';box.hidden=true;
  style.textContent=layout;
  box.append(style,title,note,text);
  document.body.append(box);
  let previous;
  return {
    update(pos,low,plan){
      const en=document.documentElement.lang==='en';
      const scene=plan?null:havanaScene(sim)?.[en?1:0];
      if(previous===scene)return;
      previous=scene;
      box.hidden=!scene;
      if(!scene)return;
      title.textContent=scene[0];
      note.textContent=en?'Scenery estimated':'景観は推定';
      text.textContent=scene[1];
    },
    dispose(){box.remove();}
  };
}
