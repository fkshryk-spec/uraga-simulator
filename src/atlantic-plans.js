// Local metres along the face, then inland from its seaward edge. These
// arrangements are illustrations, not surveys. See ATLANTIC-PORTS.md and
// GULF-BERTHS.md for the specific reference facility at each location.
export const layouts={
  houston:{width:276,depth:114,setback:21,turn:30,arm:-14,
    tanks:[[-75,81,21],[-22,81,21],[41,73,18],[90,72,18]],
    halls:[['PortAdmin',-105,39,30],['GulfShed',73,34,61]],lorries:[-122,-63,108]},
  freeport:{width:320.04,depth:140,setback:83,turn:-2,arm:6,
    tanks:[[-103,97,32],[-22,97,32],[67,97,32]],
    halls:[['GulfShed',-102,38,72],['PortAdmin',123,48,34]],lorries:[-123,82]},
  corpus:{anchor:[-97.19972,27.818445],width:304.8,depth:118,setback:45,turn:0,arm:21,
    tanks:[[-114,73,18],[-70,73,18],[-26,73,18],[35,83,20]],
    halls:[['PortAdmin',-67,33,36],['GulfShed',102,40,70]],lorries:[-115,-45,59]},
  sabine:{width:354,depth:149,setback:36,turn:8,arm:-23,
    tanks:[[-123,97,33],[-43,97,33],[42,97,33],[123,97,33]],
    halls:[['PortAdmin',-133,33,36],['GulfShed',95,38,88]],lorries:[-78,77,120]},
  golden:{width:342,depth:143,setback:88,turn:0,arm:11,
    tanks:[[-102,90,30],[-26,92,30],[54,97,30]],
    halls:[['GulfShed',-110,34,74],['PortAdmin',118,72,39],['GulfShed',92,35,64]],lorries:[-80,68]},
  cameron:{anchor:[-93.3359568,30.04],width:333,depth:151,setback:72,turn:4,arm:-8,
    tanks:[[-101,101,35],[-14,101,35],[87,90,35]],
    halls:[['PortAdmin',-91,41,44],['GulfShed',105,32,57]],lorries:[-123,-69,66,117]},
  calcasieu:{width:335,depth:110,setback:24,turn:0,arm:16,
    tanks:[[-120,72,22],[-61,72,22],[5,72,22],[104,74,24]],
    halls:[['GulfShed',-102,31,56],['PortAdmin',91,32,34]],lorries:[-146,41]},
  plaquemines:{anchor:[-89.8656404,29.613074],width:348,depth:155,setback:38,turn:0,arm:-11,
    tanks:[[-131,96,28],[-57,99,28],[38,80,28],[122,107,28]],
    halls:[['GulfShed',-116,40,78],['PortAdmin',63,32,36],['PortAdmin',124,43,30]],lorries:[-114,120]},
  loop:{buoy:true},
  'ハバナ':{width:172,depth:54,custom:true,halls:[['HabanaHall',-39,79,53],['HabanaHall',30,80,52]],walks:[-66,12,79]},
  'マリエル':{width:702,depth:94,cranes:[-244,-81,86,238],
    halls:[['PortAdmin',-300,62,39],['CubaShed',-104,60,100],['CubaShed',132,61,110]],lorries:[-177,4,280]},
  'マタンサス':{width:160,depth:92,shift:32,cranes:[-55,17],halls:[['CubaShed',-27,55,88],['GulfShed',49,54,46]],lorries:[61]},
  'ヌエビタス':{width:224,depth:85,shift:-40,setback:46,cranes:[-61,54],
    halls:[['CubaShed',-65,52,74],['CubaShed',6,51,54],['PortAdmin',76,46,35]],lorries:[-27,91]},
  'アンティージャ':{width:133,depth:66,setback:41,halls:[['CubaShed',-21,38,66],['PortAdmin',38,38,28]],lorries:[]},
  'シエンフエゴス':{width:181.6,depth:166,custom:true,halls:[]},
  'サンティアゴ・デ・クーバ':{width:232,depth:90,shift:-103,cranes:[-81,-6,66],
    halls:[['CubaShed',-49,54,80],['CubaShed',47,54,80]],lorries:[-40,29]},
  'バタバノ':{width:68,depth:53,halls:[['HabanaHall',-4,32,43]],walks:[5],palms:[-26,25]},
  'キーウェスト':{width:141,depth:59,walks:[-29,30],halls:[['PortAdmin',41,34,23],['FerryHall',-23,37,60]],palms:[-61,14,61]},
  'マイアミ':{anchor:[-80.158272,25.772259],width:445,depth:95,walks:[-133,-55,38,119],halls:[['FerryHall',-69,52,132],['FerryHall',69,52,132],['PortAdmin',155,54,29]],palms:[-172,-157,-142,0,141,171]},
  'ポート・エバーグレーズ':{width:293,depth:110,shift:89,cranes:[-97,-20,65],halls:[['GulfShed',-66,63,92],['PortAdmin',11,49,33]],tanks:[[70,64,18],[117,64,18]],lorries:[-60,114]},
  'タンパ':{width:244,depth:95,shift:-115,cranes:[],halls:[['GulfShed',-68,55,71],['GulfShed',48,55,90]],lorries:[-35,106]},
  'ニューオーリンズ':{width:284,depth:82,cranes:[-110,-17,82],halls:[['GulfShed',-70,53,126],['GulfShed',64,53,124]],lorries:[-56,34,123]},
  'サンフアン':{width:204,depth:84,setback:44,walks:[-59,24,79],
    halls:[['FerryHall',-49,48,91],['HabanaHall',51,50,72]],palms:[-91,-8,16,92]}
};
export const apronPlan=p=>p.coastal?coastalPlan(p):layouts[p.gulf?p.key:p.name];
// Shared dry check for the departure atlas and the berth exercise. This is
// the model's frontage. Plan.depth is yard depth on land, never water depth.
export function apronLimits(port){
  if(!port||port.kind==='anchor'||port.kind==='barge'&&port.coastal)return null;
  const kind=port.kind,plan=apronPlan(port);
  const oil=kind==='crude'||kind==='loop',gas=kind==='lng',buoy=kind==='loop';
  if(!plan&&!oil&&!gas)return null;
  const width=buoy?null:plan?.width??null;
  const arm=buoy?0:plan?.arm??0;
  return {buoy,oil,gas,width,arm,maxLength:width==null?null:width-2*Math.abs(arm)};
}
export function apronIssue(port,ship){
  const b=apronLimits(port);
  if(!b)return '';
  if(port.berth&&ship.draft>=port.berth.depth)return '資料水深以下の余裕なし · '+port.berth.depth+' m';
  if(b.gas&&!['lng','windlng'].includes(ship.id))return 'LNG岸壁はLNG船のみ（模擬）';
  if(b.oil&&ship.model!=='tanker')return (b.buoy?'沖合原油ブイ':'石油岸壁')+'はタンカーのみ（模擬）';
  if(b.oil&&!b.buoy&&(ship.id==='vlcc'||ship.id==='vlccBlack'))return '超大型原油船は沖合原油ブイのみ（模擬）';
  if(b.maxLength!=null&&ship.length>b.maxLength)
    return '模擬岸壁 '+b.width+' m'+(b.arm?'・アーム位置から全長 '+b.maxLength+' m まで':'')+'、船の全長 '+ship.length+' m は超過';
  return '';
}
export function postXs(width){
  const n=Math.ceil((width-5)/12);
  return Array.from({length:n+1},(_,i)=>(width-5)*(i/n-.5));
}


// Shared Blender components are laid out per approach. Footprints are for
// visualisation only. The berth length used below is the *model* frontage.
export function coastalPlan(p){
  if(p.berth)return {width:p.berth.width,depth:90,arm:0,setback:0,turn:0,halls:[],cranes:[],tanks:[]};
  const salt=Math.abs(Math.round(p.lon*3790+p.lat*7513)),flip=salt%2?1:-1;
  const ferry=p.kind==='ferry'||p.kind==='cruise',tanker=['crude','lng'].includes(p.kind);
  const light=['small','fishing'].includes(p.kind);
  const length={'小樽・第３号ふ頭':362,'小樽・フェリー':230,'浦河':110,'三崎・本港':112,'釧路・西港':240,'釧路・東港':150,'志布志フェリー':280,'ドラレ多目的港':1200,'ドラレコンテナターミナル':1050,'ドラレ石油ターミナル':230,
    '新若浜・コンテナ':420,'浦頭':370,'佐世保・三浦岸壁':290,'別府':250,'立神沖':175,'倉島':160}[p.name];
  const width=length??(light?98:ferry?245:p.kind==='container'?410:tanker?350:260)+salt%42;
  const plan={width,depth:light?63:tanker?124:94,setback:light?22:48,turn:0,arm:0,halls:[],cranes:[],tanks:[]};
  const anchor={'小樽・フェリー':[141.0311,43.1855],'小樽・第３号ふ頭':[141.013443,43.196],'スカゲン':[10.588,57.716],'ポートスーダン':[37.231,19.608],'フジャイラ':[56.376,25.175],'ポートサイド':[32.317,31.246]}[p.name];
  if(anchor)plan.anchor=anchor;
  if(tanker){
    plan.arm=flip*6;
    const radius=p.kind==='lng'?22:13+salt%4;
    const count=Math.floor(width/(2*radius+9));
    for(let j=0;j<count;j++)plan.tanks.push([(j-(count-1)/2)*(2*radius+9),j%2?78:64,radius]);
    plan.halls.push(['PortAdmin',flip*(width/2-21),30,27]);
  }else if(ferry){
    plan.walks=[-width*.15,width*.15];
    plan.halls.push(['FerryHall',0,45,width*.44],['PortAdmin',width*.36*flip,39,30]);
    if(Math.abs(p.lat)<29)plan.palms=[-width*.33,0,width*.33];
  }else{
    const count=light?1:Math.floor(width/93);
    for(let i=0;i<count;i++){
      const x=(i-(count-1)*.5)*width/count;
      plan.halls.push([(i+salt)%3?'GulfShed':'CubaShed',x,light?34:53+(i%2)*8,light?46:67+salt%13]);
      if(!light&&(p.kind==='container'||i%2===0))plan.cranes.push(x+flip*(salt%9));
    }
  }
  if(!light&&!plan.lorries)plan.lorries=[-width*.37,width*.29];
  return plan;
}
