// Visual estimates in metres, not a registry. AIS 33 covers both dredging
// and underwater operations. It is not evidence of a particular machine.
export const workFrames={
  cutterDredger:[66,16,1.95,'ポンプ浚渫船','Cutter suction dredger'],
  grabDredger:[48,17,1.73,'グラブ浚渫船','Grab dredger'],
  trailingDredger:[99,18,3.35,'ドラグサクション浚渫船','Trailing suction hopper dredger'],
  bucketDredger:[59,14,2.01,'バケット浚渫船','Bucket ladder dredger'],
  backhoeDredger:[43,15,1.75,'バックホウ浚渫船','Backhoe dredger'],
  spoilBarge:[53,13,1.98,'土運船','Hopper barge'],
  grabCoaster:[71,13,2.95,'ガット船','Grab cargo vessel'],
  sheerCrane:[72,26,2.63,'起重機船','Floating crane'],
  pileBarge:[50,18,2.07,'杭打船','Pile driving barge'],
  workPontoon:[38,13,1.43,'作業台船','Work pontoon'],
  worksGuard:[14,4,0.94,'警戒船','Guard boat']
};
const names=[
  ['backhoeDredger',/バックホ[ウー]|ディッパー?|\b(?:back ?hoe|dipper) dredg|\bbhd\b/],
  ['trailingDredger',/ドラグサクション|トレーリングサクション|\btshd\b|trailing suction|hopper dredg/],
  ['cutterDredger',/ポンプ(?:浚渫|しゅんせつ)|カッターサクション|\bcsd\b|cutter suction|pump dredg/],
  ['bucketDredger',/バケット(?:ライン)?(?:浚|しゅん)|bucket (?:chain |ladder )?dredg/],
  ['grabDredger',/グラブ(?:式)?(?:浚|しゅん)|(?:clamshell|grab) dredg/],
  ['spoilBarge',/土運船|(?:spoil|hopper|split hull) barge|mud scow/],
  ['grabCoaster',/ガット船|\bgrab (?:cargo|carrier|coaster)|self unloading grab/],
  ['sheerCrane',/起重機船|\b(?:floating crane|crane (?:barge|ship|vessel)|sheerlegs?)\b/],
  ['pileBarge',/杭打(?:ち)?船|pile ?driv(?:ing|er) (?:ship|barge|vessel)/],
  ['workPontoon',/作業台船|\bwork (?:barge|pontoon)\b/]
];
export function workType(p){
  const code=Number(p.type??p.aisType??p.ship_type??p.shipType??p.ais_type??p.vessel_type);
  if([30,31,32,34,35,36,37,39,51,52,55].includes(code)||code>=60&&code<70||
     code>=80&&code<90||p.naval||p.isMilitary||p.jcg)return;
  const s=[p.subtype,p.type_name,p.ship_type_name,p.vessel_type_name].filter(Boolean)
    .join(' ').normalize('NFKC').toLowerCase().replace(/[-_]+/g,' ');
  const exact=names.find(([,test])=>test.test(s));
  return exact?.[0]??(code===33||/\bdredg(?:ing|er)|浚渫船|しゅんせつ船/.test(s)?'underwaterWork':undefined);
}
export const workLabel=(k,tr)=>k==='underwaterWork'?
  tr('浚渫・水中作業（外観推定）','Dredging / underwater (estimated model)'):
  tr(workFrames[k][3],workFrames[k][4]);
export const workModel=key=>key==='underwaterWork'?'grabDredger':key;

// Keep reported dimensions and never infer a restricted area, activity,
// speed, position or navigation status from a type code.
export function workSpec(p,model){
  const key=workType(p);
  if(!key)return;
  const appearance=workModel(key),[l,b]=workFrames[appearance];
  const length=Number.isFinite(p.length)&&p.length>0&&p.length<=1022?p.length:l;
  return {model,appearance,workKey:key,length,beam:Number.isFinite(p.beam)&&p.beam>0&&p.beam<=126?p.beam:Math.min(126,b*length/l),
    appearanceEstimate:true};
}

// The transient silhouettes share the Blender models' extreme heights
// (including the boom rigging) and widths including their working gear.
const high={cutterDredger:22,grabDredger:27.55412,trailingDredger:15.27,
  bucketDredger:15.43,backhoeDredger:16,spoilBarge:8.82,grabCoaster:22.6849,
  sheerCrane:51.88308,pileBarge:45.12627,workPontoon:8.27,worksGuard:8.61};
export function workShape({hull,box,tube},key){
  const [l,b,d]=workFrames[key],h=high[key],yellow=0xe29429,steel=0x455963;
  const aft=key==='trailingDredger'?-1:1,paint=key==='worksGuard'?0xee8821:0x2b6671;
  hull([[-l*.5,b*.22,d*1.07],[-l*.38,b*.5,d],[l*.44,b*.5,d],[l*.5,b*.42,d]],
    [[-.45,.84],[.15,.98,0x5b3832],[1,1,paint]],0x56626c);
  const z=l*.31*aft,cabin=Math.min(b*.34,h-d-1.4);
  box(0xe7e9dd,0,d+cabin*.5,z,.57*b,cabin,.23*l);
  box(0x274053,0,d+cabin*.78,z,.58*b,.18*cabin,.237*l);
  for(const s of [-1,1])for(const i of [-1,0,1])
    box(steel,s*(.503*b+(key==='worksGuard'?.38:0)),d*.62,l*i*.29,.36,d*.76,1.2);
  const post=(x,z)=>tube(steel,[x,d,z],[x,h,z],.14,6);
  if(key==='grabDredger'||key==='grabCoaster'){
    const x=key==='grabDredger'?-18:1;
    const end=key==='grabDredger'?-18:4;
    tube(yellow,[0,d,-.26*l],[x,h-1,end],.73,6);
    box(yellow,x,h-.65,end,1.7,1.3,1.24);
    tube(steel,[x,h-1,end],[x,d+6,end],.09,5);
    box(yellow,x,d+7,end,5.6,2.2,2.35);
  }else if(key==='sheerCrane'||key==='pileBarge'){
    const crane=key==='sheerCrane';
    const end=crane?-48:-20;
    for(const s of [-1,1]){
      const foot=s*b*.36,tip=s*3.6;
      tube(yellow,[foot,d,-20],[tip,h-1,end],.87,6);
      tube(steel,[foot,d,l*.3],[tip,h-1,end],.52,6);
      tube(steel,[tip,h-1,end],[tip,crane?17:1,end],.23,5);
    }
    box(yellow,0,h-.6,end,8.3,1.2,1.81);
  }else if(key==='bucketDredger'){
    box(yellow,0,h-.43,-3,8.3,.86,3);
    tube(steel,[0,h-2,-3],[0,-1,-38],1.5,5);
    for(const s of [-1,1])tube(yellow,[0,h-2,-3],[s*12,4,0],1,6);
  }else if(key==='backhoeDredger'||key==='cutterDredger'){
    const backhoe=key==='backhoeDredger';
    for(const s of [-1,1])post(s*b*.39,(backhoe?-.35:.4)*l);
    tube(yellow,[0,d,-l*.25],[0,h-4,-.49*l],.91,6);
    tube(yellow,[0,h-4,-l*.49],[0,0,-l*.68],.85,6);
    if(!backhoe)tube(steel,[0,d,l*.3],[11.7,0,l*.78],.47,6);
  }else{
    post(0,z);
    box(0xa5865e,0,d+b*.034,0,.65*b,.069*b,.41*l);
    if(key==='trailingDredger'){
      tube(yellow,[6,d,-21],[11,4,-16],.6);
      tube(steel,[11,4,-16],[12.89,0,33],.67);
    }
  }
}
